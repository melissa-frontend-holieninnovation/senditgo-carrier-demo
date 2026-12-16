"""Check the 16-slide Carrier walkthrough against attested captures before sharing.

python3 tools/check-deck.py en presentation.pptx path/to/capture-bank
The bank and deck stay outside the Pages build.
"""
import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from zipfile import ZipFile

# Each picture has a task, a locale and a specific screen.
SCREENS = {2: 'dispatcher-day step 1 ', 3: 'route-planning step 7 ',
           4: 'roster step 7 ', 5: 'edit order S0170022 ', 6: 'OM map 6 ',
           8: 'OM map 8 ', 11: 'OM list 11 ', 12: 'S0170017 order-status step 15 ',
           13: 'order-status step 10 ', 14: 'insight step 9 '}
ORDERS = {5: {'S0170022'}, 6: {'S0170061'}, 7: {'S0170061', 'S0170062'},
          8: {'S0170061', 'S0170062'}, 11: {'S0170025'}}
RELS = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'


def check(lang, deck, bank):
    captures = {}
    for path in bank.rglob('*.png.assert.json'):
        data = json.loads(path.read_text())
        p = data['predicate']
        if p['verdict'] == 'PASSED' and p['observed']['httpStatus'] == 200:
            captures[data['subject'][0]['digest']['sha256']] = p
    errors = []
    with ZipFile(deck) as z:
        for n in range(1, 17):
            slide = ET.fromstring(z.read(f'ppt/slides/slide{n}.xml'))
            notes = ET.fromstring(z.read(f'ppt/notesSlides/notesSlide{n}.xml'))
            rels = {r.get('Id'): r.get('Target') for r in
                    ET.fromstring(z.read(f'ppt/slides/_rels/slide{n}.xml.rels'))}
            text = ' '.join(t.text or '' for part in [slide, notes] for t in part.findall('.//{*}t'))
            urls = [rels[a.get(RELS+'id')] for a in slide.findall('.//{*}hlinkClick')]
            if 'tour/dispatch.html' in text or any('tour/dispatch.html' in u for u in urls):
                errors.append(f'{n}: retired practice link')
            if re.search(r'Review Moves|Review 2 changes|ed-review|Express Dispatch', text, re.I):
                errors.append(f'{n}: removed control')
            if n in ORDERS and set(re.findall(r'S[0-9]{7}', ' '.join(t.text or '' for t in slide.findall('.//{*}t')))) != ORDERS[n]:
                errors.append(f'{n}: inconsistent order numbers')
            for url in urls:
                if url not in text:
                    errors.append(f'{n}: missing notes URL')
                if 'senditgo-carrier-demo/' in url and parse_qs(urlsplit(url).query).get('lang') != [lang]:
                    errors.append(f'{n}: wrong language')
            if n in (7, 8) and urls:
                errors.append(f'{n}: stay in the same tab for draft state')
            if n == 12 and ('S0170017' not in text or 'S0170005' in text):
                errors.append('12: use the delivered order with viewable signature and photo')
            if n == 11:
                if not urls or not all(urlsplit(u).path.endswith('/run-management/order-management/')
                        and parse_qs(urlsplit(u).query) == dict(run=['48213'], sheet=['48214'],
                                                               view=['list'], lang=[lang]) for u in urls):
                    errors.append('11: wrong handover entry')
            if n in SCREENS:
                pictures = list(slide.findall('.//{*}pic'))
                if len(pictures) != 1:
                    errors.append(f'{n}: expected one screen')
                    continue
                ref = pictures[0].find('.//{*}blip').get(RELS+'embed')
                raw = z.read(rels[ref].lstrip('/'))
                receipt = captures.get(hashlib.sha256(raw).hexdigest(), {})
                if not receipt.get('claim', '').endswith(SCREENS[n]+lang):
                    errors.append(f'{n}: wrong screen, stale capture or missing receipt')
                if n in ORDERS and not ORDERS[n].issubset(receipt.get('requireText', [])):
                    errors.append(f'{n}: wrong order in capture')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'{lang} checked 16 slides, {len(SCREENS)} verified captures')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lang', choices=['en', 'zh-TW'])
    parser.add_argument('deck', type=Path)
    parser.add_argument('bank', type=Path)
    args = parser.parse_args()
    check(args.lang, args.deck, args.bank)
