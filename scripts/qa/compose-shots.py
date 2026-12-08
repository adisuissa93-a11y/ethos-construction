"""
Second half of `npm run qa:shots`: assembles the images review-shots.cjs leaves in docs/screenshots.

- home-intro-sequence.jpg: the opening-sequence frames (.intro-<ms>.png) as a labelled 3 x 2 sheet.
- compare-*.jpg: the first preview (docs/screenshots/v1/) beside this version, same 1440 x 900 framing.

Needs Pillow. Run: python3 -I scripts/qa/compose-shots.py
"""
import glob
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, 'docs', 'screenshots')
PAPER, INK = (244, 244, 242), (9, 9, 9)

frames = sorted(glob.glob(os.path.join(D, '.intro-*.png')), key=lambda f: int(f.split('-')[-1][:-4]))
if frames:
    w, h, gap, label = 720, 450, 12, 34
    sheet = Image.new('RGB', (3 * w + 2 * gap, 2 * (h + label) + gap), PAPER)
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(frames[:6]):
        x, y = (i % 3) * (w + gap), (i // 3) * (h + label + gap)
        sheet.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y + label))
        d.text((x + 2, y + 10), f"{int(f.split('-')[-1][:-4])} ms after navigation", fill=INK)
    sheet.save(os.path.join(D, 'home-intro-sequence.jpg'), quality=78)
    for f in frames:
        os.remove(f)


def compare(before, after, out, label):
    a = Image.open(os.path.join(D, before)).convert('RGB')
    b = Image.open(os.path.join(D, after)).convert('RGB')
    W = 1200
    a = a.resize((W, int(a.size[1] * W / a.size[0])))
    b = b.resize((W, int(b.size[1] * W / b.size[0])))
    s = Image.new('RGB', (2 * W + 24, max(a.size[1], b.size[1]) + 40), PAPER)
    d = ImageDraw.Draw(s)
    s.paste(a, (0, 40))
    s.paste(b, (W + 24, 40))
    d.text((4, 14), f'{label}: previous preview (v1)', fill=INK)
    d.text((W + 28, 14), f'{label}: this version (v2)', fill=INK)
    s.save(os.path.join(D, out), quality=76)


# v1/home-selected-work-desktop.jpg and v1/home-construction-joinery-desktop.jpg were captured from the
# first preview's build (commit 90ffbb1) with each section's top at the top of a 1440 x 900 screen.
compare('v1/home-desktop.jpg', 'home-desktop.jpg', 'compare-home-hero.jpg', 'Homepage, first screen')
compare('v1/home-selected-work-desktop.jpg', 'home-selected-work-desktop.jpg', 'compare-home-selected-work.jpg', 'Homepage, selected work')
compare('v1/home-construction-joinery-desktop.jpg', 'home-craft-desktop.jpg', 'compare-home-craft.jpg', 'Homepage, construction and joinery')
compare('v1/project-harford-manor-desktop.jpg', 'project-harford-manor-desktop.jpg', 'compare-project-harford-manor.jpg', 'Project page, first screen')
compare('v1/work-desktop.jpg', 'work-desktop.jpg', 'compare-work.jpg', 'Work, first screen')
print(f'{len(frames)} sequence frames assembled; 5 comparisons written')
