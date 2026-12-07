# QA report

What was checked, how, and what came out, for the second design pass ("architecture revealed"). Every
number here comes from a run against the final production build (`npm run build`, served by
`npm run preview`) in a Linux container with headless Chromium. Results that were not measured, or could
not be, are listed at the end rather than estimated.

Review screenshots of the final build are in [docs/screenshots/](screenshots/); the first pass is kept in
[docs/screenshots/v1/](screenshots/v1/) for comparison.

## Summary

| Check | Tool | Result |
|---|---|---|
| Type check | `astro check` | 0 errors, 0 warnings, 0 hints |
| Build | `astro build` | 22 HTML pages (21 routes + 404), sitemap, robots.txt; 0 warnings |
| Content fidelity | `npm run qa:coverage` | every source text block and image has a home: **0 missing** across 21 pages (3 recorded art-direction exceptions on the homepage) |
| Page audit | `npm run qa:audit` | 21 routes × 4 widths (390, 768, 1440, 1920): **0 issues** |
| Accessibility scan | axe-core 4.14 in the audit, at 390 and 1440 | **0 violations** (WCAG 2.0/2.1/2.2 A and AA rules plus best-practice) |
| Internal links and anchors | audit | 96 unique internal links, **0 broken**; every `#anchor` target exists |
| Opening sequence | `npm run qa:intro` | **34/34 passed** |
| Interactions | `npm run qa:interactions` | **99/99 passed** |
| Text over photographs | `npm run qa:text-over-image` | 154 regions measured, **0 below** WCAG contrast at the 90th percentile |
| Lab performance | Lighthouse 12, mobile and desktop | Performance 98–100 mobile and 100 desktop on all 8 pages tested; CLS 0 everywhere; Accessibility and Best Practices 100 |
| External links | - | **not verified** (blocked by the build environment's network policy) |

## 1. Content fidelity

`scripts/qa/content-coverage.py` reads the audited source text (`docs/source/source-inventory.json`, one entry
per block of every source page) and looks for each block in the built HTML of its destination page, after
normalising whitespace, typographic quotes and letter case. It also checks that every source image used on a
page appears on the destination page.

- Text: all blocks found on all 21 pages. One deliberate difference is recorded: the Disclaimer page's meta
  description (source: "Disclaimer") now uses the page's first sentence.
- Images: all present, with three recorded homepage exceptions, each a different photograph of **the same
  project** chosen for the new full-height stages (Victor Wharf, Kingstown Street, Newspaper House). The
  source photographs stay on `/work/` and on each project page. Reasons are in the script and in
  [source-issues.md](source-issues.md), 3.2.
- The redesign moved sections around (the showcase, the craftsmanship panels, the Work index and plates, the
  project chapters). The script checks the destination page, not the position, so "every source section
  has a home" is verified per page; the per-page mapping is in [content-inventory.md](content-inventory.md).

## 2. Page audit (21 routes × 4 widths)

`scripts/qa/audit.cjs` loads every route at 390×844, 768×1024, 1440×900 and 1920×1080 (with the opening
sequence already seen, so the page itself is audited) and records:

- console errors and page errors: none
- failed requests (4xx/5xx or network failures) for same-origin resources: none
- horizontal overflow (document wider than the viewport): none
- exactly one `h1` per page: pass on all pages (heading order is covered by axe's `heading-order` rule)
- every `img` has an `alt` attribute; content images have non-empty alt text: pass
- body text size at least 16 px, and no paragraph-length text under 16 px: pass
- interactive targets at least 24×24 px (WCAG 2.2 AA 2.5.8): pass; primary controls are 44 px or larger
- skip link present and first in tab order: pass
- unique `<title>` and meta description on every page: no duplicates
- `lang="en-GB"`, canonical link, `noindex, nofollow` (preview) and an Open Graph image on all 21 pages
- web fonts in use: Playfair Display and Source Sans 3 on all 21 pages; header height 84 px

Faults this pass found and fixed: a heading on Construction that overflowed its column by 6 px at 1440;
the contact email breaking mid-word on phones; testimonial controls overflowing at 390; showcase titles
colliding with the index on short desktop windows.

## 3. Accessibility

- axe-core, at 390 and 1440 px on all 21 routes with the WCAG 2.0, 2.1 and 2.2 A/AA rule sets plus
  best-practice rules: 0 violations. Two contrast faults found during this pass were fixed (the required-field
  marker on dark forms, the testimonial counter separator).
- Keyboard: the homepage has 60 Tab stops and none lands on hidden or inert content; no project link is
  repeated in sequence (the showcase image and title share one link; the Work page's preview frame is hidden
  from assistive technology). Menu, viewer, testimonials, showcase index and craftsmanship panels all work
  from the keyboard (section 5).
- Reduced motion: no opening sequence, no line masks or apertures, no parallax, no smooth scrolling, no view
  transitions; content is visible immediately (sections 4 and 5).
- Text over photographs is new in this pass and is measured separately (section 6).
- Not tested: real screen readers (VoiceOver, NVDA, JAWS) and voice control. The markup follows native
  patterns (`<dialog>`, `<nav>`, lists, `aria-current`, `aria-expanded`, `inert` on off-stage showcase
  projects, a live region on the viewer counter), but a pass with a real screen reader is recommended before
  launch, particularly of the homepage showcase.

## 4. Opening sequence (34/34)

`scripts/qa/intro.cjs` loads the homepage in fresh browser contexts and checks each rule in the brief:

| Area | What is asserted |
|---|---|
| First visit (7) | sequence starts; logo visible within 250 ms; "Skip intro" present from the first frame; settles into the finished hero; complete within 2.5 s of navigation; the headline text is unchanged after the line masks; no script errors |
| Repeat visit (2) | no sequence on a second homepage view in the same session; hero already finished |
| Inner pages and Back (2) | an inner page never plays it; Back to the homepage does not restart it |
| Replay (5) | "Replay introduction" is in the footer; plays again from the top; settles; from an inner page it plays once on the homepage and not again on reload |
| Skip (4) | Skip button, Escape and scrolling each give the finished hero at once; focus is not left on a hidden element |
| Keyboard (2) | the first Tab reaches the skip control; activating it ends the sequence |
| Reduced motion (3) | no sequence; finished hero at once; replay control hidden |
| Slow or failed hero image (4) | with the hero image delayed 5 s, and with it failing, the sequence gives way and the page is usable within about 2.5 s |
| No JavaScript (1) | hero, headline and credit visible; the overlay is never shown |
| Direct links (2) | a project URL opens directly with no sequence; the first homepage view after it still plays once |
| Mobile (2) | settles at 390 px with no horizontal overflow |

The sequence animates only `transform`, `clip-path` and `opacity`. An earlier version moved the frame by
animating its size and position, which Lighthouse measured as a 0.19 layout shift; it was rebuilt from
hairlines that scale, and the homepage CLS is now 0.

## 5. Interaction tests (99/99)

`scripts/qa/interactions.cjs` drives the site with Playwright:

| Area | What is asserted |
|---|---|
| Mobile menu (11) | toggle replaces the nav under 960 px; opens with `aria-expanded`; focus moves in; current page marked; page scroll locked; Tab stays inside; Escape closes; focus returns; scroll unlocked; links navigate |
| Header (4) | stays at the top; transparent over an opening photograph and solid once past it; height constant (84 → 84 px); homepage CLS 0.0000 across load and scroll |
| Showcase (8) | sticky stage on large screens without taking over the scroll; the visible photograph, title and index number belong to the same project at nine scroll positions; rapid scrolling settles into a matched state; the index buttons bring a project forward; off-stage projects are inert; one link per project; at 390 px a plain vertical sequence with nothing inert |
| Craftsmanship (5) | balanced at rest; hover expands a panel to about 60/40; the text below does not reflow; keyboard focus expands the focused panel; two full-width compositions on phones |
| Work page (6) | the index lists all 12 projects and the plates the same 12 in the same order; the preview frame follows the pointer and keyboard focus; it is hidden from assistive technology; every plate names its own project as the transition target |
| Project pages (7) | opens at the top with its title; the opening photograph is the transition destination; the header is transparent over it; Back returns to the same place on the Work page with no opening sequence; Next and Previous follow the Work order and wrap from the last project to the first |
| Keyboard (2) | 60 Tab stops on the homepage, none on hidden or inert content; no project link repeated in sequence |
| Skip link (2) | first Tab stop and visible on focus; moves focus to `main` |
| Testimonials (6) | no auto-rotation (checked over 7 s); next/previous with wrap-around; arrow keys; one active slide with the others inert; all six quotes in the DOM with attribution |
| Image viewer at 1440 and 390 (27) | opens as a modal; "1 / 13" count; focus on Close; image loads with alt text; arrow keys with wrap-around; Tab trapped; controls at least 44 px; swipe on mobile; Escape and Close both close it; focus returns to the opener; page scroll restored; a gallery image opens at its own position |
| Forms (6) | empty submit flags all required fields and focuses the first; specific messages; invalid email and phone caught; demo mode says nothing was sent; no network request is made in demo mode |
| Section navigation (4) | sticks below the header; an anchored section clears both bars; the current section is marked on scroll; a direct `#anchor` URL lands below the bars |
| Reduced motion (3) | all content visible immediately; no parallax; no smooth scrolling |
| Parallax (2) | applied on a fine pointer and kept small; off on touch devices |
| No JavaScript (6) | content visible on three page types; the menu link falls back to the footer navigation; all six testimonials readable; gallery links open the large image |

**Forms:** at no point was a real enquiry sent. The tests assert that no network request leaves the page.

## 6. Text over photographs

The new design sets white type over photographs (the homepage hero, page and project openings, and the
header while it is transparent). Automated checkers such as axe cannot judge contrast against an image, so
`scripts/qa/text-over-image.cjs` measures it directly:

1. Each text region is loaded in its final state (opening sequence seen, reduced motion so every reveal has
   finished) at 1440×900 and 390×844.
2. The text is made transparent (and the header hidden, except when the header's own text is measured) and
   the region behind the letters is captured.
3. `scripts/qa/text-over-image.py` takes the luminance of the brighter pixels in that region (90th
   percentile, and the 99th as a worst case) and computes contrast against the weakest colour the letters
   are actually drawn in (translucent colours are mixed with the photograph). Display type needs 3:1, smaller
   text 4.5:1.

Regions: the header navigation and logo over all 16 openings, the homepage headline and credit, the
About/Construction/Joinery titles, and each of the 12 project openings' name, place, breadcrumb and facts row.

| Run | Regions | Below threshold (90th percentile) |
|---|---|---|
| First measurement | 154 | 23: the breadcrumb on 11 project openings at 1440 and 9 at 390 (small grey text over skies); Kingstown Street's name at 1440 (2.6:1); the header logo over Waterloo Road and the navigation over Station House at 1440 |
| After the fixes | 154 | **0**; tightest: Station House breadcrumb 4.70:1, Kingstown Street breadcrumb 4.73:1, Station House header navigation 5.22:1 |

Fixes: the breadcrumb moved from the top of the photograph to directly above the title, on the dark ground
the title already stands on, and is set in white with hierarchy from weight instead of grey; the opening
shade gained a soft wash behind the title column and a longer bottom gradient; the header scrim was
strengthened.

At the 99th percentile (the very brightest pixels in a box, such as a lamp) two regions are below: the
Station House breadcrumb (4.07:1) and the homepage headline at 1440 (2.42:1; its 90th percentile is above 3:1).
These are small highlights behind parts of letters, not whole words, and are left as they are.

## 7. Performance (lab)

Lighthouse 12.x, run one page at a time against the local preview server. Mobile uses Lighthouse's default
simulated slow-4G throttling and a mid-range phone CPU; desktop uses the desktop preset. Each run starts with
an empty session, so **the homepage figures include the opening sequence** (a first visit).

| Page | Mobile perf. | FCP | LCP | TBT | CLS | Transfer | Desktop perf. | Desktop LCP |
|---|---|---|---|---|---|---|---|---|
| `/` | 99 | 1.2 s | 2.0 s | 0 ms | 0 | 432 KiB | 100 | 0.5 s |
| `/work/` | 100 | 1.0 s | 1.8 s | 0 ms | 0 | 325 KiB | 100 | 0.4 s |
| `/about-us/` | 100 | 1.0 s | 1.9 s | 0 ms | 0 | 192 KiB | 100 | 0.5 s |
| `/construction/` | 99 | 1.0 s | 2.0 s | 0 ms | 0 | 308 KiB | 100 | 0.6 s |
| `/joinery/` | 99 | 0.8 s | 2.0 s | 0 ms | 0 | 313 KiB | 100 | 0.6 s |
| `/contact/` | 100 | 0.8 s | 1.4 s | 0 ms | 0 | 99 KiB | 100 | 0.3 s |
| `/portfolio/harford-manor/` | 99 | 1.2 s | 2.1 s | 0 ms | 0 | 369 KiB | 100 | 0.6 s |
| `/portfolio/victor-wharf/` | 98 | 1.2 s | 2.3 s | 0 ms | 0 | 380 KiB | 100 | 0.6 s |

Accessibility and Best Practices were 100 on every run. **SEO scored 69 only because preview builds are
`noindex`** (the single failing audit is "Page is blocked from indexing"); with `PUBLIC_INDEXING=true` that
audit passes.

How to read these numbers honestly:

- They are **lab** results on a local server, no CDN and no third-party code. Real-world (field) Core Web
  Vitals can only be measured after deployment, from real visitors.
- **Run-to-run variance is real**: a run made while other work is using the CPU can score several points
  lower; the figures above were taken one page at a time with nothing else running.
- **INP cannot be measured in the lab.** Total Blocking Time is the lab proxy. The site's own JavaScript is
  small and framework-free: a shared module of 5.1 KB, the homepage's 8.4 KB (opening sequence, showcase,
  craftsmanship), a 1.3 KB line splitter, and 4–12 KB inlined per page (uncompressed); nothing is loaded
  from third parties.
- The LCP element on the homepage, inner-page and project openings is the full-width photograph, served as
  AVIF with a WebP fallback, sized by `srcset`, requested with `fetchpriority="high"`, never lazy-loaded.
  The opening sequence waits for that image (up to 1.6 s) rather than hiding it.

## 8. Visual review

Screenshots of every route at 390, 768, 1440 and 1920 px were reviewed as contact sheets after each round
of changes, alongside frame-by-frame captures of the opening sequence (every 100 ms at 1440 and 390) and the
showcase at nine scroll positions. The comparison images in [docs/screenshots/](screenshots/) put the first
pass and this one side by side for the hero, the showcase, the craftsmanship section and a project page.

## 9. Search and indexing setup (verified in the build)

- Unique `<title>` and meta description on all 21 pages (audit: no duplicates).
- `rel="canonical"` on every page, pointing to `SITE_URL` + the original URL path.
- `sitemap-index.xml` lists all 21 routes and excludes the 404 page.
- Preview: `<meta name="robots" content="noindex, nofollow">` on every page and `Disallow: /` in robots.txt.
  With `PUBLIC_INDEXING=true` both switch over.
- Structured data: `GeneralContractor` (name, URL, logo, email, telephone, address, Instagram) and
  `BreadcrumbList` on inner pages. No reviews or ratings.
- All source URLs keep their paths; retired WordPress URLs are redirected ([redirects.md](redirects.md)).

## 10. Not done, or not possible here

- **View transitions between pages** (Work plate → project opening) use the browser's cross-document View
  Transitions API. The tests check that the names are set correctly on both pages; the animation itself was
  not captured, since headless screenshots do not record it. Browsers without support simply navigate.
- **External links (17):** not checked; the build environment's network policy blocked requests to those
  hosts. Check them once before launch ([source-issues.md](source-issues.md), 6.6).
- **Real devices:** tested in Chromium only, with device emulation for touch and viewport sizes. Not tested
  in Safari (iOS or macOS) or Firefox. The opening sequence uses the Web Animations API and `clip-path`; the
  showcase uses `position: sticky` and `inert`. All are widely supported, and the page works without them,
  but a pass on an iPhone in Safari is the most important manual check outstanding.
- **Screen readers:** not tested (section 3).
- **Field performance and INP:** only measurable after deployment (section 7).
- **Form delivery:** cannot be tested without an endpoint; demo mode only. Test with an address you
  control, never by sending enquiries to Ethos.
- **Redirects:** `public/_redirects` is written for Netlify/Cloudflare and was checked by reading, not by
  running on a host.
