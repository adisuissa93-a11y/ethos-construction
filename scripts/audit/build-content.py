"""Generate the site's structured content (src/content/*.json) from the source inventory.

Every piece of copy is pulled from docs/source/source-inventory.json (extracted from the
live site) by matching a unique opening phrase, so wording is copied, never retyped.
The script stops if a phrase is missing or ambiguous.

Usage: python3 -I scripts/audit/build-content.py   (run from the repository root)
"""
import json, re, os, sys

INV = json.load(open('docs/source/source-inventory.json', encoding='utf-8'))
OUT = 'src/content'
os.makedirs(f'{OUT}/projects', exist_ok=True)
os.makedirs(f'{OUT}/pages', exist_ok=True)
os.makedirs(f'{OUT}/policies', exist_ok=True)

ORIGIN = 'https://ethosconstruction.co.uk'


def norm(t):
    """Typographic normalisation only: non-breaking spaces become spaces, runs of spaces collapse,
    internal links become root-relative. Words and punctuation are untouched."""
    t = t.replace('\xa0', ' ')
    t = re.sub(r'\]\(https?://(?:www\.)?ethosconstruction\.co\.uk(/[^)]*)\)', r'](\1)', t)
    t = re.sub(r'[ \t]+', ' ', t)
    t = re.sub(r' *\n+ *', '\n', t)
    return t.strip()


def blocks(page):
    return [b for b in INV[page]['blocks']]


def texts(page, kinds=None):
    return [norm(b[1]) for b in INV[page]['blocks'] if b[0] not in ('img', 'link') and (kinds is None or b[0] in kinds)]


def T(page, prefix, kinds=None):
    """Return the full source text of the single block that starts with prefix."""
    hits = sorted({t for t in texts(page, kinds) if t.startswith(prefix)})
    if len(hits) != 1:
        sys.exit(f'[{page}] expected one block starting {prefix!r}, found {len(hits)}: {hits}')
    return hits[0]


def sentence(page, block_prefix, sentence_prefix):
    """Return one whole sentence (verbatim) from the block that starts with block_prefix."""
    block = T(page, block_prefix)
    m = re.search(re.escape(sentence_prefix) + r'.*?[.!?](?=\s|$)', block)
    if not m:
        sys.exit(f'[{page}] sentence {sentence_prefix!r} not found')
    return m.group(0)


def strip_md(t):
    return re.sub(r'\*\*|(?<![\w])_|_(?![\w])', '', t).strip()


def phrase(page, block_prefix, text):
    """Return a phrase lifted word for word from the block that starts with block_prefix (only
    its first letter may change case, where it now starts a line)."""
    block = strip_md(T(page, block_prefix))
    if text not in block and (text[:1].swapcase() + text[1:]) not in block:
        sys.exit(f'[{page}] phrase {text!r} not found in {block_prefix!r}')
    return text


def filename(url):
    return url.rsplit('/', 1)[-1]


# ---------------------------------------------------------------- alt text
# Source alt text was empty, generic or SEO filler for most images, so descriptive alt text
# was written from what each photograph shows. Project association follows the source page.
ALTS = json.load(open('src/content/alt-text.json', encoding='utf-8'))

# ---------------------------------------------------------------- listing cards (Home, Work)
# Names, labels and card images exactly as the source Home/Work listings show them
# (docs/source/source-listings.json, extracted from the listing markup).
LISTINGS = json.load(open('docs/source/source-listings.json', encoding='utf-8'))
WORK_ORDER = [c['slug'] for c in LISTINGS['work']]
HOME_SIX = [c['slug'] for c in LISTINGS['home']]
assert HOME_SIX == WORK_ORDER[:6]
CARD_NAMES = {c['slug']: c['name'] for c in LISTINGS['work']}
CARD_LABELS = {c['slug']: c['label'] for c in LISTINGS['work']}
CARD_IMAGES = {c['slug']: re.sub(r'-\d+x\d+(\.\w+)$', r'\1', c['image']) for c in LISTINGS['work']}
for c in LISTINGS['home']:
    assert CARD_LABELS[c['slug']] == c['label'] and CARD_NAMES[c['slug']] == c['name'], c

# Hero images: the background image of each source project masthead.
HERO = {}
for slug in WORK_ORDER:
    bgs = INV['portfolio_' + slug]['backgrounds']
    HERO[slug] = filename(bgs[0]['src'])
# Duplicates collapsed (see scripts/audit/organise-assets.py): the identical Clink-15 maps to Clink-03.
DEDUPE = {'Ethos-Construction-Clink-15.jpg': 'Ethos-Construction-Clink-03.jpg',
          'Preston-Way-2540px-Ethos-Construction.jpg': 'Preston-Way-2560px-Ethos-Construction.jpg',
          'Old-Police-Station-2540px-Ethos-Construction.jpg': 'Old-Police-Station-2560px-Ethos-Construction.jpg',
          'Long-Lane-2540px-Ethos-Construction.jpg': 'Long-Lane-2560px-Ethos-Construction.jpg',
          'Ethos-projects-RS-01.jpg': 'Regency-Street-2560px-Ethos-Construction.jpg',
          'Ethos-projects-LS-01.jpg': 'Lant-Street-2560px-Ethos-Construction.jpg',
          'Ethos-projects-SR-01.jpg': 'South-Ruislip-Library-2560px-Ethos-Construction.jpg'}


def img(name):
    name = DEDUPE.get(name, name)
    assert name in ALTS, f'missing alt text for {name}'
    return name


# ---------------------------------------------------------------- projects
def parse_project(slug):
    key = 'portfolio_' + slug
    bl = [(b[0], norm(b[1]) if b[0] not in ('img', 'link') else b[1]) for b in INV[key]['blocks']]
    out = {
        'slug': slug,
        'sourceUrl': INV[key]['source_url'],
        'name': CARD_NAMES[slug],
        'heading': None, 'tagline': None,
        'card': {'label': CARD_LABELS[slug]},
        'intro': [], 'sections': [], 'galleries': [], 'credits': [], 'value': None, 'testimonial': None,
        'hero': img(HERO[slug]),
        'seo': {'title': INV[key]['title'], 'description': INV[key]['meta'].get('description')},
    }
    m = re.match(r'^(.*) (£[\d.]+[mk])$', CARD_LABELS[slug])
    out['card']['location'], out['card']['value'] = m.group(1), m.group(2)
    state = 'intro'
    current_gallery = None
    current_section = None
    for kind, t in bl:
        if kind == 'link':
            continue
        if kind == 'img':
            name = img(filename(t))
            if current_gallery is None:
                current_gallery = []
                out['galleries'].append(current_gallery)
            current_gallery.append(name)
            current_section = None
            continue
        current_gallery = None
        if kind == 'h1':
            out['heading'] = t
            continue
        if kind == 'h6' and t.upper() == 'PROJECT INFO':
            continue
        if kind == 'h2':
            out['tagline'] = t
            continue
        if kind in ('h4', 'h5') and t.startswith('Talk to us'):
            out['cta'] = strip_md(t)
            continue
        if kind == 'h6' and t.upper() == 'PROJECT TEAM' or (kind == 'p' and t == 'PROJECT TEAM'):
            state = 'team'
            continue
        if kind == 'h6':
            # Section headings. Waterloo Road's are set in capitals on the source; they are stored
            # in sentence case to match the other case studies (same words).
            heading = t if t != t.upper() else t[:1] + t[1:].lower()
            current_section = {'heading': heading, 'body': []}
            out['sections'].append(current_section)
            state = 'sections'
            continue
        if state == 'team':
            if t.upper().startswith('VALUE'):
                out['value'] = t
                continue
            if t.startswith('_“') or t.startswith('“'):
                out['testimonial'] = {'quote': [strip_md(x) for x in t.split('\n') if strip_md(x)]}
                continue
            if out['testimonial'] is not None and t.startswith('**'):
                lines = [strip_md(x) for x in t.split('\n') if strip_md(x)]
                out['testimonial']['name'] = lines[0]
                out['testimonial']['title'] = lines[1:]
                continue
            mm = re.match(r'^([^:\[]+):\s*(.*)$', t)
            assert mm, (slug, t)
            role, who = mm.group(1).strip(), mm.group(2).strip()
            lm = re.match(r'^\[(.+)\]\((.+)\)$', who)
            out['credits'].append({'role': role, 'name': lm.group(1) if lm else who, 'href': lm.group(2) if lm else None})
            continue
        if state == 'intro':
            out['intro'].append(t)
        elif state == 'sections':
            if current_section is None:
                current_section = {'heading': None, 'body': []}
                out['sections'].append(current_section)
            current_section['body'].append(t)
    assert out['heading'] and out['tagline'], slug
    return out


projects = {}
for i, slug in enumerate(WORK_ORDER):
    p = parse_project(slug)
    p['order'] = i + 1
    p['featuredOnHome'] = slug in HOME_SIX
    projects[slug] = p

# Art direction: per-project crop focus for the hero (object-position), chosen by eye.
FOCUS = json.load(open('scripts/audit/art-direction.json', encoding='utf-8'))
for slug, p in projects.items():
    p['heroFocus'] = FOCUS['heroFocus'].get(slug, '50% 50%')
    p['cardImage'] = img(CARD_IMAGES[slug])
    p['cardFocus'] = FOCUS['cardFocus'].get(slug, '50% 50%')
    json.dump(p, open(f'{OUT}/projects/{slug}.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

# ---------------------------------------------------------------- testimonials (homepage carousel)
hb = INV['home']['blocks']
testimonials = []
for i, b in enumerate(hb):
    if b[0] == 'blockquote':
        quote = [x.strip() for x in norm(b[1]).split('\n') if x.strip()]
        cite = norm(hb[i + 1][1]) if hb[i + 1][0] == 'cite' else None
        testimonials.append({'quote': quote, 'name': cite})
# Attribution organisation lines (span.title) come from the listing extraction of the source markup.
tit = LISTINGS['home_testimonials']
assert len(tit) == len(testimonials) == 6, (len(tit), len(testimonials))
for t, src in zip(testimonials, tit):
    assert t['name'] == src['cite'], (t['name'], src['cite'])
    t['organisation'] = src['title']
json.dump(testimonials, open(f'{OUT}/testimonials.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

# ---------------------------------------------------------------- pages
home = {
    'seo': {'title': INV['home']['title'], 'description': INV['home']['meta']['description']},
    'hero': {
        'lines': [T('home', 'Creating impact and building quality,', ['h1']), T('home', 'from start to finish', ['h1'])],
        'image': img('HM-5-scaled.jpg'), 'project': 'harford-manor',
    },
    # Fifth pass, on request: the two source paragraphs (about 110 words) were too much under the
    # hero, so the introduction is now one statement and three short facts, every phrase lifted
    # word for word from the source's introduction (checked by phrase()). Nothing is added.
    'intro': {
        'eyebrow': strip_md(T('home', '**ETHOS CONSTRUCTION**')),
        'statement': phrase('home', 'At Ethos Construction, we believe', 'Good design and quality construction enriches lives'),
        'facts': [
            [phrase('home', '**London-based', 'London-based'), phrase('home', '**London-based', 'specialist main contractor')],
            [phrase('home', 'We are a specialist main contractor', 'Prime residential'),
             phrase('home', 'We are a specialist main contractor', 'and residential-led mixed-use projects')],
            [phrase('home', 'We are a specialist main contractor', 'Three generations'),
             phrase('home', 'We are a specialist main contractor', 'of construction expertise')],
        ],
    },
    'selectedWork': HOME_SIX,
    # Routes into the two service pages. Excerpts are whole sentences lifted from those pages;
    # the complete text remains on /construction/ and /joinery/.
    'services': [
        {'title': T('construction', 'Construction', ['h1']), 'href': '/construction/', 'image': img('Ethos-projects-9.jpg'),
         'excerpt': [T('construction', 'We work for private individuals, architects, developers'),
                     sentence('construction', 'Every project needs different services', 'We directly employ')],
         'points': [{'label': T('construction', h, ['h3']), 'href': f'/construction/#{a}'} for h, a in
                    [('Project Management', 'project-management'), ('Quality', 'quality'), ('Health & Safety', 'health-safety'), ('Handover', 'handover')]]},
        {'title': T('joinery', 'Joinery', ['h1']), 'href': '/joinery/', 'image': img('Ethos-Construction-Harford-04.jpg'),
         'excerpt': [sentence('joinery', 'Since Ethos Construction was founded', 'In 2018, our joinery division'),
                     T('joinery', 'St James Interiors creates joinery for all our')],
         'points': [{'label': T('joinery', h, ['h3']), 'href': f'/joinery/#{a}'} for h, a in
                    [('Workshop', 'workshop'), ('Craftsmanship', 'craftsmanship'), ('Installation', 'installation')]]},
    ],
}
json.dump(home, open(f'{OUT}/pages/home.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

def natural(source, display):
    """Natural-case text for a label the source sets in capitals (shown in capitals by CSS)."""
    assert display.upper() == source.upper(), (source, display)
    return display


about = {
    'seo': {'title': INV['about-us']['title'], 'description': INV['about-us']['meta']['description']},
    'title': 'About',
    'intro': [T('about-us', 'Ethos Construction is a niche main contractor')],
    'images': {'opening': img('About-1.jpg'), 'afterWho': img('About-3.jpg'), 'afterValues': img('About-4.jpg'), 'closing': img('About-6.jpg')},
    'who': {
        'id': 'who-we-are', 'heading': T('about-us', 'Who we are', ['h3']),
        'body': [T('about-us', 'We are a third-generation construction business')],
        'director': {'label': natural(T('about-us', 'PRITESH LAD, DIRECTOR', ['h6']), 'Pritesh Lad, Director'),
                     'sourceLabel': T('about-us', 'PRITESH LAD, DIRECTOR', ['h6']),
                     'body': [T('about-us', 'In 2009, Pritesh Lad established'), T('about-us', 'As a child, during holidays and weekends')]},
    },
    'values': {
        'id': 'values', 'heading': T('about-us', 'Values', ['h3']),
        'items': [
            {'name': 'Respect', 'sourceLabel': T('about-us', 'RESPECT', ['h6']), 'body': [T('about-us', 'We are kind and friendly to everyone')]},
            {'name': 'Proactivity', 'sourceLabel': T('about-us', 'PROACTIVITY', ['h6']), 'body': [T('about-us', 'We always think ahead')]},
            {'name': 'Collaboration', 'sourceLabel': T('about-us', 'COLLABORATION', ['h6']), 'body': [T('about-us', 'Throughout each project, we work collaboratively')]},
        ],
    },
    'ethos': {
        'id': 'ethos', 'heading': T('about-us', 'Ethos', ['h3']),
        'body': [T('about-us', 'Our ethos and can-do culture'), T('about-us', 'It is this that allows us'), T('about-us', 'See examples of our')],
    },
}
json.dump(about, open(f'{OUT}/pages/about.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

construction = {
    'seo': {'title': INV['construction']['title'], 'description': INV['construction']['meta']['description']},
    'title': 'Construction',
    'intro': [T('construction', 'We work for private individuals'), T('construction', 'Every project needs different services')],
    'openingImage': img('Ethos-projects-9.jpg'),
    'sections': [
        {'id': 'project-management', 'heading': T('construction', 'Project Management', ['h3']), 'body': [T('construction', 'Our project managers have been with')],
         'image': img('Ethos-Construction-Newspaper-09.jpg'), 'imageAlt': 'Newspaper House, Southwark: the completed building from the street'},
        {'id': 'quality', 'heading': T('construction', 'Quality', ['h3']),
         'body': [T('construction', 'Our [founders]'), T('construction', 'The passionate craftspeople'), T('construction', 'Each construction project is lead')],
         'image': img('Ethos-Construction-Clink-12.jpg')},
        {'id': 'health-safety', 'heading': T('construction', 'Health & Safety', ['h3']), 'body': [T('construction', 'Each project undergoes an initial')],
         'image': img('Ethos-Construction-Clink-15.jpg')},
        {'id': 'handover', 'heading': T('construction', 'Handover', ['h3']),
         'body': [T('construction', 'Once a project is complete'), T('construction', '[View some of our previous work.]')],
         'image': img('Ethos-Construction-handover.jpg')},
    ],
    'relatedProjects': ['victor-wharf', 'harford-manor', 'kingstown-street'],
}
json.dump(construction, open(f'{OUT}/pages/construction.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

cats = [T('joinery', p) for p in ('Architectural –', 'Furniture –', 'Kitchens –', 'Bathrooms –')]
joinery = {
    'seo': {'title': INV['joinery']['title'], 'description': INV['joinery']['meta']['description']},
    'title': 'Joinery',
    'intro': [T('joinery', 'Since Ethos Construction was founded'), T('joinery', 'St James Interiors creates joinery')],
    'openingImage': img('Ethos-Construction-Harford-04.jpg'),
    'sections': [
        {'id': 'workshop', 'heading': T('joinery', 'Workshop', ['h3']),
         'body': [T('joinery', 'A team of highly skilled'), T('joinery', 'We continually invest in new manufacturing')],
         'image': img('Ethos-workshop-1.jpg')},
        {'id': 'craftsmanship', 'heading': T('joinery', 'Craftsmanship', ['h3']),
         'body': [T('joinery', 'We are experienced in working'), T('joinery', 'We are skilled at all types of joinery:')],
         'categories': [{'term': c.split(' – ', 1)[0], 'detail': c.split(' – ', 1)[1]} for c in cats],
         'image': img('Ethos-Construction-Harford-14.jpg')},
        {'id': 'installation', 'heading': T('joinery', 'Installation', ['h3']),
         'body': [T('joinery', 'Our installation teams are proactive'), T('joinery', 'Deliveries are undertaken')],
         'externalLink': {'label': natural(strip_md(re.sub(r'^\[(.*)\]\(.*\)$', r'\1', T('joinery', '[VISIT THE ST JAMES INTERIORS WEBSITE]'))),
                                           'Visit the St James Interiors website'),
                          'sourceLabel': strip_md(re.sub(r'^\[(.*)\]\(.*\)$', r'\1', T('joinery', '[VISIT THE ST JAMES INTERIORS WEBSITE]'))),
                          'href': 'https://www.stjamesinteriors.com/'},
         'image': img('Ethos-projects-6.jpg')},
    ],
}
json.dump(joinery, open(f'{OUT}/pages/joinery.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

contact = {
    'seo': {'title': INV['contact']['title'], 'description': INV['contact']['meta']['description']},
    'title': 'Contact',
    'intro': [T('contact', 'Our clients value us'), T('contact', 'Contact us about your project.')],
    'form': {'fields': [{'name': 'your-name', 'label': 'Name', 'type': 'text', 'autocomplete': 'name'},
                        {'name': 'your-email', 'label': 'Email', 'type': 'email', 'autocomplete': 'email'},
                        {'name': 'your-phone', 'label': 'Telephone', 'type': 'tel', 'autocomplete': 'tel'}],
             'submit': 'Request Callback', 'requiredMarker': '*'},
    'locationLabel': strip_md(T('contact', '**Our location**')),
    'contactLabel': strip_md(T('contact', '**Contact us**')),
    'recruitment': T('contact', 'We are always interested in hearing'),
}
json.dump(contact, open(f'{OUT}/pages/contact.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

work = {
    'seo': {'title': INV['work']['title'], 'description': INV['work']['meta']['description']},
    'title': 'Work',
    'intro': [T('work', 'We are proud of the work'), T('work', 'While the majority of our projects')],
    'order': WORK_ORDER,
    'outro': T('work', 'Browse the posts on our'),
}
json.dump(work, open(f'{OUT}/pages/work.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)


# ---------------------------------------------------------------- policies
def policy(page, slug, title):
    out = []
    bl = INV[page]['blocks']
    i = 0
    while i < len(bl):
        kind, t = bl[i][0], norm(bl[i][1])
        if kind == 'h1':
            i += 1; continue
        if kind == 'li':
            items = []
            while i < len(bl) and bl[i][0] == 'li':
                items.append(norm(bl[i][1])); i += 1
            out.append({'type': 'list', 'items': items}); continue
        if re.fullmatch(r'\*\*[^*]+\*\*', t):
            out.append({'type': 'heading', 'text': strip_md(t)})
        else:
            out.append({'type': 'paragraph', 'text': t})
        i += 1
    desc = INV[page]['meta'].get('description') or ''
    first = next(b['text'] for b in out if b['type'] == 'paragraph')
    data = {'slug': slug, 'sourceUrl': INV[page]['source_url'], 'title': title,
            'sourceHeading': norm(next(b[1] for b in bl if b[0] == 'h1')),
            'seo': {'title': INV[page]['title'], 'description': desc if len(desc) > 20 else re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', first)[:155]},
            'blocks': out}
    json.dump(data, open(f'{OUT}/policies/{slug}.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)


policy('privacy-policy', 'privacy-policy', 'Privacy policy')
policy('cookie-policy', 'cookie-policy', 'Cookie policy')
policy('disclaimer-policy', 'disclaimer-policy', 'Disclaimer')

print('projects:', len(projects), '| testimonials:', len(testimonials))
for slug, p in projects.items():
    print(f"  {slug:20s} intro={len(p['intro'])} sections={len(p['sections'])} galleries={[len(g) for g in p['galleries']]} credits={len(p['credits'])} value={p['value']!r} testimonial={'yes' if p['testimonial'] else 'no'}")
