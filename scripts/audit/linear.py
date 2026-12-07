import sys, re, json
from bs4 import BeautifulSoup, NavigableString, Tag
SM = 'https://b1953335.smushcdn.com/2.0/1953335'
def clean_src(u):
    if not u: return u
    u = u.replace(SM, 'https://ethosconstruction.co.uk').split('?')[0]
    return u
def inline(el):
    out = []
    for ch in el.children:
        if isinstance(ch, NavigableString):
            out.append(str(ch))
        elif ch.name == 'br':
            out.append('\n')
        elif ch.name == 'a':
            out.append(f'[{inline(ch)}]({ch.get("href","")})')
        elif ch.name in ('strong','b'):
            out.append(f'**{inline(ch)}**')
        elif ch.name in ('em','i'):
            t = inline(ch)
            out.append(f'_{t}_' if t.strip() else '')
        else:
            out.append(inline(ch))
    return ''.join(out)
def run(path):
    s = BeautifulSoup(open(path, encoding='utf-8').read(), 'lxml')
    for t in s(['script','style','noscript']): t.decompose()
    root = s.select_one('.page-padding') or s.select_one('.post-content')
    blocks = []
    seen_rows = set()
    for el in root.find_all(['h1','h2','h3','h4','h5','h6','p','img','blockquote','cite','li','a']):
        # skip duplicated mobile header rows: rows identical text to a previous row
        if el.name == 'img':
            blocks.append(('img', clean_src(el.get('src')), el.get('alt',''), ' '.join(el.find_parent(class_='columns').get('class',[]) if el.find_parent(class_='columns') else [])))
            continue
        if el.name == 'a':
            if 'btn' in (el.get('class') or []) or 'thb-portfolio-link' in (el.get('class') or []):
                blocks.append(('link', el.get_text(' ', strip=True), el.get('href')))
            continue
        if el.find_parent(['p','h1','h2','h3','h4','h5','h6','blockquote','li']) is not None and el.name != 'blockquote':
            continue
        txt = inline(el).strip()
        if not txt: continue
        blocks.append((el.name, re.sub(r'[ \t]+', ' ', txt)))
    return blocks
if __name__ == '__main__':
    for b in run(sys.argv[1]):
        if b[0]=='img': print(f'  IMG {b[1]}  alt={b[2]!r}')
        elif b[0]=='link': print(f'  LINK {b[1]!r} -> {b[2]}')
        else: print(f'{b[0].upper()}: {b[1]}')
