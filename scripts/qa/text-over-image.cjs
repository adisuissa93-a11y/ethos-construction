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
const projects = fs
  .readdirSync(path.resolve(__dirname, '../../src/content/projects'))
  .map((f) => f.replace(/\.json$/, ''));
const openings = ['/', '/about-us/', '/construction/', '/joinery/', ...projects.map((s) => `/portfolio/${s}/`)];
const targets = [
  // The header's own text over each opening photograph (its scrim stays in place).
  ...openings.flatMap((r) => [[r, '[data-header-nav]', 'small'], [r, '.logo', 'small']]),
  ['/', '.hero__title', 'large'],
  ['/', '.hero__foot', 'small'],
  ['/about-us/', '.po__title', 'large'],
  ['/construction/', '.po__title', 'large'],
  ['/joinery/', '.po__title', 'large'],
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
      const hideHeader = '[data-header]{visibility:hidden!important}';
      if (current !== route + inHeader) {
        await page.goto(base + route, { waitUntil: 'networkidle' });
        if (!inHeader) await page.addStyleTag({ content: hideHeader });
        current = route + inHeader;
      }
      const box = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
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
        return { x: r.left, y: r.top, width: r.width, height: r.height, colours: [...colours] };
      }, sel);
      if (!box || box.width < 2 || box.height < 2) continue;
      const file = `${w}${route.replace(/\//g, '_')}${sel.replace(/[^a-z-]/gi, '')}.png`;
      const { colours, ...clip } = box;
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
