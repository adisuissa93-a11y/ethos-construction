// Behaviour checks in a real browser. Usage: node scripts/qa/interactions.cjs <baseUrl>
// Each check prints PASS/FAIL with detail; results also go to qa-output/interactions.json.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' - ' + detail : ''}`);
};
const active = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return a ? `${a.tagName.toLowerCase()}${a.id ? '#' + a.id : ''}${a.className && typeof a.className === 'string' ? '.' + a.className.split(' ')[0] : ''} "${(a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 30)}"` : null;
});

(async () => {
  const browser = await chromium.launch();
  // The opening sequence has its own checks (scripts/qa/intro.cjs); here every context starts
  // as a repeat visit so the homepage opens directly.
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (opts) => {
    const ctx = await newContext(opts);
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ethos-intro', 'seen'); } catch (e) {} });
    return ctx;
  };

  // ---------------------------------------------------------------- mobile menu (390)
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(base + '/about-us/', { waitUntil: 'networkidle' });
    const toggle = page.locator('[data-menu-toggle]');
    check('menu: toggle visible on mobile, desktop nav hidden', (await toggle.isVisible()) && !(await page.locator('.nav-desktop').isVisible()));
    await toggle.click();
    await page.waitForTimeout(400);
    check('menu: opens with aria-expanded=true', (await toggle.getAttribute('aria-expanded')) === 'true');
    check('menu: panel visible', await page.locator('#menu-panel').isVisible());
    check('menu: focus moves to first link', (await active(page)).includes('About'), await active(page));
    check('menu: current page marked', (await page.locator('#menu-panel a[aria-current="page"]').textContent()).replace(/\s+/g, ' ').trim().endsWith('About'));
    check('menu: page scroll locked', (await page.evaluate(() => getComputedStyle(document.documentElement).overflow)) === 'hidden');
    // Tab through: focus must stay within the toggle + panel
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      seen.add(await page.evaluate(() => !!document.activeElement.closest('#menu-panel, [data-menu-toggle]')));
    }
    check('menu: Tab focus stays inside the menu', !seen.has(false));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900); // the panel's closing blind
    check('menu: Escape closes', (await toggle.getAttribute('aria-expanded')) === 'false' && !(await page.locator('#menu-panel').isVisible()));
    check('menu: focus returns to toggle', (await active(page)).includes('Menu'), await active(page));
    check('menu: scroll unlocked', (await page.evaluate(() => getComputedStyle(document.documentElement).overflow)) !== 'hidden');
    // Link navigates and closes
    await toggle.click();
    await page.waitForTimeout(350);
    await Promise.all([page.waitForURL('**/work/'), page.locator('#menu-panel a[href="/work/"]').click()]);
    check('menu: link navigates (Work)', page.url().endsWith('/work/'));
    await ctx.close();
  }

  // ---------------------------------------------------------------- sticky header (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const h0 = await page.locator('[data-header]').evaluate((e) => e.getBoundingClientRect().height);
    const mainTop0 = await page.locator('main').evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
    await page.mouse.wheel(0, 1600);
    await page.waitForTimeout(500);
    const st = await page.locator('[data-header]').evaluate((e) => ({ h: e.getBoundingClientRect().height, top: e.getBoundingClientRect().top, cls: e.className }));
    const mainTop1 = await page.locator('main').evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
    check('header: stays at top when scrolled', st.top === 0, `top=${st.top}`);
    check('header: solid band once past the opening photograph', st.cls.includes('is-solid'));
    check('header: height constant (no layout shift)', h0 === st.h && mainTop0 === mainTop1, `${h0} -> ${st.h}`);
    // layout shift measured by the browser
    const cls = await page.evaluate(() => new Promise((res) => {
      let v = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v += e.value; }).observe({ type: 'layout-shift', buffered: true });
      setTimeout(() => res(v), 300);
    }));
    check('home: cumulative layout shift < 0.1 (load + scroll)', cls < 0.1, `CLS=${cls.toFixed(4)}`);
    // skip link
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(350); // slide-in transition
    const skip = await page.evaluate(() => ({ text: document.activeElement.textContent.trim(), top: document.activeElement.getBoundingClientRect().top }));
    check('skip link: first Tab stop and visible on focus', skip.text === 'Skip to content' && skip.top >= 0, JSON.stringify(skip));
    await page.keyboard.press('Enter');
    check('skip link: moves focus to main', (await page.evaluate(() => document.activeElement.id)) === 'main');
    await ctx.close();
  }

  // ---------------------------------------------------------------- testimonials (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const cur = () => page.locator('[data-current]').textContent();
    const first = await cur();
    await page.waitForTimeout(7000);
    check('testimonials: no auto-rotation (7s)', (await cur()) === first);
    await page.locator('[data-next]').click();
    await page.waitForTimeout(400);
    check('testimonials: next button advances', (await cur()) === '02', await cur());
    const visible = await page.locator('.t-slide.is-active').count();
    const inertCount = await page.locator('.t-slide[inert]').count();
    check('testimonials: one active slide, others inert', visible === 1 && inertCount === 5, `active=${visible} inert=${inertCount}`);
    await page.locator('[data-prev]').click();
    await page.locator('[data-prev]').click();
    await page.waitForTimeout(400);
    check('testimonials: previous wraps to last', (await cur()) === '06', await cur());
    await page.locator('[data-next]').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(300);
    check('testimonials: arrow keys move between slides', (await cur()) === '01', await cur());
    const all = await page.locator('.t-slide').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
    check('testimonials: all six present in the DOM with attribution', all.length === 6 && all.every((t) => t.length > 60));
    await ctx.close();
  }

  // ---------------------------------------------------------------- image viewer (1440 + 390)
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 600 });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'networkidle' });
    const total = await page.locator('dialog[data-viewer] [data-viewer-data]').evaluate((e) => JSON.parse(e.textContent).length);
    const opener = page.locator('.p-all__head [data-viewer-open]');
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    await page.waitForTimeout(500);
    const dlg = page.locator('dialog[data-viewer]');
    check(`viewer@${vp.width}: opens as modal`, await dlg.evaluate((d) => d.open && d.matches(':modal')));
    check(`viewer@${vp.width}: count shows 1 / ${total}`, (await page.locator('[data-viewer-count]').textContent()) === `1 / ${total}`);
    check(`viewer@${vp.width}: focus on Close`, (await active(page)).includes('Close'), await active(page));
    const loaded = await page.waitForFunction(() => { const i = document.querySelector('[data-viewer-img]'); return i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 }).then(() => true, () => false);
    check(`viewer@${vp.width}: image loads with alt text`, loaded && (await page.locator('[data-viewer-img]').getAttribute('alt')).length > 5);
    await page.keyboard.press('ArrowRight');
    check(`viewer@${vp.width}: ArrowRight -> 2 / ${total}`, (await page.locator('[data-viewer-count]').textContent()) === `2 / ${total}`);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    check(`viewer@${vp.width}: ArrowLeft wraps to last`, (await page.locator('[data-viewer-count]').textContent()) === `${total} / ${total}`);
    let inside = true;
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      inside = inside && (await page.evaluate(() => !!document.activeElement.closest('dialog[open]')));
    }
    check(`viewer@${vp.width}: Tab stays inside viewer`, inside);
    const box = await page.locator('[data-viewer-next]').boundingBox();
    check(`viewer@${vp.width}: next control at least 44px`, box && box.width >= 44 && box.height >= 44, box && `${Math.round(box.width)}x${Math.round(box.height)}`);
    if (vp.width < 600) {
      // Swipe left on the stage (touch pointer events)
      const before = await page.locator('[data-viewer-count]').textContent();
      await page.locator('[data-viewer-stage]').evaluate((stage) => {
        const r = stage.getBoundingClientRect();
        const y = r.top + r.height / 2;
        const ev = (type, x) => stage.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
        ev('pointerdown', r.left + r.width * 0.8);
        ev('pointerup', r.left + r.width * 0.2);
      });
      const after = await page.locator('[data-viewer-count]').textContent();
      check('viewer@390: swipe left advances', before !== after, `${before} -> ${after}`);
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    check(`viewer@${vp.width}: Escape closes`, !(await dlg.evaluate((d) => d.open)));
    check(`viewer@${vp.width}: focus restored to opener`, (await active(page)).toLowerCase().includes('view full screen'), await active(page));
    check(`viewer@${vp.width}: page scroll restored`, (await page.evaluate(() => document.documentElement.style.overflow)) === '');
    // open from a photograph in the full set
    const g = page.locator('.p-all__item').nth(2);
    const idx = await g.getAttribute('data-viewer-index');
    await g.scrollIntoViewIfNeeded();
    await g.click();
    await page.waitForTimeout(300);
    check(`viewer@${vp.width}: gallery image opens at its own position`, (await page.locator('[data-viewer-count]').textContent()) === `${Number(idx) + 1} / ${total}`);
    await page.locator('[data-viewer-close]').click();
    await page.waitForTimeout(200);
    check(`viewer@${vp.width}: Close button closes`, !(await dlg.evaluate((d) => d.open)));
    check(`viewer@${vp.width}: focus returns to the photograph that opened it`, await g.evaluate((a) => a === document.activeElement), await active(page));
    // open from a photograph inside the story: the viewer starts on that photograph
    const inStory = page.locator('.p-ch [data-viewer-open]').first();
    const si = Number(await inStory.getAttribute('data-viewer-index'));
    await inStory.scrollIntoViewIfNeeded();
    await inStory.click();
    await page.waitForTimeout(300);
    check(`viewer@${vp.width}: a photograph in the story opens at its own position`, (await page.locator('[data-viewer-count]').textContent()) === `${si + 1} / ${total}`);
    const closeBox = await page.locator('[data-viewer-close]').boundingBox();
    check(`viewer@${vp.width}: Close is visible and at least 44px`, closeBox && closeBox.width >= 44 && closeBox.height >= 44 && closeBox.y >= 0 && closeBox.y + closeBox.height <= vp.height);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    // "View all images" in the opening goes to the full set of photographs, below the header
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(200);
    await page.locator('.p-open__all').click();
    await page.waitForTimeout(1300);
    const ph = await page.evaluate(() => ({
      hash: location.hash,
      top: Math.round(document.getElementById('photographs').getBoundingClientRect().top),
      header: Math.round(document.querySelector('[data-header]').getBoundingClientRect().bottom),
      shown: [...document.querySelectorAll('#photographs [data-reveal]')].filter((e) => e.getBoundingClientRect().top < innerHeight).every((e) => e.classList.contains('is-in')),
      items: document.querySelectorAll('.p-all__item').length,
    }));
    check(`viewer@${vp.width}: "View all images" lands on the full set below the header, shown at once, every photograph listed`, ph.hash === '#photographs' && ph.top >= ph.header - 1 && ph.top < ph.header + 80 && ph.shown && ph.items === total, JSON.stringify(ph));
    await ctx.close();
  }


  // ---------------------------------------------------------------- Selected Work slider on desktop (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const sw = page.locator('.sw');
    const bar = page.locator('.sw + .rail-bar');
    const st = await sw.evaluate((r) => ({
      rail: r.classList.contains('is-rail'),
      role: r.parentElement.getAttribute('role'),
      desc: r.parentElement.getAttribute('aria-roledescription'),
      label: r.parentElement.getAttribute('aria-label'),
      bar: !!r.parentElement.querySelector(':scope > .rail-bar:not([hidden])'),
      slides: r.children.length,
      links: [...r.children].map((li) => [...li.querySelectorAll('a')].filter((a) => a.tabIndex >= 0).length),
      names: [...r.querySelectorAll('.sw__name')].map((n) => n.textContent.trim()),
      edge: Math.round(r.children[0].getBoundingClientRect().left),
      margin: Math.round(document.querySelector('.showcase__head').getBoundingClientRect().left),
      inView: [...r.children].filter((li) => { const b = li.getBoundingClientRect(); return b.left < innerWidth && b.right > 0; }).length,
      runsOff: r.children[2].getBoundingClientRect().right > innerWidth,
      oldStage: !!document.querySelector('[data-showcase], .trio, [data-showcase-item]'),
    }));
    check('slider@1440: Selected Work is one slider on desktop too (a labelled carousel region with its controls)', st.rail && st.role === 'region' && st.desc === 'carousel' && st.label === 'Selected projects' && st.bar, JSON.stringify(st));
    check('slider@1440: all six projects and the closing "View more" card, one link each', st.slides === 7 && st.names.length === 6 && st.links.every((n) => n === 1), JSON.stringify(st.names));
    check('slider@1440: no separate three-project stage or plates remain', !st.oldStage);
    check('slider@1440: the row starts on the page margin and runs off the right edge (about two and a half in view)', st.edge === st.margin && st.runsOff && st.inView === 3, `edge=${st.edge} margin=${st.margin} inView=${st.inView}`);
    const eagerSet = () => sw.evaluate((r) => [...r.children].map((li, k) => (li.querySelector('img')?.loading === 'eager' ? k : -1)).filter((k) => k >= 0).join(','));
    const e0 = await eagerSet();
    const top = await page.evaluate(() => document.querySelector('.showcase__head').getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y), top - 100);
    await page.waitForTimeout(900);
    const fit = await page.evaluate(() => {
      const h = document.querySelector('.showcase__head').getBoundingClientRect();
      const b = document.querySelector('.sw + .rail-bar').getBoundingClientRect();
      return { span: Math.round(b.bottom - h.top), room: innerHeight - document.querySelector('.site-header').getBoundingClientRect().height };
    });
    check('slider@1440: heading, photographs and controls fit one screen under the header', fit.span <= fit.room, JSON.stringify(fit));
    const e1 = await eagerSet();
    check('slider@1440: the photographs in view are fetched as it comes near (not all seven)', e1 === '0,1,2', `before=${e0} near=${e1}`);
    const caps = () => sw.evaluate((r) => [...r.children].slice(0, 4).map((li) => Number(getComputedStyle(li.querySelector('.sw__cap')).opacity).toFixed(2)));
    const c0 = await caps();
    check('slider@1440: captions of projects fully in view are crisp; the one cut by the edge is set back', c0[0] === '1.00' && c0[1] === '1.00' && Number(c0[2]) < 0.6, c0.join(' '));
    const edges = await sw.evaluate((r) => [...r.children].filter((li) => { const b = li.getBoundingClientRect(); return b.left < innerWidth && b.right > 0; }).every((li) => {
      const m = li.querySelector('.media').getBoundingClientRect();
      const i = li.querySelector('img').getBoundingClientRect();
      return i.left <= m.left + 0.5 && i.right >= m.right - 0.5 && i.top <= m.top + 0.5 && i.bottom >= m.bottom - 0.5;
    }));
    check('slider@1440: drifting photographs always cover their frames', edges);
    check('slider@1440: counter starts at 01 / 06; Previous disabled', (await bar.locator('.rail-count').textContent()).replace(/\s/g, '') === '01/06' && (await bar.locator('[data-rail-prev]').isDisabled()));
    const state = () => page.evaluate(() => {
      const r = document.querySelector('.sw');
      const k = [...r.children].map((c) => c.offsetLeft - r.children[0].offsetLeft);
      return { x: Math.round(r.scrollLeft), at: k.map(Math.round), count: document.querySelector('.sw + .rail-bar .rail-count').textContent.replace(/\s/g, ''), path: location.pathname, dragging: r.classList.contains('is-dragging'), cursor: getComputedStyle(r).cursor };
    });
    check('slider@1440: a mouse pointer shows it can be dragged', (await state()).cursor === 'grab');
    // a slow drag of 300px, held still, then released over a project link
    await page.mouse.move(700, 500);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) { await page.mouse.move(700 - i * 15, 500); await page.waitForTimeout(16); }
    const mid = await state();
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const d1 = await state();
    check('slider@1440: dragging with the mouse moves the row (snapping waits while it is held)', mid.x === 300 && mid.dragging && mid.cursor === 'grabbing', JSON.stringify(mid));
    check('slider@1440: let go, it settles on the nearest project (02 / 06) and does not open the link under the pointer', d1.path === '/' && d1.x === d1.at[1] && d1.count === '02/06' && !d1.dragging, JSON.stringify(d1));
    // a short quick flick carries on to the next project
    await page.mouse.move(800, 500);
    await page.mouse.down();
    for (let i = 1; i <= 4; i++) { await page.mouse.move(800 - i * 20, 500); await page.waitForTimeout(8); }
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const d2 = await state();
    check('slider@1440: a quick flick moves on one project (03 / 06)', d2.path === '/' && d2.x === d2.at[2] && d2.count === '03/06', JSON.stringify(d2));
    await bar.locator('[data-rail-next]').click();
    await page.waitForTimeout(1000);
    const d3 = await state();
    check('slider@1440: Next glides to the following project (04 / 06)', d3.x === d3.at[3] && d3.count === '04/06', JSON.stringify(d3));
    await sw.evaluate((r) => r.scrollTo({ left: r.scrollWidth, behavior: 'auto' }));
    await page.waitForTimeout(600);
    const end = await sw.evaluate((r) => ({ right: Math.round(r.lastElementChild.getBoundingClientRect().right), margin: Math.round(document.querySelector('.showcase__head').getBoundingClientRect().right), loaded: [...r.children].filter((li) => { const b = li.getBoundingClientRect(); return b.right > 0 && b.left < innerWidth; }).every((li) => li.querySelector('img').loading === 'eager') }));
    check('slider@1440: at the end the "View more" card closes the row on the right margin, 06 / 06, Next disabled', Math.abs(end.right - end.margin) <= 1 && (await bar.locator('.rail-count').textContent()).replace(/\s/g, '') === '06/06' && (await bar.locator('[data-rail-next]').isDisabled()), JSON.stringify(end));
    check('slider@1440: every photograph on screen at the end is fetched', end.loaded);
    // keyboard: Tab from the heading link walks the projects in order, each scrolled into view
    await sw.evaluate((r) => r.scrollTo({ left: 0, behavior: 'auto' }));
    await page.waitForTimeout(300);
    await page.locator('.showcase__head .arrow-link').focus();
    const order = [];
    let allInView = true;
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(450);
      const f = await page.evaluate(() => { const a = document.activeElement; const b = a.getBoundingClientRect(); return { href: a.getAttribute('href'), inView: b.left >= -1 && b.right <= innerWidth + 1 }; });
      order.push(f.href);
      if (!f.inView) allInView = false;
    }
    check('slider@1440: Tab walks the six projects and the closing card in order, each brought fully into view', order.slice(0, 6).every((h) => /^\/portfolio\//.test(h)) && order[6] === '/work/' && allInView, order.join(' '));
    // a plain click still opens the project
    await sw.evaluate((r) => r.scrollTo({ left: 0, behavior: 'auto' }));
    await page.waitForTimeout(400);
    const box = await sw.locator('.sw__slide').nth(1).boundingBox();
    await Promise.all([page.waitForURL('**/portfolio/kingstown-street/'), page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)]);
    check('slider@1440: a click (no drag) opens the project', page.url().endsWith('/portfolio/kingstown-street/'));
    await ctx.close();
  }

  // ---------------------------------------------------------------- sliders on phones (390)
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const sw = page.locator('.sw');
    const bar = page.locator('.sw + .rail-bar');
    const st = await sw.evaluate((r) => ({
      rail: r.classList.contains('is-rail'),
      list: r.getAttribute('role'),
      role: r.parentElement.getAttribute('role'),
      desc: r.parentElement.getAttribute('aria-roledescription'),
      label: r.parentElement.getAttribute('aria-label'),
      bar: !!r.parentElement.querySelector(':scope > .rail-bar:not([hidden])'),
      scrolls: r.scrollWidth > r.clientWidth,
      edge: Math.round(r.children[0].getBoundingClientRect().left),
      slides: r.children.length,
      links: [...r.children].map((li) => [...li.querySelectorAll('a')].filter((a) => a.tabIndex >= 0).length),
    }));
    check('slider@390: Selected Work is a slider (a labelled carousel region holding the list and its controls)', st.rail && st.list === 'list' && st.role === 'region' && st.desc === 'carousel' && st.label === 'Selected projects' && st.bar && st.scrolls, JSON.stringify(st));
    check('slider@390: the first project sits on the page margin (the next one shows at the edge)', st.edge === 20, `left=${st.edge}`);
    check('slider@390: six projects and a closing "View more" card, one link each', st.slides === 7 && st.links.every((n) => n === 1), JSON.stringify(st.links));
    const eagerSet = () => sw.evaluate((r) => [...r.children].map((li, k) => (li.querySelector('img')?.loading === 'eager' ? k : -1)).filter((k) => k >= 0).join(','));
    await sw.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const e0 = await eagerSet();
    check('slider@390: as it comes near, the first two photographs are fetched (not all six)', e0 === '0,1', e0);
    check('slider@390: counter starts at 01 / 06', (await bar.locator('.rail-count').textContent()).replace(/\s/g, '') === '01/06');
    check('slider@390: Previous disabled at the start', await bar.locator('[data-rail-prev]').isDisabled());
    const nb = await bar.locator('[data-rail-next]').boundingBox();
    check('slider@390: buttons at least 44px', nb && nb.width >= 44 && nb.height >= 44, nb && `${Math.round(nb.width)}x${Math.round(nb.height)}`);
    await bar.locator('[data-rail-next]').click();
    await page.waitForTimeout(900);
    const two = await page.evaluate(() => ({ count: document.querySelector('.sw + .rail-bar .rail-count').textContent.replace(/\s/g, ''), x: document.querySelector('.sw').scrollLeft, at: document.querySelectorAll('.sw > *')[1].offsetLeft - document.querySelectorAll('.sw > *')[0].offsetLeft }));
    check('slider@390: Next glides to the second project (02 / 06)', two.count === '02/06' && Math.abs(two.x - two.at) < 3, JSON.stringify(two));
    check('slider@390: position announced politely', /2 of 6/.test(await bar.locator('[data-rail-status]').textContent()));
    const e1 = await eagerSet();
    check('slider@390: once the reader moves on, the next two are fetched ahead', e1 === '0,1,2,3', e1);
    // a swipe is the browser's own scrolling: jump to the end as a long swipe would
    await sw.evaluate((r) => r.scrollTo({ left: r.scrollWidth, behavior: 'auto' }));
    await page.waitForTimeout(500);
    check('slider@390: at the end the counter reads 06 / 06 and Next is disabled', (await bar.locator('.rail-count').textContent()).replace(/\s/g, '') === '06/06' && (await bar.locator('[data-rail-next]').isDisabled()));
    const seenAtEnd = await sw.evaluate((r) => [...r.children].filter((li) => { const b = li.getBoundingClientRect(); return b.right > 0 && b.left < innerWidth; }).every((li) => !li.querySelector('img') || li.querySelector('img').loading === 'eager'));
    check('slider@390: after a long swipe to the end, every photograph on screen is fetched', seenAtEnd);

    // Construction and Joinery: a split screen
    const craft = page.locator('[data-craft]');
    await craft.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const c1 = await craft.evaluate((c) => {
      const ps = [...c.querySelectorAll('[data-craft-panel]')];
      const ws = ps.map((p) => Math.round(p.getBoundingClientRect().width));
      const picks = [...c.querySelectorAll('[data-craft-pick]')];
      return { split: c.classList.contains('is-split'), ws, top: ps.map((p) => Math.round(p.getBoundingClientRect().top)), picks: picks.map((b) => [b.hidden, b.getAttribute('aria-expanded'), b.getAttribute('aria-controls')]), texts: [1, 2].map((n) => getComputedStyle(document.getElementById('craft-text-' + n)).display !== 'none') };
    });
    check('craft@390: both panels side by side in one screen', c1.split && c1.top[0] === c1.top[1] && c1.ws[0] > c1.ws[1] * 3, JSON.stringify(c1));
    check('craft@390: the narrow panel has a labelled control; only the open panel\'s text shows', c1.picks[0][0] && !c1.picks[1][0] && c1.picks[1][1] === 'false' && c1.picks[1][2] === 'craft-text-2' && c1.texts[0] && !c1.texts[1], JSON.stringify(c1));
    const pb = await page.locator('[data-craft-panel="2"] [data-craft-pick]').boundingBox();
    check('craft@390: the control is the whole narrow strip (well over 44px)', pb && pb.width >= 44 && pb.height >= 300, pb && `${Math.round(pb.width)}x${Math.round(pb.height)}`);
    await page.locator('[data-craft-panel="2"] [data-craft-pick]').tap();
    await page.waitForTimeout(900);
    const c2 = await craft.evaluate((c) => ({ active: c.dataset.active, ws: [...c.querySelectorAll('[data-craft-panel]')].map((p) => Math.round(p.getBoundingClientRect().width)), text2: getComputedStyle(document.getElementById('craft-text-2')).display !== 'none' }));
    check('craft@390: tapping Joinery opens it, with its text', c2.active === '2' && c2.ws[1] > c2.ws[0] * 3 && c2.text2, JSON.stringify(c2));
    await page.locator('[data-craft-panels]').evaluate((box) => {
      const r = box.getBoundingClientRect();
      const y = r.top + r.height / 2;
      const ev = (type, x) => box.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
      ev('pointerdown', r.left + r.width * 0.2);
      ev('pointerup', r.left + r.width * 0.8);
    });
    await page.waitForTimeout(300);
    check('craft@390: a swipe to the right goes back to Construction', (await craft.getAttribute('data-active')) === '1');
    await page.locator('[data-craft-panel="2"] [data-craft-pick]').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check('craft@390: keyboard: Enter on the control opens the panel and moves focus to its link', (await craft.getAttribute('data-active')) === '2' && /Joinery/i.test(await active(page)), await active(page));

    // Project photographs (a compact grid of equal frames) and the Construction page's selected work
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'networkidle' });
    const far = await page.locator('.p-all__grid').evaluate((g) => [...g.querySelectorAll('img')].filter((i) => i.loading === 'eager').length);
    check('photographs@390: the full set far down the page fetches nothing up front', far === 0, `${far} eager`);
    const pg = await page.locator('.p-all__grid').evaluate((g) => {
      const items = [...g.querySelectorAll('.p-all__item')].map((i) => i.getBoundingClientRect());
      const hs = items.map((r) => r.height);
      return { n: items.length, cols: new Set(items.map((r) => Math.round(r.left))).size, spread: Math.round((Math.max(...hs) - Math.min(...hs)) * 10) / 10, min: Math.round(Math.min(...items.map((r) => r.width))) };
    });
    check('photographs@390: three columns of equal frames, each a usable touch target', pg.n > 10 && pg.cols === 3 && pg.spread <= 1 && pg.min >= 44, JSON.stringify(pg));
    await page.goto(base + '/construction/', { waitUntil: 'networkidle' });
    const rel = await page.locator('.cx-work__grid').evaluate((r) => ({ rail: r.classList.contains('is-rail'), n: r.children.length, tops: [...r.children].map((c) => Math.round(c.getBoundingClientRect().top)) }));
    check('slider@390: Construction "Selected work" is a slider', rel.rail && rel.n === 3 && new Set(rel.tops).size === 1, JSON.stringify(rel));
    await ctx.close();
  }

  // ---------------------------------------------------------------- sliders off on desktop (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'networkidle' });
    const d = await page.evaluate(() => ({ rails: document.querySelectorAll('.is-rail').length, bars: [...document.querySelectorAll('.rail-bar')].filter((b) => !b.hidden).length, regions: document.querySelectorAll('[aria-roledescription="carousel"]').length }));
    check('slider@1440: a project page has no slider and no carousel roles on a desktop', d.rails === 0 && d.bars === 0 && d.regions === 0, JSON.stringify(d));
    await ctx.close();
  }

  // ---------------------------------------------------------------- Talk to us (390 + 1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const posts = [];
    page.on('request', (r) => r.method() !== 'GET' && posts.push(`${r.method()} ${r.url()}`));
    const navs = [];
    page.on('framenavigated', (f) => f === page.mainFrame() && navs.push(f.url()));
    for (const r of ['/', '/about-us/', '/work/', '/construction/', '/joinery/', '/portfolio/victor-wharf/', '/privacy-policy/', '/contact/']) {
      await page.goto(base + r, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);
      const f = await page.locator('[data-ttu-float]').evaluate((a) => ({ shown: getComputedStyle(a).display !== 'none' && getComputedStyle(a).visibility !== 'hidden', href: a.getAttribute('href'), text: a.textContent.trim(), w: a.getBoundingClientRect().width, h: a.getBoundingClientRect().height }));
      if (r === '/contact/') {
        // The contact page opens on its own form: the button steps aside until it scrolls away.
        check('talk@390 /contact/: steps aside while the page\'s own form is on screen', !f.shown && f.href === '/contact/', JSON.stringify(f));
      } else {
        check(`talk@390 ${r}: "Talk to us" visible on arrival (a link to the contact page without JavaScript)`, f.shown && f.href === '/contact/' && f.text === 'Talk to us' && f.h >= 44, JSON.stringify(f));
      }
    }
    await page.goto(base + '/about-us/', { waitUntil: 'networkidle' });
    await page.locator('[data-ttu-float]').tap();
    await page.waitForTimeout(700);
    const dlg = page.locator('dialog[data-ttu]');
    check('talk@390: opens a modal panel (the button says so: aria-haspopup="dialog")', (await dlg.evaluate((d) => d.open && d.matches(':modal'))) && (await page.locator('[data-ttu-float]').getAttribute('aria-haspopup')) === 'dialog');
    check('talk@390: focus on Close', (await active(page)).includes('Close'), await active(page));
    const routes = await dlg.locator('.ttu__route').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    check('talk@390: telephone, email and call back routes', routes.length === 3 && routes[0].startsWith('tel:') && routes[1].startsWith('mailto:') && routes[2] === '#callback', routes.join(' '));
    const sheet = await dlg.locator('.ttu__sheet').boundingBox();
    check('talk@390: a sheet that rises from the bottom edge', sheet && Math.abs(sheet.y + sheet.height - 844) < 2 && sheet.width === 390, sheet && JSON.stringify(sheet));
    check('talk@390: page scroll locked', (await page.evaluate(() => document.documentElement.style.overflow)) === 'hidden');
    let inside = true;
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      inside = inside && (await page.evaluate(() => !!document.activeElement.closest('dialog[open]')));
    }
    check('talk@390: Tab goes round the panel (stays inside)', inside);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    check('talk@390: Escape closes and focus returns to the button', !(await dlg.evaluate((d) => d.open)) && (await active(page)).includes('ttu-float'), await active(page));
    // "Request a Call Back" takes the reader to the form on the same page (nothing is submitted)
    await page.locator('[data-ttu-float]').tap();
    await page.waitForTimeout(700);
    await dlg.locator('[data-ttu-form]').tap();
    await page.waitForTimeout(1600);
    const cb = await page.evaluate(() => ({ open: document.querySelector('dialog[data-ttu]').open, focus: document.activeElement?.id, top: Math.round(document.getElementById('callback').getBoundingClientRect().top) }));
    check('talk@390: Call back closes the panel and puts the cursor in the form\'s first field', !cb.open && /^callback-/.test(cb.focus || '') && cb.top < 844, JSON.stringify(cb));
    await page.waitForTimeout(500);
    check('talk@390: the floating button steps aside while the form is on screen', await page.locator('[data-ttu-float]').evaluate((a) => a.classList.contains('is-away') && getComputedStyle(a).visibility === 'hidden'));
    // and while a slider's buttons pass beneath it
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => { const b = document.querySelector('.sw + .rail-bar'); scrollBy(0, b.getBoundingClientRect().bottom - innerHeight + 20); });
    await page.waitForTimeout(700);
    const over = await page.evaluate(() => { const f = document.querySelector('[data-ttu-float]'); const n = document.querySelector('.sw + .rail-bar [data-rail-next]').getBoundingClientRect(); const hit = document.elementFromPoint(n.left + n.width / 2, n.top + n.height / 2); return { away: f.classList.contains('is-away'), hit: !!hit?.closest('[data-rail-next]') }; });
    check('talk@390: steps aside while a slider\'s buttons pass beneath it (they stay tappable)', over.away && over.hit, JSON.stringify(over));
    // folds while scrolling down, unfolds on the way back up
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 150); await page.waitForTimeout(50); }
    await page.waitForTimeout(600);
    const down = await page.locator('[data-ttu-float]').evaluate((a) => [a.classList.contains('is-compact'), Math.round(a.getBoundingClientRect().width)]);
    for (let i = 0; i < 2; i++) { await page.mouse.wheel(0, -150); await page.waitForTimeout(50); }
    await page.waitForTimeout(600);
    const up = await page.locator('[data-ttu-float]').evaluate((a) => [a.classList.contains('is-compact'), Math.round(a.getBoundingClientRect().width)]);
    check('talk@390: folds to a 48px mark while scrolling down, unfolds when scrolling up', down[0] && down[1] === 48 && !up[0] && up[1] > 100, `${down} / ${up}`);
    check('talk: no form submitted and no tel:/mailto: followed', posts.length === 0 && navs.every((u) => u.startsWith(base)), posts.join(' '));
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const h = await page.evaluate(() => ({ float: getComputedStyle(document.querySelector('[data-ttu-float]')).display, cta: document.querySelector('.nav-cta')?.textContent.trim(), contact: !!document.querySelector('.nav-desktop a[href="/contact/"]:not(.nav-cta)') }));
    check('talk@1440: the header carries "Talk to us" (the floating button is not shown); Contact stays in the navigation', h.float === 'none' && h.cta === 'Talk to us' && h.contact, JSON.stringify(h));
    await page.locator('.nav-cta').click();
    await page.waitForTimeout(800);
    const sheet = await page.locator('dialog[data-ttu] .ttu__sheet').boundingBox();
    check('talk@1440: a side panel from the right', sheet && Math.round(sheet.x + sheet.width) === 1440 && sheet.height === 900 && sheet.width <= 460, sheet && JSON.stringify(sheet));
    await page.mouse.click(200, 450);
    await page.waitForTimeout(800);
    check('talk@1440: a click outside the panel closes it; focus returns to the header button', !(await page.locator('dialog[data-ttu]').evaluate((d) => d.open)) && (await active(page)).includes('nav-cta'), await active(page));
    await page.goto(base + '/contact/', { waitUntil: 'networkidle' });
    const c = await page.evaluate(() => ({ form: document.querySelector('[data-ttu-form]').getAttribute('href'), more: !!document.querySelector('.ttu__more') }));
    check('talk: on the contact page, Call back leads to its own form and there is no "Contact page" link', c.form === '#enquiry' && !c.more, JSON.stringify(c));
    await ctx.close();
  }

  // ---------------------------------------------------------------- craft panels (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const panels = page.locator('.craft__panel');
    await panels.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const widths = () => panels.evaluateAll((ps) => ps.map((p) => p.getBoundingClientRect().width));
    const textBox = () => page.locator('.craft__copy').first().evaluate((e) => Math.round(e.getBoundingClientRect().height));
    const w0 = await widths();
    const t0 = await textBox();
    const b = await panels.nth(1).boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(1200);
    const w1 = await widths();
    const ratio = w1[1] / (w1[0] + w1[1]);
    check('craft: balanced at rest', Math.abs(w0[0] - w0[1]) < 2, w0.map(Math.round).join('/'));
    check('craft: hover expands the panel to about 60/40', ratio > 0.57 && ratio < 0.63, `${Math.round(ratio * 100)}%`);
    check('craft: the text below does not reflow during expansion', t0 === (await textBox()), `${t0}px`);
    await page.mouse.move(2, 2);
    await page.locator('.craft__link').first().focus();
    await page.waitForTimeout(1200);
    const w2 = await widths();
    check('craft: keyboard focus expands the focused panel', w2[0] / (w2[0] + w2[1]) > 0.57);
    await ctx.close();
  }

  // ---------------------------------------------------------------- work: Gallery and Index views (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const shown = (sel) => page.locator(sel).evaluate((e) => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none');
    const pressed = () => page.locator('[data-work-views] [data-view]').evaluateAll((bs) => bs.map((b) => `${b.textContent.trim()}:${b.getAttribute('aria-pressed')}`).join(' '));
    check('work: Gallery is the default view; the index is not rendered a second time below it', (await shown('#gallery')) && !(await shown('#index')) && (await pressed()) === 'Gallery:true Index:false', await pressed());
    const cards = await page.locator('.wk-card__link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    check('work: the gallery lists all 12 projects', cards.length === 12 && new Set(cards).size === 12);
    const rowsInfo = await page.locator('.wk-row').evaluateAll((rs) => rs.map((r) => { const imgs = [...r.querySelectorAll('.media')].map((m) => m.getBoundingClientRect()); return { feature: r.classList.contains('wk-row--feature'), n: imgs.length, h: [...new Set(imgs.map((b) => Math.round(b.height)))] }; }));
    check('work: gallery rows are pairs of equal frames with occasional featured projects', rowsInfo.filter((r) => r.feature).length >= 1 && rowsInfo.every((r) => r.h.length === 1 && (r.feature ? r.n === 1 : r.n <= 2)), JSON.stringify(rowsInfo));
    const labels = await page.locator('.wk-card__meta').evaluateAll((ms) => ms.every((m) => { const r = m.getBoundingClientRect(); return r.height > 20 && getComputedStyle(m).opacity === '1' && m.textContent.trim().length > 5; }));
    check('work: every project keeps a visible label (name, location, value) without hovering', labels);
    await page.locator('[data-view="index"]').click();
    await page.waitForTimeout(300);
    check('work: Index button shows the index in place of the gallery and updates its state', (await shown('#index')) && !(await shown('#gallery')) && (await pressed()) === 'Gallery:false Index:true' && page.url().endsWith('/work/#index'), `${await pressed()} ${page.url()}`);
    const rows = page.locator('.wk-line');
    check('work: index lists all 12 projects', (await rows.count()) === 12);
    const hrefs = await rows.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    check('work: the two views list the same 12 projects in the same order', JSON.stringify(hrefs) === JSON.stringify(cards));
    const lineText = await rows.first().evaluate((a) => [...a.querySelectorAll('span')].map((s) => s.textContent.trim()).filter(Boolean));
    check('work: each index line gives name, location and value', lineText.length === 3 && /£/.test(lineText[2]), JSON.stringify(lineText));
    // No project numbers in either view (the fifth pass removed the 01–12 sequence: it states a count).
    const numbered = await page.evaluate(() => [...document.querySelectorAll('.wk-card__link, .wk-line')].filter((a) => [...a.querySelectorAll('*')].some((e) => e.children.length === 0 && /^\d{1,2}$/.test(e.textContent.trim()))).length);
    check('work: no project numbers in the gallery or the index', numbered === 0, `${numbered} numbered`);
    await page.reload({ waitUntil: 'networkidle' });
    check('work: reloading /work/#index reopens the index', (await shown('#index')) && !(await shown('#gallery')) && (await pressed()) === 'Gallery:false Index:true');
    await rows.nth(4).hover();
    await page.waitForTimeout(900);
    const pv = await page.evaluate(() => ({
      active: [...document.querySelectorAll('[data-preview]')].findIndex((p) => p.classList.contains('is-active')),
      name: document.querySelector('[data-preview-name]').textContent.trim(),
    }));
    check('work: preview frame follows the line under the pointer', pv.active === 4 && pv.name === 'Waterloo Road', JSON.stringify(pv));
    await page.mouse.move(1430, 5); // pointer away, so scrolling to the focused line cannot hover another
    await rows.nth(7).focus();
    await page.waitForTimeout(200);
    const pf = await page.evaluate(() => document.querySelector('[data-preview-name]').textContent.trim());
    check('work: preview frame follows keyboard focus', pf === 'Old Police Station', pf);
    check('work: preview frame hidden from assistive technology', (await page.locator('.wk-index__frame').getAttribute('aria-hidden')) === 'true');
    // Into a project from the index and Back: still the index, at the same line.
    const line = rows.nth(9);
    await line.scrollIntoViewIfNeeded();
    const ly = await page.evaluate(() => Math.round(scrollY));
    const lh = await line.getAttribute('href');
    await Promise.all([page.waitForURL('**' + lh), line.click()]);
    await page.waitForLoadState('load');
    await page.goBack({ waitUntil: 'load' });
    await page.waitForTimeout(600);
    const by = await page.evaluate(() => Math.round(scrollY));
    check('work: Back from a project returns to the index at the same place', (await shown('#index')) && Math.abs(by - ly) < 40, `${ly} -> ${by}`);
    await page.locator('[data-view="gallery"]').click();
    await page.waitForTimeout(300);
    check('work: Gallery button returns to the gallery and clears #index', (await shown('#gallery')) && !(await shown('#index')) && !page.url().includes('#index'), page.url());
    await ctx.close();
  }
  {
    // Phones: a single-column gallery and a readable compact index.
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const cols = await page.locator('.wk-card').evaluateAll((cs) => new Set(cs.map((c) => Math.round(c.getBoundingClientRect().left))).size);
    check('work@390: the gallery is a single column', cols === 1, `${cols} columns`);
    await page.locator('[data-view="index"]').click();
    await page.waitForTimeout(300);
    const ix = await page.locator('.wk-line').evaluateAll((ls) => ls.map((l) => { const r = l.getBoundingClientRect(); const n = l.querySelector('.wk-line__name'); return { h: Math.round(r.height), w: Math.round(r.right), fs: parseFloat(getComputedStyle(n).fontSize) }; }));
    check('work@390: index lines fit the screen, are tall enough to tap and readable', ix.length === 12 && ix.every((l) => l.h >= 44 && l.w <= 390 && l.fs >= 16), JSON.stringify(ix.slice(0, 2)));
    check('work@390: the preview frame is not shown on a phone', !(await page.locator('.wk-index__frame').isVisible()));
    await ctx.close();
  }

  // ---------------------------------------------------------------- project pages, transitions, Back
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const vt = await page.locator('.wk-card__link').evaluateAll((as) => as.every((a) => a.querySelector('[data-vt-project]')?.getAttribute('data-vt-project') === a.getAttribute('href')));
    check('transition: every gallery photograph names its own project as the transition target', vt);
    // Scroll down, open a project, come back: same place.
    const card = page.locator('.wk-card__link').nth(6);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const y0 = await page.evaluate(() => Math.round(window.scrollY));
    const href = await card.getAttribute('href');
    await Promise.all([page.waitForURL('**' + href), card.click()]);
    await page.waitForLoadState('load');
    const pr = await page.evaluate(() => ({
      h1: document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim(),
      self: !!document.querySelector('.p-open [data-vt-self]'),
      header: document.querySelector('[data-header]').classList.contains('is-solid'),
      top: Math.round(window.scrollY),
    }));
    check('project page: opens at the top with its title', pr.top === 0 && pr.h1.length > 3, JSON.stringify(pr));
    check('project page: opening photograph is the transition destination', pr.self);
    check('project page: header transparent over the opening photograph', !pr.header);
    await page.goBack({ waitUntil: 'load' });
    await page.waitForTimeout(600);
    const y1 = await page.evaluate(() => Math.round(window.scrollY));
    check('Back: returns to the same place in the Work page', Math.abs(y1 - y0) < 40, `${y0} -> ${y1}`);
    check('Back: no opening sequence on return', !(await page.evaluate(() => document.documentElement.classList.contains('intro-on'))));
    // Next project passage follows the listing order and wraps.
    await page.goto(base + '/portfolio/station-house/', { waitUntil: 'networkidle' });
    const next = await page.locator('.p-next__link').getAttribute('href');
    check('project page: next project after the last one wraps to the first', next === '/portfolio/victor-wharf/', next);
    await page.goto(base + '/portfolio/victor-wharf/', { waitUntil: 'networkidle' });
    const n2 = await page.locator('.p-next__link').getAttribute('href');
    const prev = await page.locator('.arrow-link--back').getAttribute('href');
    check('project page: next and previous follow the Work order', n2 === '/portfolio/harford-manor/' && prev === '/portfolio/station-house/', `${n2} ${prev}`);
    await ctx.close();
  }

  // ---------------------------------------------------------------- keyboard traversal (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const seen = [];
    let hiddenFocus = 0;
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return null;
        const r = a.getBoundingClientRect();
        const st = getComputedStyle(a);
        return { t: (a.textContent || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40), visible: r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && !a.closest('[inert]') };
      });
      if (!f) continue;
      if (!f.visible) hiddenFocus++;
      seen.push(f.t);
    }
    check('keyboard: 60 Tab stops on the homepage, none on hidden or inert content', hiddenFocus === 0, `${hiddenFocus} hidden of ${seen.length}`);
    const dupes = seen.filter((t, i) => /View project/i.test(t) && seen.indexOf(t) !== i);
    check('keyboard: no project link repeated in sequence', dupes.length === 0, dupes.join(' | '));
    await ctx.close();
  }

  // ---------------------------------------------------------------- forms (demo mode)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const posts = [];
    page.on('request', (r) => r.method() !== 'GET' && posts.push(`${r.method()} ${r.url()}`));
    await page.goto(base + '/contact/', { waitUntil: 'networkidle' });
    const form = page.locator('form[data-enquiry-form]').first();
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(200);
    const invalid = await form.locator('[aria-invalid="true"]').count();
    check('form: empty submit flags required fields', invalid === 3, `invalid=${invalid}`);
    check('form: focus moves to first invalid field', (await active(page)).startsWith('input#enquiry-your-name'), await active(page));
    const err = (await form.locator('#enquiry-your-name-error').textContent()).trim();
    check('form: error message is specific', /name is required/i.test(err), err);
    await form.locator('input[name="your-name"]').fill('Test Person');
    await form.locator('input[name="your-email"]').fill('not-an-email');
    await form.locator('input[name="your-phone"]').fill('12');
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(200);
    check('form: invalid email and phone are caught', (await form.locator('[aria-invalid="true"]').count()) === 2);
    await form.locator('input[name="your-email"]').fill('test@example.com');
    await form.locator('input[name="your-phone"]').fill('020 0000 0000');
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(900);
    const status = (await form.locator('.form-status').textContent()).trim();
    check('form: demo mode says nothing was sent', /not been sent/i.test(status) && !/thank you/i.test(status), status.slice(0, 90));
    check('form: no network submission in demo mode', posts.length === 0, posts.join(', '));
    await ctx.close();
  }

  // ---------------------------------------------------------------- contact: the options come first
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 600, isMobile: vp.width < 600 });
    const page = await ctx.newPage();
    await page.goto(base + '/contact/', { waitUntil: 'networkidle' });
    const c = await page.evaluate(() => {
      const box = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { top: Math.round(r.top + scrollY), left: Math.round(r.left), bottom: Math.round(r.bottom + scrollY) }; };
      const intro = document.querySelector('.ct .ip-lead');
      return {
        h1: box('h1'), form: box('.ct__form'), direct: box('.ct__direct'), location: box('.ct__location'), recruit: box('#recruit-title'),
        tel: !!document.querySelector('.ct__direct a[href^="tel:"]'), mail: !!document.querySelector('.ct__direct a[href^="mailto:"]'),
        introSize: parseFloat(getComputedStyle(intro).fontSize),
      };
    });
    if (vp.width > 1000) {
      check('contact@1440: title, telephone, email and the form all in the first screen', c.form.top < vp.height * 0.4 && c.direct.top < vp.height && c.tel && c.mail, JSON.stringify(c));
      check('contact@1440: two columns (details left, form right)', c.form.left > c.direct.left + 400 && c.location.left === c.direct.left);
    } else {
      check('contact@390: title, then telephone and email, then the form, then location', c.h1.top < c.direct.top && c.direct.top < c.form.top && c.form.top < c.location.top && c.direct.top < vp.height * 1.1, JSON.stringify(c));
    }
    check(`contact@${vp.width}: the introduction is set at a reading size, not display size`, c.introSize <= 26, `${c.introSize}px`);
    check(`contact@${vp.width}: recruitment follows as a separate section`, c.recruit.top > Math.max(c.form.bottom, c.location.bottom));
    await ctx.close();
  }

  // ---------------------------------------------------------------- chapter index (construction) and anchors
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/construction/', { waitUntil: 'networkidle' });
    const names = await page.locator('.ci__link').evaluateAll((as) => as.map((a) => [...a.children].map((c) => c.textContent.trim()).join(' ')));
    check('chapter index: lists the four stages in order', names.join(' | ') === '01 Project Management | 02 Quality | 03 Health & Safety | 04 Handover', names.join(' | '));
    await page.locator('.ci a[href="#health-safety"]').click();
    await page.waitForTimeout(150);
    const early = await page.evaluate(() => [...document.querySelectorAll('#health-safety [data-reveal]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).every((e) => e.classList.contains('is-in')));
    await page.waitForTimeout(1100);
    const r = await page.evaluate(() => ({
      headerBottom: document.querySelector('[data-header]').getBoundingClientRect().bottom,
      ciTop: document.querySelector('.ci').getBoundingClientRect().top,
      ciRight: document.querySelector('.ci').getBoundingClientRect().right,
      contentLeft: document.querySelector('#health-safety').getBoundingClientRect().left,
      sectionTop: document.getElementById('health-safety').getBoundingClientRect().top,
      current: document.querySelector('.ci [aria-current]')?.textContent.replace(/\s+/g, ' ').trim(),
    }));
    check('chapter index: stays beside the content below the header, without covering it', r.ciTop >= r.headerBottom && r.ciRight <= r.contentLeft, JSON.stringify(r));
    check('chapter index: anchored section clears the header', r.sectionTop >= r.headerBottom - 1 && r.sectionTop < r.headerBottom + 80, `section ${Math.round(r.sectionTop)} vs header ${Math.round(r.headerBottom)}`);
    check('chapter index: marks the current section', (r.current || '').includes('Health'), r.current);
    check('chapter index: the section jumped to is shown at once, not after its reveal', early);
    // Direct anchor URLs land on the right section, below the header, with the section shown
    for (const [route, id] of [['/joinery/', 'craftsmanship'], ['/about-us/', 'values'], ['/construction/', 'handover'], ['/portfolio/harford-manor/', 'photographs']]) {
      await page.goto(base + route + '#' + id, { waitUntil: 'load' });
      await page.waitForTimeout(400);
      const a = await page.evaluate((id) => {
        const s = document.getElementById(id);
        const header = document.querySelector('[data-header]').getBoundingClientRect().bottom;
        const hidden = [...s.querySelectorAll('[data-reveal], [data-aperture]')].filter((e) => { const b = e.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0 && !e.classList.contains('is-in'); }).length;
        return { top: Math.round(s.getBoundingClientRect().top), header: Math.round(header), hidden };
      }, id);
      check(`direct anchor ${route}#${id}: lands below the header with its content shown within 400ms`, a.top >= a.header - 1 && a.top < a.header + 80 && a.hidden === 0, JSON.stringify(a));
    }
    await ctx.close();
  }
  {
    // Phones: the index sits above the stages as a compact grid, and its links clear the header.
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/construction/', { waitUntil: 'networkidle' });
    const links = await page.locator('.ci__link').evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return { h: Math.round(r.height), right: Math.round(r.right) }; }));
    check('chapter index@390: four links in a grid, each at least 44px high and inside the screen', links.length === 4 && links.every((l) => l.h >= 44 && l.right <= 390), JSON.stringify(links));
    await page.locator('.ci a[href="#quality"]').click();
    await page.waitForTimeout(1200);
    const q = await page.evaluate(() => ({ top: Math.round(document.getElementById('quality').getBoundingClientRect().top), header: Math.round(document.querySelector('[data-header]').getBoundingClientRect().bottom) }));
    check('chapter index@390: a stage jumped to clears the header', q.top >= q.header - 1 && q.top < q.header + 80, JSON.stringify(q));
    await ctx.close();
  }

  // ---------------------------------------------------------------- reduced motion
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.mouse.wheel(0, 2500);
    await page.waitForTimeout(150);
    const s = await page.evaluate(() => {
      const els = [...document.querySelectorAll('[data-reveal]')];
      const hidden = els.filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.99).length;
      const py = document.querySelector('[data-parallax]')?.style.getPropertyValue('--py') || '';
      const smooth = getComputedStyle(document.documentElement).scrollBehavior;
      return { hidden, total: els.length, py, smooth };
    });
    check('reduced motion: all content visible immediately', s.hidden === 0, `${s.hidden}/${s.total} hidden`);
    check('reduced motion: no parallax offset', !s.py || s.py === '0px', `--py=${s.py}`);
    check('reduced motion: no smooth scrolling', s.smooth !== 'smooth', s.smooth);
    await ctx.close();
  }

  // ---------------------------------------------------------------- parallax only with fine pointer
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    // The Construction page's handover photograph (the one wide image on that page).
    await page.goto(base + '/construction/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.querySelector('[data-parallax]').closest('.media').scrollIntoView({ block: 'end' }));
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(700);
    const py = await page.evaluate(() => document.querySelector('[data-parallax]')?.style.getPropertyValue('--py'));
    check('parallax: applied on desktop (fine pointer) and small', !!py && Math.abs(parseFloat(py)) < 40, `--py=${py}`);
    await ctx.close();
    const touch = await browser.newContext({ viewport: { width: 1024, height: 1366 }, hasTouch: true, isMobile: true });
    const tp = await touch.newPage();
    await tp.goto(base + '/construction/', { waitUntil: 'networkidle' });
    await tp.evaluate(() => document.querySelector('[data-parallax]').closest('.media').scrollIntoView({ block: 'end' }));
    await tp.waitForTimeout(300);
    const tpy = await tp.evaluate(() => document.querySelector('[data-parallax]')?.style.getPropertyValue('--py'));
    check('parallax: off on touch devices', !tpy, `--py=${tpy}`);
    await touch.close();
  }

  // ---------------------------------------------------------------- no JavaScript
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    for (const r of ['/', '/portfolio/victor-wharf/', '/construction/']) {
      await page.goto(base + r, { waitUntil: 'load' });
      const s = await page.evaluate(() => ({
        hidden: [...document.querySelectorAll('[data-reveal]')].filter((e) => parseFloat(getComputedStyle(e).opacity) < 0.99).length,
        lazy: [...document.images].length,
        h1: document.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim(),
      }));
      check(`no-JS ${r}: content visible`, s.hidden === 0 && !!s.h1, `hidden=${s.hidden}`);
    }
    await page.goto(base + '/', { waitUntil: 'load' });
    const fb = page.locator('.menu-fallback');
    check('no-JS: mobile menu falls back to footer navigation link', (await fb.isVisible()) && (await fb.getAttribute('href')) === '#footer-nav' && !(await page.locator('[data-menu-toggle]').isVisible()));
    await page.goto(base + '/', { waitUntil: 'load' });
    const t = await page.locator('.t-slide').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== 'hidden').length);
    check('no-JS: every testimonial readable', t === 6, `${t} visible`);
    const ni = await page.evaluate(() => { const i = document.querySelector('.intro-s__photo-i'); const r = i.getBoundingClientRect(); const o = i.parentElement.getBoundingClientRect(); return { transform: getComputedStyle(i).transform, inFrame: Math.abs(r.top - o.top) < 1 && r.height > 100 }; });
    check('no-JS: the introduction\'s photograph stands in its frame below the statement', ni.transform === 'none' && ni.inFrame, JSON.stringify(ni));
    const nj = await page.evaluate(() => ({ sw: document.querySelector('.sw').scrollWidth > document.querySelector('.sw').clientWidth, craft: [...document.querySelectorAll('.craft__panel')].map((p) => Math.round(p.getBoundingClientRect().width)), float: document.querySelector('[data-ttu-float]').getAttribute('href') }));
    check('no-JS: Selected Work still swipes; craft panels stacked full width; "Talk to us" links to the contact page', nj.sw && nj.craft.every((w) => w >= 340) && nj.float === '/contact/', JSON.stringify(nj));
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'load' });
    const href = await page.locator('.p-all__item').first().getAttribute('href');
    const res = await page.request.get(base + href);
    check('no-JS: photograph links open the large image', res.ok() && /image\//.test(res.headers()['content-type'] || ''), href);
    await page.goto(base + '/work/', { waitUntil: 'load' });
    const wk = await page.evaluate(() => ({ gallery: !!document.getElementById('gallery').getClientRects().length, index: !!document.getElementById('index').getClientRects().length, buttons: !!document.querySelector('[data-work-views]').getClientRects().length }));
    check('no-JS: Work shows both the gallery and the index, without view buttons that cannot work', wk.gallery && wk.index && !wk.buttons, JSON.stringify(wk));
    await ctx.close();
  }

  // ---------------------------------------------------------------- introduction (eighth pass: one photograph), no project count
  // Reads the settled statement: its lines (words grouped by their top), the photograph set into it
  // and where that sits against the lettering (capital height and descender line of Playfair Display).
  const readIntro = (page) => page.evaluate(() => {
    const h = document.querySelector('.intro-s__statement');
    const fs = parseFloat(getComputedStyle(h).fontSize);
    const words = [];
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode;
      let i = 0;
      for (const part of t.data.split(/(\s+)/)) {
        if (part && !/^\s+$/.test(part)) {
          const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + part.length);
          const b = r.getBoundingClientRect();
          words.push({ word: part, top: b.top, left: b.left, right: b.right });
        }
        i += part.length;
      }
    }
    const lines = [];
    for (const w of words) { const l = lines.find((x) => Math.abs(x.top - w.top) < fs * 0.3); if (l) l.words.push(w); else lines.push({ top: w.top, words: [w] }); }
    const chips = [...h.querySelectorAll('.intro-s__chip')];
    const chip = chips[0];
    const shown = chip && getComputedStyle(chip).display !== 'none';
    let fit = null;
    if (shown) {
      const probe = document.createElement('span'); // a zero-height inline-block's bottom is the baseline
      probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      chip.before(probe);
      const baseline = probe.getBoundingClientRect().bottom;
      probe.remove();
      const c = chip.getBoundingClientRect();
      // the line the photograph sits in: the one whose top is nearest the photograph's top
      const line = lines.reduce((best, l, i) => (Math.abs(l.top - c.top) < Math.abs(lines[best].top - c.top) ? i : best), 0);
      const before = lines[line].words.filter((w) => w.right <= c.left + 1).pop();
      const after = lines[line].words.find((w) => w.left >= c.right - 1);
      fit = { line, w: c.width, h: c.height, top: +(c.top - (baseline - 0.719 * fs)).toFixed(2), bottom: +(c.bottom - (baseline + 0.203 * fs)).toFixed(2), gapL: before ? +(c.left - before.right).toFixed(1) : null, gapR: after ? +(after.left - c.right).toFixed(1) : null, between: [before?.word, after?.word] };
    }
    const photo = document.querySelector('.intro-s__photo');
    const ph = getComputedStyle(photo).display !== 'none' ? photo.getBoundingClientRect() : null;
    const name = (img) => img && (img.currentSrc || img.src).split('/').pop().split('.')[0];
    return {
      fs,
      text: h.textContent.replace(/\s+/g, ' ').trim(),
      lines: lines.map((l) => l.words.map((w) => w.word).join(' ')),
      chips: chips.length,
      chipShown: shown,
      fit,
      photo: ph && { w: Math.round(ph.width), h: Math.round(ph.height), gap: Math.round(ph.top - h.getBoundingClientRect().bottom), loaded: photo.querySelector('img').complete && photo.querySelector('img').naturalWidth > 0 },
      decorative: [chip, photo].every((el) => el.getAttribute('aria-hidden') === 'true' && el.querySelector('img').getAttribute('alt') === ''),
      samePhoto: name(chip.querySelector('img')) === name(photo.querySelector('img')),
      chipLoaded: !shown || (chip.querySelector('img').complete && chip.querySelector('img').naturalWidth > 0),
      unwrapped: !h.querySelector('.w'),
      facts: [...document.querySelectorAll('.intro-s__facts li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
      more: document.querySelector('.intro-s__more').textContent.trim(),
      height: Math.round(document.querySelector('.intro-s').getBoundingClientRect().height),
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  for (const [w, h] of [[1440, 900], [1920, 1080], [1024, 768], [768, 1024]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.locator('.intro-s').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2600); // the statement's lines rise, then their wrappers come off
    const st = await readIntro(page);
    const two = w >= 960;
    const want = two ? ['Good design and', 'quality construction enriches lives.'] : ['Good design and', 'quality construction', 'enriches lives.'];
    check(`intro@${w}: the statement reads whole, in Ethos's words, on ${want.length} lines`, st.text === 'Good design and quality construction enriches lives.' && st.lines.join(' / ') === want.join(' / '), st.lines.join(' / '));
    check(`intro@${w}: one photograph, set into the first line between "design" and "and", decorative and loaded`, st.chips === 1 && st.chipShown && st.fit.line === 0 && st.fit.between.join() === 'design,and' && st.decorative && st.chipLoaded && st.unwrapped, JSON.stringify(st.fit));
    check(`intro@${w}: the photograph spans capital height to descender line (±1px)`, Math.abs(st.fit.top) <= 1 && Math.abs(st.fit.bottom) <= 1, `top ${st.fit.top}, bottom ${st.fit.bottom}`);
    check(`intro@${w}: equal space either side of the photograph, a frame not a strip`, Math.abs(st.fit.gapL - st.fit.gapR) <= 1 && st.fit.gapL >= 0.25 * st.fs && st.fit.w / st.fit.h < 1.8 && st.fit.h >= 40, `${st.fit.gapL}/${st.fit.gapR}px, ${Math.round(st.fit.w)}x${Math.round(st.fit.h)}`);
    if (w === 1440) check('intro@1440: the statement about 12% smaller than before (99px)', st.fs >= 84 && st.fs <= 89, `${st.fs.toFixed(1)}px`);
    check(`intro@${w}: no horizontal overflow; no photograph below the statement`, st.overflow <= 0 && !st.photo, `${st.overflow}`);
    await ctx.close();
  }
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.locator('.intro-s').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2600);
    const st = await readIntro(page);
    check(`intro@${w}: one statement in Ethos's words, whole on three lines`, st.text === 'Good design and quality construction enriches lives.' && st.lines.join(' / ') === 'Good design and / quality construction / enriches lives.', st.lines.join(' / '));
    check(`intro@${w}: the photograph leaves the line and follows the complete statement`, st.chips === 1 && !st.chipShown && !!st.photo && st.photo.gap >= 8 && st.photo.gap <= 40 && st.samePhoto && st.decorative, JSON.stringify(st.photo));
    check(`intro@${w}: that photograph is a usable size (as wide as "Good design", 3:2) and loaded`, st.photo.w >= 0.5 * (w - 40) && Math.abs(st.photo.w / st.photo.h - 1.5) < 0.02 && st.photo.loaded, `${st.photo.w}x${st.photo.h}`);
    check(`intro@${w}: three short facts and "More about us"`, st.facts.join(' | ') === 'London-based specialist main contractor | Prime residential and residential-led mixed-use projects | Three generations of construction expertise' && st.more === 'More about us', st.facts.join(' | '));
    check(`intro@${w}: no horizontal overflow`, st.overflow <= 0, `${st.overflow}`);
    if (w === 390) check('intro@390: the whole introduction fits in one screen', st.height <= 844, `${st.height}px`);
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    // Screen readers hear the sentence once, uninterrupted: the photographs are not in the tree.
    const tree = await page.locator('#intro-title').ariaSnapshot();
    check('intro: the heading is announced as the plain sentence', /heading "Good design and quality construction enriches lives\." \[level=2\]/.test(tree) && !/img/.test(tree), tree.replace(/\n/g, ' '));
    // The slider's closing card
    await page.locator('.sw').scrollIntoViewIfNeeded();
    await page.evaluate(() => { const r = document.querySelector('.sw'); r.scrollTo({ left: r.scrollWidth, behavior: 'instant' }); });
    await page.waitForTimeout(1200);
    const last = await page.evaluate(() => {
      const a = document.querySelector('.sw__slide--all a');
      const img = a.querySelector('img');
      const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();
      return { href: a.getAttribute('href'), name: words(a.querySelector('.sw__all-text')), label: words(a.querySelector('.sw__go')), labelHidden: a.querySelector('.sw__go').getAttribute('aria-hidden') === 'true', loaded: img.complete && img.naturalWidth > 0 };
    });
    check('slider@390: the closing card reads "View more" (no count), links to Work and its photograph loads', last.href === '/work/' && last.name === 'View more projects' && last.label === 'All projects' && last.labelHidden && last.loaded, JSON.stringify(last));
    check('home: "Selected work" links to "All projects"', (await page.locator('.showcase__head .arrow-link').textContent()).trim() === 'All projects');
    await ctx.close();
  }
  {
    // No page states how many projects there are: no "12 projects", no "04 / 12" counters.
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const slugs = await page.locator('.wk-line').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    const routes = ['/', '/work/', '/about-us/', '/construction/', '/joinery/', '/contact/', ...slugs];
    const counted = [];
    for (const r of routes) {
      await page.goto(base + r, { waitUntil: 'domcontentloaded' });
      const t = await page.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
      const m = t.match(/\b\d+\s+projects\b|\/\s*12\b|\btwelve\b/i);
      if (m) counted.push(`${r}: "${m[0]}"`);
    }
    check(`no project count on any of ${routes.length} pages`, counted.length === 0 && routes.length === 18, counted.join('; '));
    // The scrolled header is fully opaque (at 0.97 dark type showed through it on a phone).
    await page.goto(base + '/about-us/', { waitUntil: 'networkidle' });
    await page.evaluate(() => scrollTo(0, 1600));
    await page.waitForTimeout(700);
    const bg = await page.evaluate(() => getComputedStyle(document.querySelector('[data-header]')).backgroundColor);
    check('header: the solid band is fully opaque', bg === 'rgb(9, 9, 9)', bg);
    await ctx.close();
  }

  fs.mkdirSync(path.resolve(__dirname, '../../qa-output'), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, '../../qa-output/interactions.json'), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
