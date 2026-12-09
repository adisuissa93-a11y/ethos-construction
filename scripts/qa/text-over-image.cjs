// Text set over photographs: captures the photograph behind each block of white text (with the text
// itself hidden) so its contrast can be measured. Automated checkers such as axe cannot do this.
// Usage: node scripts/qa/text-over-image.cjs <baseUrl>   then   python3 -I scripts/qa/text-over-image.py
// Writes qa-output/text-over-image/*.png and qa-output/text-over-image/index.json.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const out = path.resolve(__dirname, '../../qa-output/text-over-image');
fs.mkdirSync(out, { recursive: true });

// [route, selector, kind]: kind "large" (display type, 3:1 needed) or "small" (4.5:1 needed).
// Only projects whose opening sets the title over the photograph: those with a single photograph
// open with the title beside it, on the dark ground (built pages are read to tell which).
const dist = path.resolve(__dirname, '../../dist/portfolio');
const projects = fs
  .readdirSync(path.resolve(__dirname, '../../src/content/projects'))
  .map((f) => f.replace(/\.json$/, ''))
  .filter((s) => !fs.readFileSync(path.join(dist, s, 'index.html'), 'utf8').includes('class="p-open p-open--single'));
// About (title above a wide photograph) and Joinery (title beside its photograph) set no text over
// photographs; Construction opens on a photograph band with the title over it.
const openings = ['/', '/construction/', ...projects.map((s) => `/portfolio/${s}/`)];
const targets = [
  // The header's own text over each opening photograph (its scrim stays in place).
  ...openings.flatMap((r) => [[r, '[data-header-nav]', 'small'], [r, '.logo', 'small']]),
  ['/', '.hero__title', 'large'],
  ['/', '.hero__foot', 'small'],
  ['/construction/', '.io__title', 'large'],
  // Construction and Joinery: the open panel's title and link, and (on phones, where the panels
  // are a split screen) the narrow panel's vertical name.
  ['/', '[data-craft-panel="1"] .craft__title', 'large'],
  ['/', '[data-craft-panel="1"] .craft__go', 'small'],
  ['/', '[data-craft-panel="2"] .craft__title', 'large'],
  ['/', '[data-craft-panel="2"] .craft__side', 'small'],
  // Selected Work on phones: each slide's caption (the slider is not shown on desktop).
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => ['/', `.sw__slide:nth-child(${n}) .sw__cap`, 'small']), // 7: the closing "View more" card
  ...projects.flatMap((s) => [
    [`/portfolio/${s}/`, '.p-open__name', 'large'],
    [`/portfolio/${s}/`, '.p-open__place', 'large'],
    [`/portfolio/${s}/`, '.p-open__foot', 'small'],
    [`/portfolio/${s}/`, '.crumbs', 'small'],
  ]),
];

(async () => {
  const browser = await chromium.launch();
  const index = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ethos-intro', 'seen'); } catch (e) {} });
    const page = await ctx.newPage();
    let current = null;
    for (const [route, sel, kind] of targets) {
      const inHeader = sel === '[data-header-nav]' || sel === '.logo';
      // The header (unless its own text is measured) and the floating "Talk to us" button are hidden:
      // they sit over the photograph but are not part of the text being measured.
      const hideHeader = '[data-header],.ttu-dock{visibility:hidden!important}';
      if (current !== route + inHeader) {
        await page.goto(base + route, { waitUntil: 'networkidle' });
        if (!inHeader) await page.addStyleTag({ content: hideHeader });
        current = route + inHeader;
      }
      const box = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        // Bring blocks further down the page into view (openings are already there), and a slide
        // to its resting place in its slider.
        const pre = el.getBoundingClientRect();
        if (pre.bottom > innerHeight || pre.top < 0) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        const slide = el.closest('[data-rail] > *');
        if (slide) {
          const rail = slide.parentElement;
          rail.style.scrollBehavior = 'auto';
          rail.scrollLeft = slide.offsetLeft - rail.children[0].offsetLeft;
        }
        // The colours its letters are actually drawn in (before they are hidden), so the
        // weakest one is the one measured: e.g. a muted breadcrumb, not just white links.
        const colours = new Set();
        [el, ...el.querySelectorAll('*')].forEach((n) => {
          const own = [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
          const cs = getComputedStyle(n);
          if (own && cs.visibility !== 'hidden' && !n.closest('.visually-hidden')) colours.add(cs.color);
          if (n.tagName === 'svg' || n.tagName === 'SVG') colours.add(cs.color);
        });
        el.querySelectorAll('*').forEach((n) => { n.style.setProperty('color', 'transparent', 'important'); n.style.setProperty('text-shadow', 'none', 'important'); n.style.setProperty('border-color', 'transparent', 'important'); n.style.setProperty('background', 'transparent', 'important'); });
        el.querySelectorAll('img').forEach((i) => i.style.setProperty('opacity', '0', 'important'));
        el.style.setProperty('color', 'transparent', 'important');
        el.style.setProperty('text-shadow', 'none', 'important');
        el.style.setProperty('border-color', 'transparent', 'important');
        const r = el.getBoundingClientRect();
        const shown = getComputedStyle(el).visibility !== 'hidden';
        return { x: r.left, y: r.top, width: r.width, height: r.height, colours: [...colours], shown };
      }, sel);
      // Not shown at this width (or its text is hidden here, like the closed craft panel's title):
      // nothing to measure. Undo the hiding before moving on.
      if (!box || box.width < 2 || box.height < 2 || !box.shown) {
        if (box) {
          await page.reload({ waitUntil: 'networkidle' });
          if (!inHeader) await page.addStyleTag({ content: hideHeader });
        }
        continue;
      }
      const file = `${w}${route.replace(/\//g, '_')}${sel.replace(/[^a-z0-9-]/gi, '')}.png`;
      const { colours, shown, ...clip } = box;
      await page.screenshot({ path: path.join(out, file), clip });
      // Undo, so the next selector on the same page sees the page as it is.
      await page.reload({ waitUntil: 'networkidle' });
      if (!inHeader) await page.addStyleTag({ content: hideHeader });
      index.push({ width: w, route, selector: sel, kind, file, colours });
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 2));
  console.log(`${index.length} regions captured`);
  await browser.close();
})();
