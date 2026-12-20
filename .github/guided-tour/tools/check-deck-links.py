"""Check both decks' demo links against demo-links.json, and that every link answers.

    python3 -I tools/check-deck-links.py --deck en=<EN deck.pptx> --deck zh-TW=<zh-TW deck.pptx> [--links demo-links.json] [--no-fetch]

For each deck: every hyperlink on every slide must be in demo-links.json for that slide (demo links with the deck's
lang value), and every listed link must be on its slide. Link text must be a label, never an address, and no link may
point at a host listed under "never". Then every listed address is fetched once and must answer 200.
Exit 1 on any difference or failed fetch; the report says which slide and which link.
"""
import argparse
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from zipfile import ZipFile

RELS = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


def with_lang(url, lang):
    parts = urlsplit(url)
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if k != 'lang'] + [('lang', lang)]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query, safe='/'), ''))


def deck_links(path):
    """(slide, url, anchor text) for every hyperlink in the deck."""
    found = []
    with ZipFile(path) as z:
        slides = sorted((int(m.group(1)), n) for n in z.namelist() if (m := re.match(r'ppt/slides/slide(\d+)\.xml$', n)))
        for number, name in slides:
            rels_xml = z.read(f'ppt/slides/_rels/slide{number}.xml.rels')
            rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(rels_xml) if r.get('TargetMode') == 'External'}
            root = ET.fromstring(z.read(name))
            for run in root.iter():
                link = run.find('{*}rPr/{*}hlinkClick') if run.tag.endswith('}r') else None
                if link is None and run.tag.endswith('}cNvPr'):
                    link = run.find('{*}hlinkClick')
                if link is None or link.get(RELS + 'id') not in rels:
                    continue
                text = ''.join(t.text or '' for t in run.iter() if t.tag.endswith('}t'))
                found.append((number, rels[link.get(RELS + 'id')], text.strip()))
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--links', default=str(Path(__file__).resolve().parent.parent / 'demo-links.json'))
    ap.add_argument('--deck', action='append', default=[], help='<deck key>=<path to .pptx>')
    ap.add_argument('--no-fetch', action='store_true')
    args = ap.parse_args()
    spec = json.loads(Path(args.links).read_text())
    base = spec['base']
    problems = []
    for item in args.deck:
        key, _, path = item.partition('=')
        lang = spec['decks'][key]['lang']
        want = {(l['slide'], with_lang(base + l['path'], lang)) for l in spec['links']}
        want |= {(e['slide'], e['url']) for e in spec['external']}
        found = deck_links(path)
        have = set()
        for slide, url, text in found:
            norm = with_lang(url, lang) if url.startswith(base) else url
            if url.startswith(base) and dict(parse_qsl(urlsplit(url).query)).get('lang') != lang:
                problems.append(f'{key} slide {slide}: link without lang={lang}: {url}')
            have.add((slide, norm))
            if re.match(r'(?i)^\s*(https?://|www\.)', text):
                problems.append(f'{key} slide {slide}: link text is an address: {text}')
            if any(bad in url for bad in spec['never']):
                problems.append(f'{key} slide {slide}: link to a host that must not be used: {url}')
        for slide, url in sorted(want - have):
            problems.append(f'{key} slide {slide}: missing link {url}')
        for slide, url in sorted(have - want):
            problems.append(f'{key} slide {slide}: link not in demo-links.json: {url}')
        print(f'{key}: {len(found)} hyperlinks, {len(have)} distinct by slide, {len(want)} expected')
    if not args.no_fetch:
        addresses = sorted({with_lang(base + l['path'], 'en') for l in spec['links']} | {e['url'] for e in spec['external']})
        for url in addresses:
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
