# QA report

What was checked, how, and what came out. Every number here comes from a run against the final production
build (`npm run build`, served by `npm run preview`) in a Linux container with headless Chromium. Results
that were not measured, or could not be, are listed at the end rather than estimated.

Review screenshots of the final build (desktop 1440 px and mobile 390 px, both at 2x) are in
[docs/screenshots/](screenshots/).

## Summary

| Check | Tool | Result |
|---|---|---|
| Type check | `astro check` | 0 errors, 0 warnings, 0 hints |
| Build | `astro build` | 22 HTML pages (21 routes + 404), sitemap, robots.txt; 0 warnings (one bundler warning found during this review was fixed) |
| Content fidelity | `npm run qa:coverage` | every source text block and image found on its destination page: **0 missing** across 21 pages |
| Page audit | `npm run qa:audit` | 21 routes × 4 widths (390, 768, 1440, 1920): **0 issues** |
| Accessibility scan | axe-core 4.14 in the audit, at 390 and 1440 | **0 violations** (WCAG 2.0/2.1/2.2 A and AA rules plus best-practice) |
| Internal links and anchors | audit | 96 unique internal links, **0 broken**; every `#anchor` target exists |
| Interactions | `npm run qa:interactions` | **71/71 passed** |
| Lab performance | Lighthouse 12, mobile and desktop | Performance 99–100 on all 8 pages tested; CLS 0 everywhere |
| External links | - | **not verified** (blocked by the build environment's network policy) |

## 1. Content fidelity

`scripts/qa/content-coverage.py` reads the audited source text (`docs/source/source-inventory.json`, one entry
per block of every source page) and looks for each block in the built HTML of its destination page, after
normalising whitespace, typographic quotes and letter case (the source set many labels in capitals with CSS;
the preview stores them in sentence case and applies capitals in CSS where the design calls for it). It also
checks that every source image used on a page appears on the destination page.

- Text: all blocks found on all 21 pages. One deliberate difference is recorded: the Disclaimer page's meta
  description (source: "Disclaimer") now uses the page's first sentence.
- Images: all present. One art-directed exception is recorded: the homepage's Victor Wharf card uses a
  different photograph of the same project (see [source-issues.md](source-issues.md), 3.2).
- The per-page mapping is in [content-inventory.md](content-inventory.md); the machine-readable result is
  written to `qa-output/content-coverage.json`.

## 2. Page audit (21 routes × 4 widths)

`scripts/qa/audit.cjs` loads every route at 390×844, 768×1024, 1440×900 and 1920×1080 and records:

- console errors and page errors: none
- failed requests (4xx/5xx or network failures) for same-origin resources: none
- horizontal overflow (document wider than the viewport): none
- exactly one `h1` per page: pass on all pages (heading order is covered by axe's `heading-order` rule)
- every `img` has an `alt` attribute; content images have non-empty alt text: pass
- body text size at least 16 px, and no paragraph-length text (over 40 characters) under 16 px: pass
- interactive targets at least 24×24 px (WCAG 2.2 AA 2.5.8): pass; primary controls are 44 px or larger
- skip link present and first in tab order: pass
- unique `<title>` and meta description on every page: no duplicates
- `lang="en-GB"`, canonical link, `noindex, nofollow` (preview) and an Open Graph image on all 21 pages
- web fonts in use: Playfair Display and Source Sans 3 loaded on all 21 pages; header height 92 px

## 3. Accessibility

- axe-core, run at 390 and 1440 px on all 21 routes with the WCAG 2.0, 2.1 and 2.2 A/AA rule sets plus
  best-practice rules: 0 violations.
- Lighthouse accessibility score: 100 on all 8 pages tested (mobile and desktop).
- Colour contrast is checked by axe on the rendered pages, including the muted grey used for labels and
  numbering. The design does not set text over photographs, where automated contrast checks are unreliable.
- Keyboard: covered by the interaction tests (menu, viewer, testimonials, section navigation, skip link,
  focus return).
- Reduced motion: tested (section 4).
- Not tested: real screen readers (VoiceOver, NVDA, JAWS) and voice control. The markup follows the native
  patterns (`<dialog>`, `<nav>`, lists, `aria-current`, `aria-expanded`, live region on the viewer counter),
  but a pass with a real screen reader is recommended before launch.

## 4. Interaction tests (71/71)

`scripts/qa/interactions.cjs` drives the site with Playwright:

| Area | What is asserted |
|---|---|
| Mobile menu (11) | toggle replaces the nav under 960 px; opens with `aria-expanded`; focus moves in; current page marked; page scroll locked; Tab stays inside; Escape closes; focus returns to the toggle; scroll unlocked; links navigate |
| Header (4) | stays at the top; compact state on scroll; height constant (92 → 92 px); homepage CLS 0.0000 across load and scroll |
| Skip link (2) | first Tab stop and visible on focus; moves focus to `main` |
| Testimonials (6) | no auto-rotation (checked over 7 s); next/previous with wrap-around; arrow keys; one active slide with the others inert; all six quotes in the DOM with attribution |
| Image viewer at 1440 and 390 (26) | opens as a modal; "1 / 13" count; focus on Close; image loads with alt text; arrow keys with wrap-around; Tab trapped; controls at least 44 px; swipe on mobile; Escape and Close both close it; focus returns to the opener; page scroll restored; a gallery image opens at its own position |
| Forms (6) | empty submit flags all required fields and focuses the first; messages are specific ("Name is required."); invalid email and phone caught; demo mode says nothing was sent; no network request is made in demo mode |
| Section navigation (4) | sticks directly below the header; an anchored section clears both bars; the current section is marked on scroll; a direct `#anchor` URL lands below the bars |
| Reduced motion (3) | all content visible immediately; no parallax; no smooth scrolling |
| Parallax (2) | applied on a fine pointer and kept small; off on touch devices |
| No JavaScript (6) | content visible on three page types; the menu link falls back to the footer navigation; all six testimonials readable; gallery links open the large image |

**Forms:** at no point was a real enquiry sent. The tests assert that no network request leaves the page.

## 5. Performance (lab)

Lighthouse 12.x, run one page at a time against the local preview server. Mobile uses Lighthouse's default
simulated slow-4G throttling and a mid-range phone CPU; desktop uses the desktop preset.

| Page | Mobile perf. | FCP | LCP | TBT | CLS | Transfer | Desktop perf. | Desktop LCP |
|---|---|---|---|---|---|---|---|---|
| `/` | 100 | 0.8 s | 1.8 s | 0 ms | 0 | 331 KiB | 100 | 0.5 s |
| `/work/` | 100 | 0.6 s | 1.8 s | 0 ms | 0 | 460 KiB | 100 | 0.4 s |
| `/about-us/` | 100 | 0.6 s | 1.6 s | 0 ms | 0 | 189 KiB | 100 | 0.4 s |
| `/construction/` | 100 | 0.6 s | 1.8 s | 0 ms | 0 | 383 KiB | 100 | 0.5 s |
| `/joinery/` | 99 | 0.6 s | 2.0 s | 0 ms | 0 | 310 KiB | 100 | 0.5 s |
| `/contact/` | 100 | 0.6 s | 1.3 s | 0 ms | 0 | 95 KiB | 100 | 0.3 s |
| `/portfolio/harford-manor/` | 99 | 1.1 s | 2.0 s | 0 ms | 0 | 410 KiB | 100 | 0.6 s |
| `/portfolio/victor-wharf/` | 99 | 1.1 s | 2.3 s | 0 ms | 0 | 423 KiB | 100 | 0.6 s |

Accessibility and Best Practices were 100 on every run. **SEO scored 69 only because preview builds are
`noindex`** (the single failing audit is "Page is blocked from indexing"); with `PUBLIC_INDEXING=true` that
audit passes.

How to read these numbers honestly:

- They are **lab** results on a local server with no network latency beyond Lighthouse's simulation, no CDN
  and no third-party code. Real-world (field) Core Web Vitals can only be measured after deployment, from
  real visitors (Chrome UX Report / Search Console).
- **Run-to-run variance is real.** An earlier homepage run made while several Lighthouse runs were going in
  parallel scored 94, with 280 ms TBT caused by CPU contention; the same build run on its own scores 100.
- **INP cannot be measured in the lab.** Total Blocking Time (0 ms on every page above) is the lab proxy. The
  site's own JavaScript is 5–8 KB per page (uncompressed, inlined, no framework), with nothing loaded from
  third parties.
- The LCP element on project pages is the full-width hero photograph. It is served as AVIF with a WebP
  fallback, sized by `srcset`, requested with `fetchpriority="high"`, and never lazy-loaded.

How the weight is kept down: original photographs are re-encoded at build time to AVIF (priority images) and
WebP in eight widths from 480 to 2400 px; every other image is lazy-loaded with its dimensions reserved; CSS
is inlined (no render-blocking stylesheet request); fonts are self-hosted, subset to Latin and use
`font-display: swap`; the two upright faces are preloaded. The built site (`dist/`) is 89 MB because it holds every rendition; a visitor
downloads only the few that fit their screen.

## 6. Visual review and the second design pass

Screenshots were taken of every route at 390, 768, 1440 and 1920 px (above the fold and full page), reviewed
as contact sheets, and compared with the source site. The second pass changed, among other things:

- the homepage headline: from three ragged browser-set lines to a deliberate three-line break with an indent,
  and a photograph height calculated so the plate starts above the fold at every tested width;
- inner-page headers: a shared title/standfirst composition (`PageHeader`) replacing per-page variants;
- project pages: the hero made full-bleed with a capped height, a facts row (value, architect), numbered
  sections, and alternating gallery rhythms that never crop the photographs;
- section navigation on About, Construction and Joinery: sticky only on desktop, current-section marking
  based on scroll position, and anchor offsets that clear both the header and the bar;
- mobile: a 37 px horizontal overflow on project heroes fixed; breadcrumb, testimonial and viewer controls
  enlarged to comfortable touch targets; muted label colour darkened to pass contrast;
- the logo served at its native resolution on high-density screens instead of an upscaled copy;
- image renditions de-duplicated (one quality level shared by the page and the viewer), which reduced the
  build from 119 MB to 74 MB before AVIF was added for priority images.

## 7. Search and indexing setup (verified in the build)

- Unique `<title>` and meta description on all 21 pages (audit: no duplicates).
- `rel="canonical"` on every page, pointing to `SITE_URL` + the original URL path.
- `sitemap-index.xml` lists all 21 routes and excludes the 404 page.
- Preview: `<meta name="robots" content="noindex, nofollow">` on every page and `Disallow: /` in robots.txt.
  With `PUBLIC_INDEXING=true` both switch over (robots.txt then lists the sitemap). Checked by building both ways.
- Structured data: `GeneralContractor` (name, URL, logo, email, telephone, address, Instagram) and
  `BreadcrumbList` on inner pages. No reviews or ratings. Not run through Google's Rich Results Test, which
  needs a public URL.
- All source URLs keep their paths; retired WordPress URLs are redirected ([redirects.md](redirects.md)).

## 8. Not done, or not possible here

- **External links (17):** not checked; the build environment's network policy blocked requests to those
  hosts. Check them once before launch ([source-issues.md](source-issues.md), 6.6).
- **Real devices:** tested in Chromium only, with device emulation for touch and viewport sizes. Not tested
  in Safari (iOS or macOS) or Firefox. The site uses widely supported features (`<dialog>`, CSS grid,
  `:has()`, `svh` units) with fallbacks where they matter, but a pass on an iPhone in Safari is the most
  important manual check outstanding.
- **Screen readers:** not tested (section 3).
- **Field performance and INP:** only measurable after deployment (section 5).
- **Form delivery:** cannot be tested without an endpoint; demo mode only. Test with an address you
  control, never by sending enquiries to Ethos.
- **Redirects:** `public/_redirects` is written for Netlify/Cloudflare and was checked by reading, not by
  running on a host, since nothing was deployed.
