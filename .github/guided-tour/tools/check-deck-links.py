"""Check both decks' demo links against demo-links.json, and that every link answers.

    python3 -I tools/check-deck-links.py --deck en=<EN deck.pptx> --deck zh-TW=<zh-TW deck.pptx> [--links demo-links.json] [--no-fetch]

Both decks are required. Slides are numbered in presentation order (ppt/presentation.xml), not by file name. On each
slide the deck's hyperlinks must be exactly the listed ones, as many times as listed: demo links carry exactly one
lang parameter with the deck's value and no fragment. Link text must be a label, never an address, and no link may
point at a host listed under "never". Then every address found in either deck, and every listed address in each
deck's language, is fetched once and must answer 200.
Exit 1 on any difference or failed fetch (2 on wrong arguments); the report names the deck, slide and link.
"""
import argparse
import json
import posixpath
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from zipfile import ZipFile

RELS = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
DECKS = ('en', 'zh-TW')


def strip_lang(url):
    """The address without its lang parameters, fragment kept; and the lang values it carried."""
    parts = urlsplit(url)
    pairs = parse_qsl(parts.query, keep_blank_values=True)
    langs = [v for k, v in pairs if k == 'lang']
    query = urlencode([(k, v) for k, v in pairs if k != 'lang'], safe='/')
    return urlunsplit((parts.scheme, parts.netloc, parts.path, query, parts.fragment)), langs


def with_lang(url, lang):
    bare, _ = strip_lang(url)
    parts = urlsplit(bare)
    query = '&'.join(p for p in [parts.query, urlencode([('lang', lang)])] if p)
    return urlunsplit((parts.scheme, parts.netloc, parts.path, query, parts.fragment))


def slide_order(z):
    """Slide part names in presentation order."""
    pres = ET.fromstring(z.read('ppt/presentation.xml'))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('ppt/_rels/presentation.xml.rels'))}
    order = []
    for sld in pres.iter():
        if sld.tag.endswith('}sldId'):
            target = rels[sld.get(RELS + 'id')]
            order.append(posixpath.normpath(posixpath.join('ppt', target)))
    return order


def deck_links(path):
    """(slide number in presentation order, url, anchor text) for every hyperlink in the deck."""
    found = []
    with ZipFile(path) as z:
        for number, name in enumerate(slide_order(z), start=1):
            rels_name = posixpath.join(posixpath.dirname(name), '_rels', posixpath.basename(name) + '.rels')
            rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read(rels_name)) if r.get('TargetMode') == 'External'}
            root = ET.fromstring(z.read(name))
            for node in root.iter():
                link = None
                if node.tag.endswith('}r'):
                    link = node.find('{*}rPr/{*}hlinkClick')
                elif node.tag.endswith('}cNvPr'):
                    link = node.find('{*}hlinkClick')
                if link is None:
                    continue
                rid = link.get(RELS + 'id')
                if rid not in rels:
                    found.append((number, f'(no address: {rid})', ''))
                    continue
                text = ''.join(t.text or '' for t in node.iter() if t.tag.endswith('}t'))
                found.append((number, rels[rid], text.strip()))
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--links', default=str(Path(__file__).resolve().parent.parent / 'demo-links.json'))
    ap.add_argument('--deck', action='append', default=[], help='<deck key>=<path to .pptx>')
    ap.add_argument('--no-fetch', action='store_true')
    args = ap.parse_args()
    decks = dict(item.partition('=')[::2] for item in args.deck)
    if sorted(decks) != sorted(DECKS) or not all(decks.values()):
        print(f'Give both decks: --deck en=<file> --deck zh-TW=<file> (got: {", ".join(sorted(decks)) or "none"})')
        return 2
    spec = json.loads(Path(args.links).read_text())
    base = spec['base']
    problems = []
    addresses = set()
    for key in DECKS:
        lang = spec['decks'][key]['lang']
        want = Counter()
        for link in spec['links']:
            want[(link['slide'], base + link['path'])] += link.get('count', 1)
            addresses.add(with_lang(base + link['path'], lang))
        for ext in spec['external']:
            want[(ext['slide'], ext['url'])] += ext.get('count', 1)
            addresses.add(ext['url'])
        found = deck_links(decks[key])
        have = Counter()
        for slide, url, text in found:
            addresses.add(url) if url.startswith('http') else None
            if url.startswith(base):
                bare, langs = strip_lang(url)
                if langs != [lang]:
                    problems.append(f'{key} slide {slide}: lang should be exactly {lang}, is {langs}: {url}')
                have[(slide, bare)] += 1
            else:
                have[(slide, url)] += 1
            if re.match(r'(?i)^\s*(https?://|www\.)', text):
                problems.append(f'{key} slide {slide}: link text is an address: {text}')
            if any(bad in url for bad in spec['never']):
                problems.append(f'{key} slide {slide}: link to a host that must not be used: {url}')
        for (slide, url), n in sorted((want - have).items()):
            problems.append(f'{key} slide {slide}: {n} link(s) missing: {url}')
        for (slide, url), n in sorted((have - want).items()):
            problems.append(f'{key} slide {slide}: {n} link(s) not in demo-links.json: {url}')
        print(f'{key}: {len(found)} hyperlinks on {len({s for s, _, _ in found})} slides, {sum(want.values())} expected')
    if not args.no_fetch:
        for url in sorted(addresses):
            try:
                req = urllib.request.Request(url, headers={'User-Agent': 'deck-link-check/1.0'})
                with urllib.request.urlopen(req, timeout=25) as resp:
                    status = resp.status
            except Exception as error:  # an HTTP error or no answer at all
                status = getattr(error, 'code', type(error).__name__)
            if status != 200:
                problems.append(f'fetch {status}: {url}')
        print(f'fetched {len(addresses)} addresses')
    for line in problems:
        print('DRIFT', line)
    print('PASS' if not problems else f'FAIL ({len(problems)})')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
