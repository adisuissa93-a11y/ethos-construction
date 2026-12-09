"""
Content coverage: checks that every text block and image recorded in the source inventory
(docs/source/source-inventory.json) appears on the corresponding page of the built site (dist/).

Run after `npm run build`:  python3 -I scripts/qa/content-coverage.py
Writes qa-output/content-coverage.json and prints a summary. Exit code 1 if anything is missing.

Comparison is deliberately forgiving only about presentation: markdown markers, case (the source
sets some labels in capitals that the new design sets in capitals with CSS), whitespace, non-breaking
spaces, and the colon in "Role: Name" credit lines (now a definition list). Wording must match.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INV = json.load(open(os.path.join(ROOT, 'docs/source/source-inventory.json'), encoding='utf-8'))
ASSETS = json.load(open(os.path.join(ROOT, 'scripts/audit/asset-locations.json'), encoding='utf-8'))
DIST = os.path.join(ROOT, 'dist')

# Same-photograph files the build deduplicates (see scripts/audit/build-content.py).
DEDUPE = {
    'Ethos-Construction-Clink-15.jpg': 'Ethos-Construction-Clink-03.jpg',
    'Preston-Way-2540px-Ethos-Construction.jpg': 'Preston-Way-2560px-Ethos-Construction.jpg',
    'Old-Police-Station-2540px-Ethos-Construction.jpg': 'Old-Police-Station-2560px-Ethos-Construction.jpg',
    'Long-Lane-2540px-Ethos-Construction.jpg': 'Long-Lane-2560px-Ethos-Construction.jpg',
    'Ethos-projects-RS-01.jpg': 'Regency-Street-2560px-Ethos-Construction.jpg',
    'Ethos-projects-LS-01.jpg': 'Lant-Street-2560px-Ethos-Construction.jpg',
    'Ethos-projects-SR-01.jpg': 'South-Ruislip-Library-2560px-Ethos-Construction.jpg',
}


def route(key):
    if key == 'home':
        return '/'
    if key.startswith('portfolio_'):
        return f"/portfolio/{key[len('portfolio_'):]}/"
    return f'/{key}/'


def strip_md(s):
    s = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', s)
    s = s.replace('**', '').replace('__', '')
    s = re.sub(r'(^|[\s(“"‘])_(.+?)_(?=$|[\s.,;:!?)”"’])', r'\1\2', s)
    return s


def norm(s):
    s = html.unescape(s).replace('\xa0', ' ').replace('​', '')
    s = re.sub(r'\s+', ' ', s).strip().lower()
    s = re.sub(r'\s+([,.;:!?*])', r'\1', s)  # tag boundaries leave spaces before punctuation
    return s


def page_text(path):
    raw = open(path, encoding='utf-8').read()
    body = raw.split('<body', 1)[1] if '<body' in raw else raw
    body = re.sub(r'<script\b.*?</script>', ' ', body, flags=re.S)
    body = re.sub(r'<style\b.*?</style>', ' ', body, flags=re.S)
    body = re.sub(r'<br\s*/?>', ' ', body)
    # Screen-reader-only additions that are not source copy
    body = re.sub(r'<span class="visually-hidden"[^>]*>\s*\(external site\)</span>', '', body)
    body = re.sub(r'<span class="visually-hidden"[^>]*>\s*\(view larger\)</span>', '', body)
    body = re.sub(r'<span class="visually-hidden"[^>]*>(Telephone|Email)</span>', '', body)
    text = re.sub(r'<[^>]+>', ' ', body)
    return norm(text), raw


def image_name(url):
    name = url.rsplit('/', 1)[-1].split('?')[0]
    name = re.sub(r'-\d+x\d+(?=\.\w+$)', '', name)
    return name


# Deliberate presentation choices that leave a source image off one page (it remains elsewhere).
ART_DIRECTION = {
    ('/', 'Ethos-Construction-Clink-12.jpg'): 'Homepage Victor Wharf card uses Clink-03 (same project, exterior); '
                                             'Clink-12 remains on /work/ and /portfolio/victor-wharf/',
    ('/', 'Ethos-Construction-Kingstown-05.jpg'): 'Homepage Selected Work slider uses Kingstown-10 (same project, the '
                                                 'whole facade, suited to the tall frame); Kingstown-05 remains on '
                                                 '/work/ and /portfolio/kingstown-street/',
    ('/', 'Ethos-Construction-Newspaper-09.jpg'): 'Homepage introduction sets one photograph into its statement '
                                                 '(eighth pass: Harford-14, a joinery interior that stays legible '
                                                 'at the size of a word); Newspaper-09 remains on /construction/, '
                                                 '/work/ and /portfolio/newspaper-house/',
}

# Source text deliberately shortened on request (fifth pass). Each entry names where its words
# went; build-content.py checks that every phrase used is lifted word for word.
EDITED = {
    ('/', 'At Ethos Construction, we believe'): 'Homepage introduction shortened on request: now the statement '
        '"Good design and quality construction enriches lives." (this paragraph\'s words)',
    ('/', 'We are a specialist main contractor delivering'): 'Homepage introduction shortened on request: now three facts '
        'in this paragraph\'s words ("Prime residential and residential-led mixed-use projects", '
        '"Three generations of construction expertise")',
}

report = {}
missing_total = 0
for key, page in INV.items():
    r = route(key)
    path = os.path.join(DIST, r.strip('/'), 'index.html') if r != '/' else os.path.join(DIST, 'index.html')
    if not os.path.exists(path):
        report[key] = {'route': r, 'error': 'page not built'}
        missing_total += 1
        continue
    text, raw = page_text(path)
    found, missing, images, notes, edited = 0, [], [], [], []
    seen = set()
    for block in page['blocks']:
        kind, value = block[0], block[1]
        if kind == 'img':
            name = image_name(value)
            shipped = DEDUPE.get(name, name)
            info = ASSETS.get(shipped) or ASSETS.get(name) or {}
            stem = os.path.splitext(shipped)[0]
            if (r, shipped) in ART_DIRECTION:
                images.append({'source': name, 'status': 'not on this page (art direction)', 'reason': ART_DIRECTION[(r, shipped)]})
            elif info.get('unused_reason'):
                images.append({'source': name, 'status': 'not shipped (variant)', 'reason': info['unused_reason']})
            elif stem in raw:
                images.append({'source': name, 'status': 'present' if shipped == name else f'present as {shipped}'})
            else:
                images.append({'source': name, 'status': 'MISSING'})
                missing_total += 1
            continue
        if kind == 'link' and not value.strip():
            continue
        if value.strip() == 'Δ':  # anti-spam honeypot label in the WordPress form, not content
            continue
        # " /  / " joins lines of one block; " | " separates address lines; runs of spaces separate
        # the items of the source's in-page anchor rows.
        parts = [strip_md(p) for p in re.split(r'\s/\s+/\s|\n|\s\|\s|\s{3,}', value) if p.strip()]
        for part in parts:
            n = norm(part)
            if not n or n in seen:
                continue
            seen.add(n)
            candidates = {n, n.replace(': ', ' '), n.rstrip(':'), n.replace(' – ', ' ')}
            reason = next((why for (route_, prefix), why in EDITED.items() if route_ == r and part.startswith(prefix)), None)
            if any(c in text for c in candidates):
                found += 1
            elif reason:
                edited.append({'kind': kind, 'text': part, 'reason': reason})
            else:
                missing.append({'kind': kind, 'text': part})
                missing_total += 1
    # Title and description carried over unchanged
    title = re.search(r'<title>(.*?)</title>', raw, re.S)
    desc = re.search(r'<meta name="description" content="([^"]*)"', raw)
    if not title or norm(title.group(1)) != norm(page['title']):
        notes.append(f"title differs: {title.group(1) if title else None!r} vs source {page['title']!r}")
    src_desc = page.get('meta', {}).get('description')
    if src_desc and (not desc or norm(desc.group(1)) != norm(src_desc)):
        notes.append('meta description differs from source')
    report[key] = {'route': r, 'text_blocks_found': found, 'missing': missing, 'edited': edited, 'images': images, 'notes': notes}

os.makedirs(os.path.join(ROOT, 'qa-output'), exist_ok=True)
json.dump(report, open(os.path.join(ROOT, 'qa-output/content-coverage.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

for key, r in report.items():
    if 'error' in r:
        print(f"{r['route']:<34} ERROR {r['error']}")
        continue
    imgs = r['images']
    present = sum(1 for i in imgs if i['status'].startswith('present'))
    variants = sum(1 for i in imgs if i['status'].startswith('not '))
    print(f"{r['route']:<34} text {r['text_blocks_found']:>3} found, {len(r['missing'])} missing | images {present} present, {variants} variant/art-directed, "
          f"{sum(1 for i in imgs if i['status'] == 'MISSING')} missing" + (f" | {'; '.join(r['notes'])}" if r['notes'] else ''))
    for m in r['missing']:
        print(f"    MISSING {m['kind']}: {m['text'][:140]}")
    for m in r.get('edited', []):
        print(f"    EDITED  {m['kind']}: {m['text'][:70]}... -> {m['reason'][:90]}")
print('TOTAL MISSING:', missing_total)
sys.exit(1 if missing_total else 0)
