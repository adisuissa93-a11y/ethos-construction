// Image reveals and loading under real scrolling. Usage: node scripts/qa/reveals.cjs <baseUrl>
//
// Checks that photographs are fetched before they are needed, that a frame only opens onto a
// loaded photograph, that nothing stays covered after the reader scrolls (or jumps) past it, and
// that the homepage's Selected Work slider on a desktop opens every frame it shows onto a loaded
// photograph, with the counter in step, through rapid dragging, button presses and a return from a
// project page. Results: qa-output/reveals.json.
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
      // a slide beyond the visible width of its slider has not been seen yet: it opens when it is
      // brought into view (checked with the slider below)
      const rail = el.closest('.is-rail')?.getBoundingClientRect();
      const aside = !!rail && (r.right <= rail.left + 1 || r.left >= rail.right - 1);
      return {
        where: aside ? 'aside' : r.bottom <= 0 ? 'above' : r.top >= innerHeight ? 'below' : 'visible',
        open: el.classList.contains('is-in') && (clip === 'none' || /^inset\(0(px)?\)$/.test(clip)),
        loaded: !!img && img.complete && img.naturalWidth > 0,
        name: (img?.alt || '').slice(0, 30),
      };
    }),
  );

// The Selected Work slider as the reader sees it: which project rests at the left, what the counter
// says, and whether every frame on screen is open onto a loaded photograph.
const slider = (page) =>
  page.evaluate(() => {
    const r = document.querySelector('.sw');
    const kids = [...r.children];
    const x = r.scrollLeft;
    const max = r.scrollWidth - r.clientWidth;
    const pos = kids.map((c) => Math.min(c.offsetLeft - kids[0].offsetLeft, max));
    let rest = 0;
    pos.forEach((p, k) => { if (Math.abs(p - x) < Math.abs(pos[rest] - x)) rest = k; });
    if (x >= max - 2) rest = kids.length - 1;
    const onScreen = kids.filter((li) => { const b = li.getBoundingClientRect(); return b.right > 0 && b.left < innerWidth && b.bottom > 0 && b.top < innerHeight; });
    const frames = onScreen.map((li) => {
      const a = li.querySelector('[data-aperture]');
      const img = li.querySelector('img');
      const clip = getComputedStyle(a).clipPath;
      return { open: a.classList.contains('is-in') && (clip === 'none' || /^inset\(0(px)?\)$/.test(clip)), loaded: img.complete && img.naturalWidth > 0 };
    });
    return {
      x: Math.round(x),
      settled: Math.abs(pos[rest] - x) < 2,
      rest: Math.min(rest, 5) + 1,
      count: Number(document.querySelector('.sw + .rail-bar [data-rail-current]').textContent),
      frames: frames.length,
      allOpen: frames.every((f) => f.open && f.loaded),
    };
  });
const inStep = (s) => s.settled && s.rest === s.count && s.frames >= 2 && s.allOpen;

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
  for (const route of ['/', '/portfolio/harford-manor/', '/work/', '/about-us/', '/construction/', '/joinery/']) {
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
    check(`loading ${route}: nothing left covered after scrolling to the end`, ap.every((a) => a.where === 'below' || a.where === 'aside' || a.open), `${ap.filter((a) => a.open).length}/${ap.length} open`);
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

  // ------------------------------------------------ inner pages: no blank sections, however the reader moves
  // Everything on screen (text reveals and photograph frames) counts. A reveal is allowed its short
  // transition; what must never happen is content on screen that has not been released at all.
  const onScreenHidden = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-reveal], [data-aperture]')]
        .filter((e) => {
          if (!e.getClientRects().length) return false;
          const r = e.getBoundingClientRect();
          const rail = e.closest('.is-rail')?.getBoundingClientRect();
          if (rail && (r.right <= rail.left + 1 || r.left >= rail.right - 1)) return false;
          return r.top < innerHeight - 1 && r.bottom > 1 && r.width > 0;
        })
        .filter((e) => !e.classList.contains('is-in'))
        .map((e) => (e.textContent.trim() || e.querySelector('img')?.alt || e.className).slice(0, 40)),
    );
  const inner = ['/about-us/', '/construction/', '/joinery/', '/work/', '/contact/', '/portfolio/harford-manor/', '/portfolio/lant-street/'];
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await context({ viewport: vp, hasTouch: vp.width < 600, isMobile: vp.width < 600 });
    const page = await ctx.newPage();
    for (const route of inner) {
      await page.goto(base + route, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      // Reading pace: content already released as it comes on screen.
      const total = await page.evaluate(() => document.body.scrollHeight);
      let late = [];
      for (let y = 0; y < total; y += 300) {
        await page.mouse.wheel(0, 300);
        await page.waitForTimeout(120);
        late = late.concat(await onScreenHidden(page));
      }
      check(`reveals@${vp.width} ${route}: at reading pace nothing on screen is still waiting to appear`, late.length === 0, late.slice(0, 4).join(' | '));
      // Rapid flicks to the end, then rapidly back up.
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(200);
      for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 1600); await page.waitForTimeout(30); }
      await page.waitForTimeout(250);
      const down = await onScreenHidden(page);
      let up = [];
      for (let i = 0; i < 14; i++) {
        await page.mouse.wheel(0, -1100);
        await page.waitForTimeout(160);
        up = up.concat(await onScreenHidden(page));
      }
      check(`reveals@${vp.width} ${route}: rapid scrolling down and back up never leaves content hidden`, down.length === 0 && up.length === 0, [...down, ...up].slice(0, 4).join(' | '));
    }
    await ctx.close();
  }
  {
    // Arriving through an anchor (from another page, or Back after one), the section is shown at once.
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    for (const target of ['/construction/#handover', '/about-us/#director', '/joinery/#installation', '/portfolio/victor-wharf/#project-team']) {
      await page.goto(base + target, { waitUntil: 'load' });
      await page.waitForTimeout(150);
      const h = await onScreenHidden(page);
      check(`anchor ${target}: the content on screen is shown at once (150ms)`, h.length === 0, h.slice(0, 4).join(' | '));
    }
    await page.goto(base + '/joinery/', { waitUntil: 'load' });
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight * 0.6, behavior: 'instant' }));
    await page.waitForTimeout(400);
    await page.goto(base + '/work/', { waitUntil: 'load' });
    await page.goBack({ waitUntil: 'load' });
    await page.waitForTimeout(250);
    const back = await onScreenHidden(page);
    check('Back to a page part-way down: the content on screen is shown at once', back.length === 0 && (await page.evaluate(() => scrollY)) > 500, back.slice(0, 4).join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ the next project's photograph
  {
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/waterloo-road/', { waitUntil: 'load' });
    await page.waitForTimeout(3500); // idle, without scrolling
    // Photographs in the full set that also appear in the story above may come from the cache;
    // the ones shown only in the full set are what must wait until the reader comes near.
    const next = await page.evaluate(() => {
      const i = document.querySelector('[data-preload="idle"] img');
      const stem = (img) => (img.getAttribute('src') || '').split('/').pop().split('.')[0];
      const story = new Set([...document.images].filter((g) => !g.closest('.p-all, [data-preload="idle"]')).map(stem));
      const only = [...document.querySelectorAll('.p-all__grid img')].filter((g) => !story.has(stem(g)));
      return { loaded: i.complete && i.naturalWidth > 0, gallery: only.filter((g) => g.complete && g.naturalWidth > 0).length, galleryTotal: only.length };
    });
    check('project page: the next project\'s photograph is fetched once the page is idle', next.loaded, JSON.stringify(next));
    check('project page: photographs shown only in the full set far below are not fetched up front', next.galleryTotal > 0 && next.gallery === 0, `${next.gallery}/${next.galleryTotal} loaded before scrolling`);
    await ctx.close();
  }

  // ------------------------------------------------ Selected Work slider (desktop): loading, dragging, Back
  {
    const ctx = await context({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const top = await page.evaluate(() => document.querySelector('.showcase__head').getBoundingClientRect().top + scrollY);
    // A screen before the slider arrives, the photographs it will show are already fetched.
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(top - 1000));
    await page.waitForTimeout(1200);
    const pre = await page.evaluate(() => [...document.querySelectorAll('.sw > li')].slice(0, 3).map((li) => { const i = li.querySelector('img'); return i.complete && i.naturalWidth > 0; }));
    check('slider: the three photographs in view are loaded before the slider reaches the screen', pre.every(Boolean), JSON.stringify(pre));
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(top - 100));
    await page.waitForTimeout(1300);
    const s0 = await slider(page);
    check('slider: arriving, every frame on screen opens onto its photograph; counter 01', inStep(s0) && s0.count === 1, JSON.stringify(s0));
    // Rapid drags back and forth with the mouse, then rest.
    let ok = true;
    const notes = [];
    for (const dx of [-420, -420, -160, 420, -700, -900, 300]) {
      await page.mouse.move(720, 520);
      await page.mouse.down();
      for (let i = 1; i <= 6; i++) { await page.mouse.move(720 + (dx * i) / 6, 520); await page.waitForTimeout(10); }
      await page.mouse.up();
      await page.waitForTimeout(140);
    }
    await page.waitForTimeout(1400);
    const s1 = await slider(page);
    if (!inStep(s1) || page.url() !== base + '/') { ok = false; notes.push(JSON.stringify(s1), page.url()); }
    check('slider: rapid drags in both directions settle on a project, counter in step, frames open and loaded, no link opened', ok, notes.join(' '));
    // Next pressed in quick succession.
    const next = page.locator('.sw + .rail-bar [data-rail-next]');
    await page.evaluate(() => document.querySelector('.sw').scrollTo({ left: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    for (let i = 0; i < 3; i++) { await next.click(); await page.waitForTimeout(120); }
    await page.waitForTimeout(1400);
    const s2 = await slider(page);
    check('slider: quick presses of Next end on a resting project, all in step', inStep(s2) && s2.count >= 2, JSON.stringify(s2));
    // Into a project and back again.
    const target = await page.evaluate(() => { const r = document.querySelector('.sw'); const li = [...r.children].find((c) => { const b = c.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }); return li.querySelector('a').getAttribute('href'); });
    await Promise.all([page.waitForURL('**' + target), page.locator(`.sw a[href="${target}"]`).click()]);
    await page.waitForTimeout(600);
    await page.goBack({ waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const back = await slider(page);
    check('slider: back from the case study, the slider is in step with every frame open', inStep(back), JSON.stringify(back));
    check('slider: back from the case study, no opening sequence', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    // Past the slider to the foot of the page and back: the projects not yet shown open (onto
    // their photographs) only as they are brought in.
    await page.evaluate(() => document.querySelector('.sw').scrollTo({ left: 0, behavior: 'instant' }));
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(700);
    const unseen = await page.evaluate(() => [...document.querySelectorAll('.sw > li')].slice(3).filter((li) => li.querySelector('[data-aperture]').classList.contains('is-in')).length);
    check('slider: scrolled past, the projects still off to the right are not opened unseen', unseen === 0, `${unseen} opened`);
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(top - 100));
    await page.waitForTimeout(500);
    for (let i = 0; i < 6; i++) { await next.click(); await page.waitForTimeout(150); }
    await page.waitForTimeout(1600);
    const s3 = await slider(page);
    check('slider: then moved to the end, every frame on screen opens onto its photograph (06)', inStep(s3) && s3.count === 6, JSON.stringify(s3));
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
