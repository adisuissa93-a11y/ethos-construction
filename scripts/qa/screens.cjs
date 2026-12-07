// Usage: node scripts/qa/screens.cjs <baseUrl> <outDir> <widths comma> <paths...>
// Full-page screenshots after scrolling through the page (so lazy images and reveals settle).
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const [base, out, widthsArg, ...paths] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const widths = widthsArg.split(',').map(Number);
const heights = { 390: 844, 768: 1024, 1440: 900, 1920: 1080 };
(async () => {
const browser = await chromium.launch();
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: heights[w] || 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    const name = (p.replace(/\//g, '_').replace(/^_|_$/g, '') || 'home') + `-${w}`;
    await page.waitForTimeout(1600); // let the opening animation finish
    await page.screenshot({ path: `${out}/${name}-fold.png` });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    });
    await page.waitForTimeout(900);
    // Back to the top so fixed and sticky elements sit where a reader first sees them.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
    console.log('shot', name, errors.length ? 'ERRORS: ' + errors.join(' | ') : '');
    errors.length = 0;
  }
  await ctx.close();
}
await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
