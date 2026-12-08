// Image reveals and loading under real scrolling. Usage: node scripts/qa/reveals.cjs <baseUrl>
//
// Checks that photographs are fetched before they are needed, that a frame only opens onto a
// loaded photograph, that nothing stays covered after the reader scrolls (or jumps) past it, and
// that the homepage showcase keeps photograph, title, place, value and link together through rapid
// scrolling, index clicks and a return from a project page. Results: qa-output/reveals.json.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' - ' + detail : ''}`);
};

// Every aperture on the page: is it open (class and actual clip), and is its photograph loaded?
const apertures = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-aperture]')].map((el) => {
      const r = el.getBoundingClientRect();
      const img = el.querySelector('img');
      const clip = getComputedStyle(el).clipPath;
      return {
        where: r.bottom <= 0 ? 'above' : r.top >= innerHeight ? 'below' : 'visible',
        open: el.classList.contains('is-in') && (clip === 'none' || /^inset\(0(px)?\)$/.test(clip)),
        loaded: !!img && img.complete && img.naturalWidth > 0,
        name: (img?.alt || '').slice(0, 30),
      };
    }),
  );

// The showcase as the reader sees it, all from the DOM and computed styles.
const showcase = (page) =>
  page.evaluate(() => {
    const items = [...document.querySelectorAll('[data-showcase-item]')];
    const open = items.map((it) => {
      const f = it.querySelector('[data-showcase-figure]');
      const m = /inset\(\s*0(?:px)?\s+([\d.]+)%/.exec(getComputedStyle(f).clipPath);
      return m ? Math.max(0, 100 - 2 * parseFloat(m[1])) : 100;
    });
    let seen = 0;
    open.forEach((o, k) => { if (o >= 50) seen = k; });
    const active = items.findIndex((it) => it.classList.contains('is-active'));
    const it = items[active];
    const fig = items[seen];
    const visible = (el) => !!el && getComputedStyle(el).visibility !== 'hidden' && parseFloat(getComputedStyle(el).opacity) > 0;
    return {
      seen,
      active,
      idx: [...document.querySelectorAll('[data-showcase-go]')].findIndex((b) => b.getAttribute('aria-current') === 'true'),
      title: it?.querySelector('.sc-title')?.textContent.trim(),
      meta: it?.querySelector('.sc-meta')?.textContent.replace(/\s+/g, ' ').trim(),
      link: it?.querySelector('.sc-link')?.getAttribute('href'),
      figLink: fig?.querySelector('.sc-figure__link')?.getAttribute('href'),
      figLoaded: (() => { const i = fig?.querySelector('img'); return !!i && i.complete && i.naturalWidth > 0; })(),
      textShown: visible(it?.querySelector('.sc-text')),
    };
  });
const synced = (s) => s.active === s.seen && s.idx === s.active && s.link === s.figLink && s.figLoaded && s.textShown;

(async () => {
  const browser = await chromium.launch();
  const context = async (opts) => {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ethos-intro', 'seen'); } catch (e) {} });
    return ctx;
  };
  const throttled = async (page, mbps, latency) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: (mbps * 1e6) / 8, uploadThroughput: 1e6 / 8 });
  };

  // ------------------------------------------------ fetched ahead, opened only when loaded
  for (const route of ['/', '/portfolio/harford-manor/', '/work/']) {
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await throttled(page, 5, 80); // a modest connection, so loading takes real time
    // Record, for every frame, whether its photograph was loaded at the moment it opened.
    await page.addInitScript(() => {
      window.__opened = [];
      new MutationObserver((ms) => {
        for (const m of ms) {
          const el = m.target;
          // Frames in a layout this screen does not show (the phone slider on desktop) have no box
          // and never load; they are not part of what the reader sees.
          if (m.attributeName === 'class' && el.matches?.('[data-aperture].is-in') && !el.__seen && el.getClientRects().length) {
            el.__seen = true;
            const img = el.querySelector('img');
            window.__opened.push({ loaded: !!img && img.complete && img.naturalWidth > 0, name: (img?.alt || '').slice(0, 30) });
          }
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const total = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < total; y += 260) {
      await page.mouse.wheel(0, 260);
      await page.waitForTimeout(150); // brisk reading pace (~1700 px/s)
    }
    await page.waitForTimeout(1200);
    const opened = await page.evaluate(() => window.__opened);
    const empty = opened.filter((o) => !o.loaded);
    check(`loading ${route}: every frame opened onto a loaded photograph (5 Mbit/s, brisk scroll)`, opened.length > 0 && empty.length === 0, `${opened.length - empty.length}/${opened.length}${empty.length ? ' empty: ' + empty.map((e) => e.name).join(', ') : ''}`);
    const ap = await apertures(page);
    check(`loading ${route}: nothing left covered after scrolling to the end`, ap.every((a) => a.where === 'below' || a.open), `${ap.filter((a) => a.open).length}/${ap.length} open`);
    await ctx.close();
  }

  // ------------------------------------------------ jumps and scrolling back up
  {
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'networkidle' });
    await page.keyboard.press('End');
    await page.waitForTimeout(1400); // the smooth jump, plus the last frame's 750ms opening
    const atEnd = await apertures(page);
    const above = atEnd.filter((a) => a.where === 'above');
    check('jump (End key): frames passed over are shown, not left closed', above.length > 0 && above.every((a) => a.open), `${above.filter((a) => a.open).length}/${above.length} above the screen open`);
    // Scroll back up in steps: whatever is on screen is open and loaded.
    let bad = 0;
    let looked = 0;
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, -700);
      await page.waitForTimeout(260);
      const vis = (await apertures(page)).filter((a) => a.where === 'visible');
      looked += vis.length;
      bad += vis.filter((a) => !a.open || !a.loaded).length;
    }
    check('scrolling back up: every frame on screen is open and loaded', looked > 0 && bad === 0, `${looked - bad}/${looked} observations`);
    await ctx.close();
  }
  {
    // An instant jump: the frames never intersect at all, so only the catch-up sweep can show them.
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/victor-wharf/', { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(350);
    const above = (await apertures(page)).filter((a) => a.where === 'above');
    check('instant jump to the end: frames jumped over are shown at once', above.length > 0 && above.every((a) => a.open), `${above.filter((a) => a.open).length}/${above.length} open within 350ms`);
    await ctx.close();
  }

  // ------------------------------------------------ the next project's photograph
  {
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/kingstown-street/', { waitUntil: 'load' });
    await page.waitForTimeout(3500); // idle, without scrolling
    const next = await page.evaluate(() => { const i = document.querySelector('[data-preload="idle"] img'); return { loaded: i.complete && i.naturalWidth > 0, gallery: [...document.querySelectorAll('.gallery img')].filter((g) => g.complete && g.naturalWidth > 0).length, galleryTotal: document.querySelectorAll('.gallery img').length }; });
    check('project page: the next project\'s photograph is fetched once the page is idle', next.loaded, JSON.stringify(next));
    check('project page: gallery photographs far below are not all fetched up front', next.galleryTotal === 0 || next.gallery < next.galleryTotal, `${next.gallery}/${next.galleryTotal} loaded before scrolling`);
    await ctx.close();
  }

  // ------------------------------------------------ showcase: rapid scrolling, index, Back
  {
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const geo = await page.evaluate(() => { const s = document.querySelector('[data-showcase]'); const r = s.getBoundingClientRect(); return { top: r.top + scrollY, range: s.offsetHeight - innerHeight }; });
    // Before the stage arrives, all three photographs are already fetched (the group preload).
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(geo.top - 900));
    await page.waitForTimeout(900);
    const pre = await page.evaluate(() => [...document.querySelectorAll('[data-showcase] img')].filter((i) => i.getClientRects().length).map((i) => i.complete && i.naturalWidth > 0));
    check('showcase: all three photographs loaded before the stage reaches the screen', pre.length === 3 && pre.every(Boolean), JSON.stringify(pre));
    // Rapid wheel scrolling down and back up through the stage, sampling as it goes.
    let ok = true;
    const notes = [];
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(geo.top));
    for (const dy of [400, 400, 400, 400, 400, -400, -400, 400, 400, -400, -400, -400, -400]) {
      await page.mouse.wheel(0, dy);
      await page.waitForTimeout(120);
      const s = await showcase(page);
      if (!synced(s)) { ok = false; notes.push(JSON.stringify(s)); }
    }
    check('showcase: photograph, title, place, value and link stay together through rapid scrolling (down and up)', ok, notes.slice(0, 2).join(' '));
    // Index clicks in quick succession, then rest.
    const go = page.locator('[data-showcase-go]');
    await go.nth(2).click();
    await page.waitForTimeout(150);
    await go.nth(0).click();
    await page.waitForTimeout(150);
    await go.nth(1).click();
    await page.waitForTimeout(1500);
    const afterClicks = await showcase(page);
    check('showcase: quick index clicks (03, 01, 02) end on Kingstown Street, all in step', synced(afterClicks) && afterClicks.active === 1 && /Kingstown/.test(afterClicks.title) && /\/kingstown-street\/$/.test(afterClicks.link), JSON.stringify(afterClicks));
    // Into the project and back again.
    await Promise.all([page.waitForURL('**/portfolio/kingstown-street/'), page.locator('[data-showcase-item].is-active .sc-link').click()]);
    await page.waitForTimeout(600);
    await page.goBack({ waitUntil: 'load' });
    await page.waitForTimeout(900);
    const back = await showcase(page);
    check('showcase: back from the case study, the same project is shown, in step', synced(back) && back.active === 1 && /Kingstown/.test(back.title), JSON.stringify(back));
    check('showcase: back from the case study, no opening sequence', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    await ctx.close();
  }

  // ------------------------------------------------ reduced motion: nothing hidden at all
  {
    const ctx = await context({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'networkidle' });
    const clips = await page.evaluate(() => [...document.querySelectorAll('[data-aperture]')].map((el) => getComputedStyle(el).clipPath));
    check('reduced motion: no frame is ever clipped', clips.every((c) => c === 'none'), `${clips.filter((c) => c === 'none').length}/${clips.length}`);
    await ctx.close();
  }

  await browser.close();
  const out = path.resolve(__dirname, '../../qa-output');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'reveals.json'), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
