"""Copy downloaded originals into the project, grouped by their source association.

Usage: python3 -I scripts/audit/organise-assets.py <originals-dir> <repo-root>
Filenames keep their original WordPress names (minus the uploads year/month folder)
so every asset can be traced back to its source URL in docs/asset-manifest.md.
"""
import os, re, shutil, sys, json
src, root = sys.argv[1], sys.argv[2]
GROUPS = [
    (r'Clink-|VictorWharf', 'victor-wharf'), (r'Harford-|HM-5|Background-01', 'harford-manor'),
    (r'Kingstown|footer2', 'kingstown-street'), (r'Newspaper', 'newspaper-house'), (r'Waterloo', 'waterloo-road'),
    (r'Preston-Way', 'preston-waye'), (r'Old-Police', 'old-police-station'), (r'Long-Lane', 'long-lane'),
    (r'Regency|RS-01', 'regency-street'), (r'Lant-Street|LS-01', 'lant-street'), (r'Ruislip|SR-01', 'ruislip-library'),
    (r'FG-01|Fortis-Green', 'station-house'), (r'About-', 'about'), (r'projects-9|handover', 'construction'),
    (r'projects-6|workshop', 'joinery'), (r'ETHOS|Ethos-2|Pin-button', 'brand'),
]
# Exact or near-exact duplicates and baked-overlay variants: kept for traceability, not built.
UNUSED = {
    'Ethos-2.png': "black tree emblem (2498x2399) used only as the source footer's scroll-to-top button; the new footer is near-black and needs no scroll-to-top (the header is sticky). The emblem appears via the logo files and favicon.",
    'Preston-Way-2540px-Ethos-Construction.jpg': 'duplicate of Preston-Way-2560px-Ethos-Construction.jpg (Work card on source)',
    'Old-Police-Station-2540px-Ethos-Construction.jpg': 'duplicate of Old-Police-Station-2560px-Ethos-Construction.jpg (Work card on source)',
    'Long-Lane-2540px-Ethos-Construction.jpg': 'duplicate of Long-Lane-2560px-Ethos-Construction.jpg (Work card on source)',
    'Ethos-projects-RS-01.jpg': 'same photograph as Regency-Street-2560px-Ethos-Construction.jpg, alternative crop (Work card on source)',
    'Ethos-projects-LS-01.jpg': 'same photograph as Lant-Street-2560px-Ethos-Construction.jpg, alternative crop (Work card on source)',
    'Ethos-projects-SR-01.jpg': 'same photograph as South-Ruislip-Library-2560px-Ethos-Construction.jpg, alternative crop (Home/Work card on source)',
    'Ethos-Construction-Clink-15.jpg': 'pixel-identical to Ethos-Construction-Clink-03.jpg (Construction page on source)',
    'Background-01.jpg': 'darkened Harford Manor rear elevation used behind homepage testimonials and Harford CTA',
    'Ethos-Construction-VictorWharf-cta.jpg': 'darkened copy of Clink-03 (CTA background)',
    'Ethos-Construction-NewspaperHse-cta.jpg': 'washed-out copy of Newspaper-09 (CTA background)',
    'Ethos-Construction-Waterloo-cta.jpg': 'darkened copy of Waterloo-Rd-01 (CTA background)',
    'Ethos-projects-footer2.jpg': 'Kingstown Street mews view with a baked-in white wash (CTA background); no unwashed original found publicly',
    'Preston-Way-cta-Ethos-Construction.jpg': 'darkened copy of the Preston Waye image (CTA background)',
    'Old-Police-Station-cta-Ethos-Construction.jpg': 'darkened copy of the Old Police Station image (CTA background)',
    'Long-Lane-cta-Ethos-Construction.jpg': 'darkened copy of the Long Lane image (CTA background)',
    'Regency-Street-cta-Ethos-Construction.jpg': 'darkened copy of the Regency Street image (CTA background)',
    'Lant-Street-cta-Ethos-Construction.jpg': 'darkened copy of the Lant Street image (CTA background)',
    'South-Ruislip-Library-cta-Ethos-Construction.jpg': 'darkened copy of the Ruislip Library image (CTA background)',
    'Fortis-Green-cta-Ethos-Construction.jpg': 'darkened copy of Ethos-projects-FG-01.jpg (CTA background)',
    'Pin-button-Ethos2.png': 'Google Maps marker for the contact map (map embed not carried into preview)',
}
placed = {}
for f in sorted(os.listdir(src)):
    name = re.sub(r'^\d{4}_\d{2}_', '', f)
    ym = '/'.join(re.match(r'^(\d{4})_(\d{2})_', f).groups())
    group = next((g for pat, g in GROUPS if re.search(pat, name)), None)
    assert group, f
    if name in UNUSED:
        dest = os.path.join(root, 'source-assets', 'unused-variants', group, name)
    else:
        dest = os.path.join(root, 'src', 'assets', 'images', group, name)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    shutil.copy2(os.path.join(src, f), dest)
    placed[name] = {'source_url': f'https://ethosconstruction.co.uk/wp-content/uploads/{ym}/{name}',
                    'path': os.path.relpath(dest, root), 'group': group, 'unused_reason': UNUSED.get(name)}
json.dump(placed, open(os.path.join(root, 'scripts', 'audit', 'asset-locations.json'), 'w'), indent=1)
print(len(placed), 'placed;', sum(1 for v in placed.values() if v['unused_reason']), 'kept as unbuilt variants')
