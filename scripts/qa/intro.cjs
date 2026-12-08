// Opening sequence checks in a real browser. Usage: node scripts/qa/intro.cjs <baseUrl>
// Covers: first visit, repeat visit, skip button, Escape, replay (homepage and inner page),
// reduced motion, slow hero image, failed hero image, no JavaScript, direct project links,
// Back navigation, timing, and phones at 375 and 390 (playback, tap to skip, repeat visit).
// Results also go to qa-output/intro.json.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' - ' + detail : ''}`);
};

// The finished hero: overlay gone, image unclipped, headline and credit visible.
const finalState = (page) =>
  page.evaluate(() => {
    const d = document.documentElement;
    const ap = document.querySelector('[data-hero-aperture]');
    const title = document.querySelector('[data-hero-title]');
    const credit = document.querySelector('[data-hero-arrive]');
    const overlay = document.querySelector('[data-intro]');
    const clip = ap ? getComputedStyle(ap).clipPath : 'none';
    return {
      introOn: d.classList.contains('intro-on'),
      overlayShown: overlay ? getComputedStyle(overlay).display !== 'none' : false,
      clipOpen: clip === 'none' || /inset\(0(px)?( 0(px)?)*\)/.test(clip),
      clip,
      titleOpacity: title ? Number(getComputedStyle(title).opacity) : 0,
      titleText: title ? title.textContent.replace(/\s+/g, ' ').trim() : '',
      creditOpacity: credit ? Number(getComputedStyle(credit).opacity) : 0,
      clones: document.querySelectorAll('.hero__aperture--clone').length,
      logoOpacity: Number(getComputedStyle(document.querySelector('[data-header-logo]')).opacity),
      dataIntro: d.dataset.introState || null,
    };
  });
const isFinal = (s) => !s.introOn && !s.overlayShown && s.clipOpen && s.titleOpacity === 1 && s.creditOpacity === 1 && s.clones === 0 && s.logoOpacity === 1;
const HEADLINE = 'Creating impact and building quality, from start to finish';

(async () => {
  const browser = await chromium.launch();
  const vp = { width: 1440, height: 900 };

  // ------------------------------------------------------------ first visit, then repeat visit
  {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const t0 = Date.now();
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForTimeout(250);
    const early = await page.evaluate(() => ({
      on: document.documentElement.classList.contains('intro-on'),
      logo: Number(getComputedStyle(document.querySelector('[data-intro-logo]')).opacity) > 0,
      skip: !!document.querySelector('[data-intro-skip]') && getComputedStyle(document.querySelector('[data-intro-skip]')).display !== 'none',
    }));
    check('first visit: opening sequence starts (intro-on)', early.on);
    check('first visit: logo visible within 250ms', early.logo);
    check('first visit: Skip intro control present from the start', early.skip);
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 6000 });
    const took = Date.now() - t0;
    const s = await finalState(page);
    check('first visit: settles into the finished hero', isFinal(s) && s.dataIntro === 'settled', JSON.stringify(s));
    check('first visit: completes within 2.5s of navigation (+ test overhead)', took <= 2900, `${took}ms wall clock from goto`);
    check('first visit: headline text unchanged after line masks', s.titleText === HEADLINE, s.titleText);
    check('first visit: no script errors', errors.length === 0, errors.join(' | '));

    // Repeat visit in the same session: no sequence.
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForTimeout(120);
    check('repeat visit: no sequence on the second homepage view', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    await page.waitForLoadState('load');
    check('repeat visit: hero in finished state', isFinal(await finalState(page)));

    // Inner page -> Back: the sequence does not restart.
    await page.goto(base + '/work/', { waitUntil: 'load' });
    check('inner page: never plays the sequence', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForTimeout(150);
    check('Back to homepage: sequence does not restart', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));

    // Replay from the homepage footer.
    await page.waitForLoadState('load');
    const replay = page.locator('[data-intro-replay]');
    check('replay: control visible in footer', await replay.isVisible());
    await replay.scrollIntoViewIfNeeded();
    await replay.click();
    await page.waitForTimeout(200);
    const rp = await page.evaluate(() => ({ on: document.documentElement.classList.contains('intro-on'), y: window.scrollY }));
    check('replay: plays again from the top of the page', rp.on && rp.y === 0, JSON.stringify(rp));
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 6000 });
    check('replay: settles into the finished hero', isFinal(await finalState(page)));
    await ctx.close();
  }

  // ------------------------------------------------------------ replay from an inner page
  {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.goto(base + '/contact/', { waitUntil: 'load' });
    const btn = page.locator('[data-intro-replay]');
    await btn.scrollIntoViewIfNeeded();
    await Promise.all([page.waitForURL(base + '/'), btn.click()]);
    await page.waitForTimeout(150);
    check('replay from inner page: homepage plays the sequence', await page.evaluate(() => document.documentElement.classList.contains('intro-on')));
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 6000 });
    await page.reload({ waitUntil: 'commit' });
    await page.waitForTimeout(120);
    check('replay from inner page: once only (reload after it does not replay)', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    await ctx.close();
  }

  // ------------------------------------------------------------ skip button, Escape
  for (const how of ['button', 'Escape', 'scroll']) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForSelector('html.intro-running', { timeout: 4000 });
    await page.waitForTimeout(500);
    const t = Date.now();
    if (how === 'button') await page.locator('[data-intro-skip]').click();
    else if (how === 'Escape') await page.keyboard.press('Escape');
    else await page.mouse.wheel(0, 400);
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 2000 });
    const s = await finalState(page);
    check(`skip (${how}): finished hero immediately`, isFinal(s) && s.dataIntro === 'skipped' && Date.now() - t < 600, `${Date.now() - t}ms ${JSON.stringify(s)}`);
    if (how === 'button') {
      const focus = await page.evaluate(() => {
        const a = document.activeElement;
        return { tag: a ? a.tagName : null, visible: !!a && (a === document.body || a.getClientRects().length > 0) };
      });
      check('skip (button): focus is not left on a hidden element', focus.visible, JSON.stringify(focus));
    }
    await ctx.close();
  }

  // ------------------------------------------------------------ keyboard: Tab from the start
  {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForSelector('html.intro-running', { timeout: 4000 });
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => (document.activeElement ? document.activeElement.textContent.trim() : ''));
    check('keyboard: first Tab reaches the skip link (page still usable)', /Skip to content|Skip intro/.test(first), first);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check('keyboard: activating it ends the sequence', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    await ctx.close();
  }

  // ------------------------------------------------------------ reduced motion
  {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForTimeout(100);
    check('reduced motion: no sequence', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    await page.waitForLoadState('load');
    check('reduced motion: hero immediately in finished state', isFinal(await finalState(page)));
    check('reduced motion: replay control hidden', !(await page.locator('[data-intro-replay]').isVisible()));
    await ctx.close();
  }

  // ------------------------------------------------------------ slow and failed hero image
  for (const mode of ['slow', 'failed']) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.route(/Harford-02.*\.(avif|webp|jpe?g)/, async (route) => {
      if (mode === 'failed') return route.abort();
      await new Promise((r) => setTimeout(r, 4500));
      return route.continue();
    });
    const t0 = Date.now();
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 8000 });
    const took = Date.now() - t0;
    const s = await finalState(page);
    check(`${mode} hero image: sequence gives way to the page`, !s.introOn && s.titleOpacity === 1 && s.creditOpacity === 1 && s.clones === 0, `${took}ms ${JSON.stringify(s)}`);
    check(`${mode} hero image: page usable within ~2.5s`, took < 2900, `${took}ms`);
    await ctx.close();
  }

  // ------------------------------------------------------------ no JavaScript
  {
    const ctx = await browser.newContext({ viewport: vp, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'load' });
    const s = await finalState(page);
    check('no JavaScript: hero, headline and credit visible; overlay never shown', !s.introOn && !s.overlayShown && s.clipOpen && s.titleOpacity === 1 && s.creditOpacity === 1, JSON.stringify(s));
    await ctx.close();
  }

  // ------------------------------------------------------------ direct links to project pages
  {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'load' });
    const r = await page.evaluate(() => ({ on: document.documentElement.classList.contains('intro-on'), overlay: !!document.querySelector('[data-intro]'), h1: document.querySelector('h1')?.textContent.trim() }));
    check('direct project link: opens directly, no sequence', !r.on && !r.overlay && !!r.h1, JSON.stringify(r));
    // A homepage visit after landing on a project page is the session's first homepage view.
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForTimeout(150);
    check('homepage after a direct project link: plays once (first homepage view)', await page.evaluate(() => document.documentElement.classList.contains('intro-on')));
    await ctx.close();
  }

  // ------------------------------------------------------------ mobile: playback, tap to skip, repeat visit
  for (const [w, h] of [[375, 667], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 6000 });
    const s = await finalState(page);
    check(`mobile ${w}: settles into the finished hero`, isFinal(s), JSON.stringify(s));
    const fit = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(`mobile ${w}: no horizontal overflow`, fit);
    // The whole headline and the "View our work" link sit inside the first screen.
    const fold = await page.evaluate(() => {
      const t = document.querySelector('.hero__title')?.getBoundingClientRect();
      const l = document.querySelector('.hero__cta')?.getBoundingClientRect();
      return { titleTop: Math.round(t?.top ?? -1), linkBottom: Math.round(l?.bottom ?? 1e4), vh: innerHeight };
    });
    check(`mobile ${w}: headline and View our work inside the first screen`, fold.titleTop > 0 && fold.linkBottom <= fold.vh, JSON.stringify(fold));
    await page.goto(base + '/', { waitUntil: 'commit' });
    await page.waitForTimeout(150);
    check(`mobile ${w}: repeat visit in the session opens on the hero`, await page.evaluate(() => !document.documentElement.classList.contains('intro-on')));
    await ctx.close();

    const ctx2 = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const p2 = await ctx2.newPage();
    await p2.goto(base + '/', { waitUntil: 'commit' });
    await p2.locator('[data-intro-skip]').tap({ timeout: 3000 });
    const t = Date.now();
    await p2.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), null, { timeout: 2000 });
    const s2 = await finalState(p2);
    check(`mobile ${w}: tapping Skip intro shows the finished hero`, isFinal(s2) && Date.now() - t < 600, `${Date.now() - t}ms ${JSON.stringify(s2)}`);
    await ctx2.close();
  }

  await browser.close();
  const out = path.join(process.cwd(), 'qa-output');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'intro.json'), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
