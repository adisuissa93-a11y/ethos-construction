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
    const opener = page.locator('.p-open__all');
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
    check(`viewer@${vp.width}: focus restored to opener`, (await active(page)).toLowerCase().includes('view all images'), await active(page));
    check(`viewer@${vp.width}: page scroll restored`, (await page.evaluate(() => document.documentElement.style.overflow)) === '');
    // open from a gallery image
    const g = page.locator('.gallery__item').nth(2);
    const idx = await g.getAttribute('data-viewer-index');
    await g.scrollIntoViewIfNeeded();
    await g.click();
    await page.waitForTimeout(300);
    check(`viewer@${vp.width}: gallery image opens at its own position`, (await page.locator('[data-viewer-count]').textContent()) === `${Number(idx) + 1} / ${total}`);
    await page.locator('[data-viewer-close]').click();
    await page.waitForTimeout(200);
    check(`viewer@${vp.width}: Close button closes`, !(await dlg.evaluate((d) => d.open)));
    await ctx.close();
  }


  // ---------------------------------------------------------------- project showcase (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const geo = await page.evaluate(() => {
      const s = document.querySelector('[data-showcase]');
      const r = s.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height, staged: s.classList.contains('is-stage') };
    });
    check('showcase: sticky stage on large screens', geo.staged && geo.height > 900 * 2, `height=${Math.round(geo.height)}`);
    // The visible state at a scroll position: which figure is open, which text is active.
    const state = () =>
      page.evaluate(() => {
        const items = [...document.querySelectorAll('[data-showcase-item]')];
        const open = items.map((it) => {
          const f = it.querySelector('[data-showcase-figure]');
          const m = /inset\(\s*0(?:px)?\s+([\d.]+)%/.exec(getComputedStyle(f).clipPath);
          return m ? Math.max(0, 100 - 2 * parseFloat(m[1])) : 100; // percentage of width open
        });
        // The frontmost (highest index) figure that is more than half open is what the reader sees.
        let seen = 0;
        open.forEach((o, k) => { if (o >= 50) seen = k; });
        const active = items.findIndex((it) => it.classList.contains('is-active'));
        const title = items[active]?.querySelector('.sc-title')?.textContent.trim();
        const figTitle = items[seen]?.querySelector('.sc-title')?.textContent.trim();
        const idx = [...document.querySelectorAll('[data-showcase-go]')].findIndex((b) => b.getAttribute('aria-current') === 'true');
        const inertOthers = items.every((it, k) => (k === active) === !it.querySelector('.sc-text').closest('[inert]'));
        return { open: open.map(Math.round), seen, active, idx, title, figTitle, inertOthers };
      });
    const range = geo.height - 900;
    let matched = true;
    const notes = [];
    for (const f of [0, 0.15, 0.3, 0.45, 0.5, 0.62, 0.75, 0.9, 1]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(geo.top + range * f));
      await page.waitForTimeout(250);
      const st = await state();
      const ok = st.active === st.seen && st.idx === st.active && st.title === st.figTitle;
      if (!ok) matched = false;
      notes.push(`${f}:${st.seen}/${st.active}/${st.idx}`);
    }
    check('showcase: visible photograph, title and index always match', matched, notes.join(' '));
    // Rapid scrolling: thirty jumps with no settling, then rest.
    for (let i = 0; i < 30; i++) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(geo.top + range * ((i * 37) % 100) / 100));
      await page.waitForTimeout(16);
    }
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(geo.top + range * 0.55));
    await page.waitForTimeout(400);
    const rest = await state();
    check('showcase: rapid scrolling settles into a matched state', rest.active === rest.seen && rest.title === rest.figTitle && rest.inertOthers, JSON.stringify(rest));
    // Index buttons scroll to their project (normal scrolling, no hijack).
    await page.locator('[data-showcase-go]').nth(2).click();
    await page.waitForTimeout(1400);
    const s3 = await state();
    check('showcase: index button 03 brings Newspaper House forward', s3.active === 2 && s3.seen === 2 && /Newspaper/.test(s3.title), JSON.stringify(s3));
    check('showcase: inactive project texts are inert (no hidden tab stops)', s3.inertOthers);
    const figLinks = await page.locator('[data-showcase-figure] a').evaluateAll((as) => as.every((a) => a.getAttribute('tabindex') === '-1' && a.getAttribute('aria-hidden') === 'true'));
    check('showcase: image links are out of the tab order (one link per project)', figLinks);
    await ctx.close();
  }

  // ---------------------------------------------------------------- showcase + craft on phones
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    const m = await page.evaluate(() => {
      const s = document.querySelector('[data-showcase]');
      const items = [...document.querySelectorAll('[data-showcase-item]')];
      return {
        staged: s.classList.contains('is-stage'),
        inert: document.querySelectorAll('[data-showcase] [inert]').length,
        indexHidden: document.querySelector('[data-showcase-index]').hidden || getComputedStyle(document.querySelector('[data-showcase-index]')).display === 'none',
        links: items.map((it) => [...it.querySelectorAll('a')].filter((a) => a.tabIndex >= 0).length),
        clips: items.map((it) => getComputedStyle(it.querySelector('[data-showcase-figure]')).clipPath),
      };
    });
    check('showcase@390: vertical sequence (no sticky stage, nothing inert)', !m.staged && m.inert === 0, JSON.stringify(m));
    check('showcase@390: one tab stop per project', m.links.every((n) => n === 1), JSON.stringify(m.links));
    const panels = await page.locator('.craft__panel').evaluateAll((ps) => ps.map((p) => Math.round(p.getBoundingClientRect().width)));
    check('craft@390: two full-width compositions', panels.length === 2 && panels.every((w) => w >= 340), JSON.stringify(panels));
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

  // ---------------------------------------------------------------- work index (1440)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const rows = page.locator('.wk-row');
    check('work: index lists all 12 projects', (await rows.count()) === 12);
    const hrefs = await rows.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const cards = await page.locator('.work__grid .card__link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    check('work: plates list the same 12 projects in the same order', JSON.stringify(hrefs) === JSON.stringify(cards));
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
    await ctx.close();
  }

  // ---------------------------------------------------------------- project pages, transitions, Back
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/work/', { waitUntil: 'networkidle' });
    const vt = await page.locator('.work__grid .card__link').evaluateAll((as) => as.every((a) => a.querySelector('[data-vt-project]')?.getAttribute('data-vt-project') === a.getAttribute('href')));
    check('transition: every plate names its own project as the transition target', vt);
    // Scroll down, open a project, come back: same place.
    const card = page.locator('.work__grid .card__link').nth(6);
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

  // ---------------------------------------------------------------- section nav (construction)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(base + '/construction/', { waitUntil: 'networkidle' });
    await page.locator('.section-nav a[href="#health-safety"]').click();
    await page.waitForTimeout(1200);
    const r = await page.evaluate(() => ({
      headerBottom: document.querySelector('[data-header]').getBoundingClientRect().bottom,
      navTop: document.querySelector('.section-nav').getBoundingClientRect().top,
      sectionTop: document.getElementById('health-safety').getBoundingClientRect().top,
      navBottom: document.querySelector('.section-nav').getBoundingClientRect().bottom,
      current: document.querySelector('.section-nav [aria-current]')?.textContent.replace(/\s+/g, ' ').trim(),
    }));
    check('section nav: sticks directly below the header', Math.abs(r.navTop - r.headerBottom) <= 1, `top=${r.navTop} header=${r.headerBottom}`);
    check('section nav: anchored section clears header and bar', r.sectionTop >= r.navBottom - 1, `section ${Math.round(r.sectionTop)} vs bar bottom ${Math.round(r.navBottom)}`);
    check('section nav: marks the current section', (r.current || '').includes('Health'), r.current);
    // Homepage anchor link lands on the right section
    await page.goto(base + '/joinery/#craftsmanship', { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const top = await page.evaluate(() => document.getElementById('craftsmanship').getBoundingClientRect().top);
    check('direct anchor URL lands on section below the bars', top >= 142 && top < 220, `top=${Math.round(top)}`);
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
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.querySelector('[data-parallax]').closest('.media').scrollIntoView({ block: 'end' }));
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(300);
    const py = await page.evaluate(() => document.querySelector('[data-parallax]')?.style.getPropertyValue('--py'));
    check('parallax: applied on desktop (fine pointer) and small', !!py && Math.abs(parseFloat(py)) < 40, `--py=${py}`);
    await ctx.close();
    const touch = await browser.newContext({ viewport: { width: 1024, height: 1366 }, hasTouch: true, isMobile: true });
    const tp = await touch.newPage();
    await tp.goto(base + '/', { waitUntil: 'networkidle' });
    await tp.evaluate(() => window.scrollTo(0, 300));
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
    await page.goto(base + '/portfolio/harford-manor/', { waitUntil: 'load' });
    const href = await page.locator('.gallery__item').first().getAttribute('href');
    const res = await page.request.get(base + href);
    check('no-JS: gallery links open the large image', res.ok() && /image\//.test(res.headers()['content-type'] || ''), href);
    await ctx.close();
  }

  fs.mkdirSync(path.resolve(__dirname, '../../qa-output'), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, '../../qa-output/interactions.json'), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
