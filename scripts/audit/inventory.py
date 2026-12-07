import sys, re, json, os
sys.path.insert(0, os.path.dirname(__file__))
from bs4 import BeautifulSoup
from linear import run, clean_src
SRC = sys.argv[1]; OUT = sys.argv[2]
pages = {
 'home': '', 'about-us': 'about-us', 'work': 'work', 'construction': 'construction', 'joinery': 'joinery',
 'contact': 'contact', 'privacy-policy': 'privacy-policy', 'cookie-policy': 'cookie-policy', 'disclaimer-policy': 'disclaimer-policy'}
for p in ['preston-waye','old-police-station','long-lane','harford-manor','newspaper-house','kingstown-street','waterloo-road','victor-wharf','ruislip-library','lant-street','regency-street','station-house']:
    pages['portfolio_'+p] = 'portfolio/'+p
inv = {}
for key, path in pages.items():
    f = f'{SRC}/{key}.html'
    html = open(f, encoding='utf-8').read()
    s = BeautifulSoup(html, 'lxml')
    meta = {}
    for m in s.find_all('meta'):
        k = m.get('name') or m.get('property')
        if k in ('description','og:title','og:description','og:image','twitter:title','twitter:description','article:modified_time'):
            meta[k] = m.get('content')
    canon = s.find('link', rel='canonical')
    # css backgrounds
    bgs = []
    for st in re.findall(r'<style[^>]*>(.*?)</style>', html, re.S):
        for cls, url in re.findall(r'\.(vc_custom_\d+)\{[^}]*?url\(([^)]*)\)', st):
            bgs.append({'class': cls, 'src': clean_src(url.strip('\'"'))})
    # bg usage: find which element has the class
    for b in bgs:
        el = s.find(class_=b['class'])
        b['context'] = ' '.join(el.get('class', [])) if el else None
    blocks = run(f)
    # de-duplicate the responsive duplicate header rows (identical consecutive sequences)
    inv[key] = {
        'source_url': 'https://ethosconstruction.co.uk/' + (path + '/' if path else ''),
        'title': s.title.string.strip() if s.title else None,
        'canonical': canon.get('href') if canon else None,
        'meta': meta,
        'backgrounds': bgs,
        'blocks': [list(b) for b in blocks],
    }
json.dump(inv, open(OUT, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('pages', len(inv))
for k, v in inv.items():
    print(k, '|', v['title'], '|', (v['meta'].get('description') or '')[:140])
