"""
Contrast of white text over photographs, from the captures made by text-over-image.cjs.

For each region the photograph behind the text (text hidden) is reduced to the luminance of its
brighter pixels: the 90th percentile (typical worst case under the letters) and the 99th (the very
brightest spots, e.g. a lamp). The contrast of the weakest colour the region's letters are
drawn in (recorded by the capture script; a translucent colour is mixed with the photograph)
against each is reported. Display type needs 3:1 (WCAG large text), smaller text 4.5:1. This is a
conservative estimate: it assumes letters may fall on the brightest part of their box.

Run: python3 -I scripts/qa/text-over-image.py   (writes qa-output/text-over-image/result.json)
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(ROOT, 'qa-output', 'text-over-image')


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lum(rgb):
    r, g, b = rgb
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def parse(css):
    # rgb(244, 244, 244) / rgba(244, 244, 244, 0.86) / rgb(244 244 244 / 0.86)
    nums = [float(n) for n in css.replace('rgba', '').replace('rgb', '').strip('() ').replace('/', ' ').replace(',', ' ').split()]
    return nums[:3], (nums[3] if len(nums) > 3 else 1.0)


def ratio(bg, colours):
    worst = None
    for css in colours or ['rgb(244, 244, 244)']:
        rgb, a = parse(css)
        if a == 0:
            continue
        text = a * lum(rgb) + (1 - a) * bg
        hi, lo = max(text, bg), min(text, bg)
        r = (hi + 0.05) / (lo + 0.05)
        worst = r if worst is None else min(worst, r)
    return worst


index = json.load(open(os.path.join(DIR, 'index.json')))
rows = []
fails = 0
for item in index:
    im = Image.open(os.path.join(DIR, item['file'])).convert('RGB')
    im.thumbnail((400, 400))
    ls = sorted(lum(p) for p in list(im.getdata()))
    p90 = ls[int(len(ls) * 0.90) - 1]
    p99 = ls[int(len(ls) * 0.99) - 1]
    need = 3.0 if item['kind'] == 'large' else 4.5
    r90, r99 = ratio(p90, item.get('colours')), ratio(p99, item.get('colours'))
    ok = r90 >= need
    fails += 0 if ok else 1
    rows.append({**item, 'contrast_p90': round(r90, 2), 'contrast_p99': round(r99, 2), 'needed': need, 'pass': ok})

rows.sort(key=lambda r: r['contrast_p90'] / r['needed'])
for r in rows[:12]:
    print(f"{r['width']:>5} {r['route']:<34} {r['selector']:<15} p90 {r['contrast_p90']:>5}:1  p99 {r['contrast_p99']:>5}:1  need {r['needed']}  {'ok' if r['pass'] else 'BELOW'}")
print(f'{len(rows)} regions, {fails} below the threshold at the 90th percentile')
json.dump(rows, open(os.path.join(DIR, 'result.json'), 'w'), indent=2)
sys.exit(1 if fails else 0)
