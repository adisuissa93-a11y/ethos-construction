import json, re, sys
from bs4 import BeautifulSoup
SRC = sys.argv[1]
inv = json.load(open(f'{SRC}/inventory.json'))
SM = 'https://b1953335.smushcdn.com/2.0/1953335'
def orig(u):
    u = u.replace(SM, 'https://ethosconstruction.co.uk').split('?')[0]
    return re.sub(r'-\d{2,4}x\d{2,4}(\.\w+)$', r'\1', u)
imgs = {}
def add(u, page, role, alt=''):
    o = orig(u)
    e = imgs.setdefault(o, {'src': o, 'uses': []})
    e['uses'].append({'page': page, 'role': role, 'alt': alt})
for key, v in inv.items():
    for b in v['blocks']:
        if b[0] == 'img':
            add(b[1], key, 'content', b[2])
    for bg in v['backgrounds']:
        role = 'hero-background' if 'portfolio-mast-head' in (bg['context'] or '') or bg == v['backgrounds'][0] else 'cta-background'
        add(bg['src'], key, role)
# card thumbnails from listing pages (home + work) with project association
for key in ['home', 'work']:
    s = BeautifulSoup(open(f'{SRC}/pages/{key}.html', encoding='utf-8').read(), 'lxml')
    for card in s.select('.type-portfolio'):
        img = card.select_one('img'); a = card.select_one('a.thb-portfolio-link')
        slug = a['href'].rstrip('/').split('/')[-1]
        add(img['src'], key, f'card:{slug}', img.get('alt', ''))
# logos/favicons from home
h = open(f'{SRC}/pages/home.html', encoding='utf-8').read()
for u in set(re.findall(r'https://b1953335\.smushcdn\.com[^"\' )]+?(?:ETHOS-blk|ETHOS-wht|cropped-ETHOS[^"\' ?]*|Ethos-2)\.png', h)):
    add(u, 'global', 'brand')
add('https://ethosconstruction.co.uk/wp-content/uploads/2020/09/Pin-button-Ethos2.png', 'contact', 'map-marker')
json.dump(list(imgs.values()), open(f'{SRC}/images.json', 'w'), indent=1, ensure_ascii=False)
print(len(imgs))
for e in imgs.values(): print(e['src'].replace('https://ethosconstruction.co.uk/wp-content/uploads/',''), [ (u['page'].replace('portfolio_',''), u['role']) for u in e['uses']][:4])
