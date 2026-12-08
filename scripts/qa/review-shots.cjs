// Review screenshots for docs/screenshots. Usage: node scripts/qa/review-shots.cjs <baseUrl> <outDir>
// Folds at 1440×900 and 390×844 (2x), full pages at 1x, and the three signature moments:
// the opening sequence (a strip of frames), the Selected Work slider at rest and mid-drag, and
// the craftsmanship panels with one panel expanded. Pages other than the sequence strip are
// captured as repeat visits (the sequence already seen), so they show the finished state.
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const [base = 'http://127.0.0.1:4321', out = 'docs/screenshots'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const pages = [
  ['/', 'home'],
  ['/work/', 'work'],
  ['/portfolio/harford-manor/', 'project-harford-manor'],
  ['/about-us/', 'about'],
  ['/construction/', 'construction'],
  ['/joinery/', 'joinery'],
  ['/contact/', 'contact'],
];
const jpeg = { type: 'jpeg', quality: 74 };
const seen = async (ctx) => ctx.addInitScript(() => { try { sessionStorage.setItem('ethos-intro', 'seen'); } catch (e) {} });
const scrollThrough = async (page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 450) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 110)); }
  });
  await page.waitForTimeout(1400);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
};

(async () => {
  const browser = await chromium.launch();

  // Folds
  for (const [w, h, tag] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await seen(ctx);
    const page = await ctx.newPage();
    for (const [p, name] of pages) {
      await page.goto(base + p, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1700);
      await page.screenshot({ path: `${out}/${name}-${tag}.jpg`, ...jpeg });
      console.log('fold', name, tag);
    }
    await ctx.close();
  }

  // Full pages (1x)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await seen(ctx);
    const page = await ctx.newPage();
    for (const [p, name] of pages.filter(([, n]) => ['home', 'project-harford-manor', 'work'].includes(n))) {
      await page.goto(base + p, { waitUntil: 'networkidle' });
      await scrollThrough(page);
      await page.screenshot({ path: `${out}/${name}-desktop-full.jpg`, fullPage: true, type: 'jpeg', quality: 68 });
      console.log('full', name);
    }
    await ctx.close();
  }

  // Signature moments (2x)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await seen(ctx);
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    // Selected Work: its heading just under the header, at rest, then held mid-drag with the mouse.
    const head = await page.evaluate(() => document.querySelector('.showcase__head').getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(head - 110));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/home-selected-work-desktop.jpg`, ...jpeg });
    await page.mouse.move(980, 520);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(980 - i * 32, 520); await page.waitForTimeout(16); }
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/home-selected-work-drag-desktop.jpg`, ...jpeg });
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const craft = page.locator('.craft__panel');
    await craft.first().scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 140));
    await page.waitForTimeout(1300);
    const b = await craft.nth(1).boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `${out}/home-craft-desktop.jpg`, ...jpeg });
    console.log('signature moments');
    await ctx.close();
  }

  // Opening sequence: frames at fixed times from navigation (first visit), 1x.
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'commit' });
    const t0 = Date.now();
    for (const t of [200, 700, 1000, 1350, 1700, 2500]) {
      const wait = t - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
      await page.screenshot({ path: `${out}/.intro-${t}.png` });
    }
    console.log('sequence frames');
    await ctx.close();
  }

  await browser.close();
})();
