// Page audit across every built route and the five review widths (375 is a small phone, e.g. iPhone SE/mini).
// Usage: node scripts/qa/audit.cjs <baseUrl>   (after `npm run build` and `npm run preview`)
// Writes qa-output/audit.json and prints a summary.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const base = (process.argv[2] || 'http://127.0.0.1:4321').replace(/\/$/, '');
const root = path.resolve(__dirname, '../..');
const dist = path.join(root, 'dist');
const axePath = require.resolve('axe-core/axe.min.js', { paths: [root] });
const widths = [375, 390, 768, 1440, 1920];
const heights = { 375: 667, 390: 844, 768: 1024, 1440: 900, 1920: 1080 };

function routes() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('_')) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'index.html') out.push('/' + path.relative(dist, dir).split(path.sep).join('/') + (dir === dist ? '' : '/'));
    }
  };
  walk(dist);
  return out.map((r) => r.replace(/^\/\/$/, '/')).sort();
}

(async () => {
  const list = routes();
  const browser = await chromium.launch();
  const result = { base, routes: list, pages: {}, links: {}, meta: {} };
  const internalLinks = new Map(); // href -> Set(of pages)

  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: heights[w] }, deviceScaleFactor: 1 });
    for (const r of list) {
      const page = await ctx.newPage();
      const errors = [];
      const failed = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('response', (res) => res.status() >= 400 && failed.push(`${res.status()} ${res.url()}`));
      page.on('requestfailed', (req) => failed.push(`failed ${req.url()} ${req.failure()?.errorText}`));
      const resp = await page.goto(base + r, { waitUntil: 'networkidle' });
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((res) => setTimeout(res, 60)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(500);
      const data = await page.evaluate(() => {
        const vis = (el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
        const h1 = [...document.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim());
        const imgsNoAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.src);
        const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc);
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const bodySize = parseFloat(getComputedStyle(document.body).fontSize);
        const smallText = [...document.querySelectorAll('main p, main li, main dd')]
          .filter((el) => vis(el) && el.textContent.trim().length > 40 && parseFloat(getComputedStyle(el).fontSize) < 16)
          .map((el) => `${el.tagName.toLowerCase()} ${parseFloat(getComputedStyle(el).fontSize)}px: ${el.textContent.trim().slice(0, 50)}`);
        const targets = [...document.querySelectorAll('a[href], button, input, textarea, select')]
          .filter((el) => vis(el) && !el.closest('p, dd, blockquote, .prose') && el.type !== 'hidden' && !el.closest('[aria-hidden="true"]'))
          .map((el) => ({ el, b: el.getBoundingClientRect() }))
          .filter(({ b }) => b.height < 24 || b.width < 24)
          .map(({ el, b }) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || el.name || '').trim().slice(0, 30)}" ${Math.round(b.width)}x${Math.round(b.height)}`);
        const skip = document.querySelector('.skip-link');
        const skipBox = skip ? skip.getBoundingClientRect() : null;
        const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
        const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.style}`);
        return {
          title: document.title,
          description: document.querySelector('meta[name="description"]')?.content,
          canonical: document.querySelector('link[rel="canonical"]')?.href,
          robots: document.querySelector('meta[name="robots"]')?.content || null,
          lang: document.documentElement.lang,
          h1, imgsNoAlt, broken, overflow, bodySize, smallText, targets,
          skipHidden: skipBox ? skipBox.bottom <= 0 : null,
          links, ids, fonts: [...new Set(fonts)],
          headerHeight: document.querySelector('[data-header]')?.getBoundingClientRect().height,
        };
      });
      let axe = null;
      if (w === 375 || w === 390 || w === 1440) {
        await page.addScriptTag({ path: axePath });
        axe = await page.evaluate(async () => {
          const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
          return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 5).map((n) => n.target.join(' ')), count: v.nodes.length }));
        });
      }
      for (const href of data.links) {
        if (!href || /^(mailto:|tel:|https?:)/.test(href)) continue;
        if (!internalLinks.has(href)) internalLinks.set(href, new Set());
        internalLinks.get(href).add(r);
      }
      const key = `${r} @${w}`;
      result.pages[key] = { status: resp?.status(), errors, failed, ...data, links: undefined, ids: undefined, axe };
      if (w === 1440) {
        result.meta[r] = { title: data.title, description: data.description, canonical: data.canonical, robots: data.robots };
        result.pages[key].idsList = data.ids;
        result.pages[key].allLinks = data.links;
      }
      await page.close();
    }
    await ctx.close();
  }

  // Internal link and anchor check
  const idsFor = (p) => result.pages[`${p} @1440`]?.idsList || [];
  for (const [href, from] of internalLinks) {
    const [p, hash] = href.split('#');
    const target = p === '' ? [...from][0] : p;
    let status = 'ok';
    if (!list.includes(target) && !/\.(webp|jpe?g|png|xml|txt)$/.test(target)) status = `missing page ${target}`;
    if (/\.(webp|jpe?g|png)$/.test(target)) {
      const res = await fetch(base + target);
      if (!res.ok) status = `HTTP ${res.status}`;
    }
    if (status === 'ok' && hash && !idsFor(target).includes(hash)) status = `missing anchor #${hash} on ${target}`;
    result.links[href] = { status, from: [...from] };
  }
  const external = new Set();
  for (const k of Object.keys(result.pages)) for (const h of result.pages[k].allLinks || []) if (/^https?:/.test(h)) external.add(h);
  result.external = [...external].sort();

  // Uniqueness of titles and descriptions
  const dupe = (field) => {
    const seen = {};
    for (const [r, m] of Object.entries(result.meta)) (seen[m[field]] ||= []).push(r);
    return Object.entries(seen).filter(([, rs]) => rs.length > 1);
  };
  result.duplicateTitles = dupe('title');
  result.duplicateDescriptions = dupe('description');

  fs.mkdirSync(path.join(root, 'qa-output'), { recursive: true });
  fs.writeFileSync(path.join(root, 'qa-output/audit.json'), JSON.stringify(result, null, 2));

  // Summary
  let problems = 0;
  for (const [k, p] of Object.entries(result.pages)) {
    const issues = [];
    if (p.status !== 200 && !k.startsWith('/404/')) issues.push(`status ${p.status}`);
    if (p.errors.length) issues.push(`console: ${p.errors.join(' | ')}`);
    if (p.failed.length) issues.push(`requests: ${p.failed.join(' | ')}`);
    if (p.h1.length !== 1) issues.push(`h1 count ${p.h1.length}`);
    if (p.imgsNoAlt.length) issues.push(`img without alt: ${p.imgsNoAlt.length}`);
    if (p.broken.length) issues.push(`broken images: ${p.broken.length}`);
    if (p.overflow > 0) issues.push(`horizontal overflow ${p.overflow}px`);
    if (p.bodySize < 16) issues.push(`body font ${p.bodySize}px`);
    if (p.smallText.length) issues.push(`text under 16px: ${p.smallText.length}`);
    if (p.targets.length) issues.push(`small targets: ${p.targets.join('; ')}`);
    if (p.skipHidden === false) issues.push('skip link visible');
    if (p.axe && p.axe.length) issues.push(`axe: ${p.axe.map((v) => `${v.id}(${v.impact}) x${v.count} ${v.nodes.join(', ')}`).join(' | ')}`);
    if (issues.length) {
      problems++;
      console.log(`${k}\n  - ${issues.join('\n  - ')}`);
    }
  }
  const badLinks = Object.entries(result.links).filter(([, v]) => v.status !== 'ok');
  console.log(`\nroutes: ${list.length} x ${widths.length} widths; pages with notes: ${problems}`);
  console.log(`internal links checked: ${Object.keys(result.links).length}; problems: ${badLinks.length}`);
  for (const [h, v] of badLinks) console.log(`  ${h}: ${v.status} (from ${v.from.join(', ')})`);
  console.log(`external links: ${result.external.length}`);
  console.log(`duplicate titles: ${JSON.stringify(result.duplicateTitles)}; duplicate descriptions: ${JSON.stringify(result.duplicateDescriptions)}`);
  const sample = result.pages['/ @1440'];
  console.log(`fonts loaded on home @1440: ${sample.fonts.join(', ')}; header height ${sample.headerHeight}`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
