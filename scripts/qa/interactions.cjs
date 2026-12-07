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
    check('menu: current page marked', (await page.locator('#menu-panel a[aria-current="page"]').textContent()).trim() === 'About');
    check('menu: page scroll locked', (await page.evaluate(() => getComputedStyle(document.documentElement).overflow)) === 'hidden');
    // Tab through: focus must stay within the toggle + panel
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      seen.add(await page.evaluate(() => !!document.activeElement.closest('#menu-panel, [data-menu-toggle]')));
    }
    check('menu: Tab focus stays inside the menu', !seen.has(false));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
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
    check('header: compact state applied on scroll', st.cls.includes('is-scrolled'));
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
    const opener = page.locator('.p-hero__bar a[data-viewer-open]');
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
      navTop: document.querySelector('.section-nav').getBoundingClientRect().top,
      sectionTop: document.getElementById('health-safety').getBoundingClientRect().top,
      navBottom: document.querySelector('.section-nav').getBoundingClientRect().bottom,
      current: document.querySelector('.section-nav [aria-current]')?.textContent.replace(/\s+/g, ' ').trim(),
    }));
    check('section nav: sticks below the header', Math.round(r.navTop) === 92, `top=${r.navTop}`);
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
    await page.mouse.wheel(0, 300);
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
