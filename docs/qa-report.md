# QA report

What was checked, how, and what came out, for the second design pass ("architecture revealed"), the
refinement pass that followed it (pacing, image reveals, phones; section 10) and the phone pass after that
(sliders, the split screen and "Talk to us"; section 11), the fifth pass (a shorter homepage
introduction and no project count; section 12), the sixth pass (Selected Work as one slider at every
width; section 13), the seventh pass (the inner pages; section 14) and the eighth pass (the homepage
introduction's headline and photograph; section 15). Every number here comes from
a run against the final production build (`npm run build`, served by `npm run preview`) in a Linux
container with headless Chromium. Results that were not measured, or could not be, are listed at the end
rather than estimated.

Review screenshots of the final build are in [docs/screenshots/](screenshots/); the first pass is kept in
[docs/screenshots/v1/](screenshots/v1/) for comparison, and the refinement pass's before/after images are in
[docs/screenshots/refine/](screenshots/refine/), and the phone pass's in
[docs/screenshots/phones/](screenshots/phones/) (the fifth pass's images are there too). The sixth pass's
before/after is [docs/screenshots/compare-selected-work-slider.jpg](screenshots/compare-selected-work-slider.jpg);
the seventh pass's page-by-page before/after sheets are in [docs/screenshots/inner/](screenshots/inner/), and
the eighth pass's is [docs/screenshots/compare-home-intro.jpg](screenshots/compare-home-intro.jpg).

## Summary

| Check | Tool | Result |
|---|---|---|
| Type check | `astro check` | 0 errors, 0 warnings, 0 hints |
| Build | `astro build` | 22 HTML pages (21 routes + 404), sitemap, robots.txt; 0 warnings |
| Content fidelity | `npm run qa:coverage` | every source text block and image has a home: **0 missing** across 21 pages (3 recorded art-direction exceptions on the homepage, sections 1 and 15; the homepage introduction's 2 paragraphs recorded as shortened on request, section 12) |
| Page audit | `npm run qa:audit` | 21 routes × 5 widths (375, 390, 768, 1440, 1920): **0 issues** |
| Accessibility scan | axe-core 4.14 in the audit, at 375, 390 and 1440 | **0 violations** (WCAG 2.0/2.1/2.2 A and AA rules plus best-practice) |
| Internal links and anchors | audit | 93 unique internal links, **0 broken**; every `#anchor` target exists |
| Opening sequence | `npm run qa:intro` | **42/42 passed** (now including phones at 375 and 390) |
| Homepage unchanged by the inner-page pass | screenshots and timings against the approved build | **0 differing pixels** at 1440, 768 and 390; identical transitions and reveal sequence (section 14) |
| Only the introduction changed (eighth pass) | screenshots against the approved build; the other 20 pages' HTML against the previous commit's build | **0 differing pixels** above and below the introduction at 390, 768, 1024, 1440 and 1920; the other 20 pages **byte-identical**, scripts unchanged (section 15) |
| Image loading and reveals | `npm run qa:reveals` | **59/59 passed**: a throttled 5 Mbit/s connection, and on seven inner pages at 1440 and 390 no content left waiting at reading pace, after rapid scrolling either way, or on arrival at an anchor (section 14) |
| Interactions | `npm run qa:interactions` | **229/229 passed** (seventh pass: Work views, stage index, anchors, viewer and Contact checks rewritten or added, section 14; eighth pass: the introduction at six widths, section 15) |
| Text over photographs | `npm run qa:text-over-image` | 87 regions measured (only openings that still set type over a photograph), **0 below** WCAG contrast at the 90th percentile |
| Phone page length | page height at 390 × 844 | homepage **12.8 → 7.6 → 6.8 screens** (sections 11, 12), Harford Manor 12.4 → 9.1 → 8.7, Construction 10.1 → 8.5 → 7.9, Work 10.4 → 7.8 (section 14) |
| Desktop page length | page height at 1440 × 900 | homepage **10.6 → 6.9 screens**; Selected Work 4.75 screens → about 1 (section 13); inner pages: About 9.3 → 6.4, Construction 9.3 → 6.2, Work 9.6 → 7.2, Harford Manor 15.5 → 7.3 (section 14) |
| Lab performance | Lighthouse 12, mobile and desktop | Performance 98–100 mobile and 99–100 desktop on all 8 pages tested; CLS 0 everywhere; Accessibility and Best Practices 100 (measured in earlier passes; **not re-run** after the inner-page pass) |
| External links | - | **not verified** (blocked by the build environment's network policy) |

## 1. Content fidelity

`scripts/qa/content-coverage.py` reads the audited source text (`docs/source/source-inventory.json`, one entry
per block of every source page) and looks for each block in the built HTML of its destination page, after
normalising whitespace, typographic quotes and letter case. It also checks that every source image used on a
page appears on the destination page.

- Text: all blocks found on all 21 pages. One deliberate difference is recorded: the Disclaimer page's meta
  description (source: "Disclaimer") now uses the page's first sentence.
- Images: all present, with three recorded homepage exceptions. Two are a different photograph of **the
  same project** chosen for the slider's tall frames (Victor Wharf, Kingstown Street); the third, Newspaper
  House's street corner, gave way in the introduction to one photograph that stays legible at the size of a
  word (section 15). The source photographs stay on `/work/` and on each project page. Reasons are in the
  script and in [source-issues.md](source-issues.md), 3.2.
- The redesign moved sections around (the showcase, the craftsmanship panels, the Work index and plates, the
  project chapters). The script checks the destination page, not the position, so "every source section
  has a home" is verified per page; the per-page mapping is in [content-inventory.md](content-inventory.md).

## 2. Page audit (21 routes × 5 widths)

`scripts/qa/audit.cjs` loads every route at 375×667, 390×844, 768×1024, 1440×900 and 1920×1080 (with the opening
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

- axe-core, at 375, 390 and 1440 px on all 21 routes with the WCAG 2.0, 2.1 and 2.2 A/AA rule sets plus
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

## 4. Opening sequence (42/42)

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
| Phones (10) | at 375×667 and 390×844: settles into the finished hero; no horizontal overflow; the whole headline and "View our work" inside the first screen; a repeat visit opens on the hero; tapping Skip intro gives the finished hero at once |

The sequence animates only `transform`, `clip-path` and `opacity`. An earlier version moved the frame by
animating its size and position, which Lighthouse measured as a 0.19 layout shift; it was rebuilt from
hairlines that scale, and the homepage CLS is now 0.

## 5. Interaction tests (229/229)

`scripts/qa/interactions.cjs` drives the site with Playwright:

| Area | What is asserted |
|---|---|
| Mobile menu (11) | toggle replaces the nav under 960 px; opens with `aria-expanded`; focus moves in; current page marked; page scroll locked; Tab stays inside; Escape closes; focus returns; scroll unlocked; links navigate |
| Header (4) | stays at the top; transparent over an opening photograph and solid once past it; height constant (84 → 84 px); homepage CLS 0.0000 across load and scroll |
| Selected Work slider on desktop (18) | see section 13 |
| Craftsmanship (4) | balanced at rest; hover expands a panel to about 60/40; the text below does not reflow; keyboard focus expands the focused panel |
| Phone sliders, split screen, "Talk to us" (49) | see section 11 |
| Fifth pass (4) | see section 12 (its five introduction checks were replaced in the eighth pass) |
| Homepage introduction (34) | see section 15 |
| Work page | Gallery and Index views, at 1440 and 390: see section 14; every gallery photograph names its own project as the transition target |
| Project pages (7) | opens at the top with its title; the opening photograph is the transition destination; the header is transparent over it; Back returns to the same place on the Work page with no opening sequence; Next and Previous follow the Work order and wrap from the last project to the first |
| Keyboard (2) | 60 Tab stops on the homepage, none on hidden or inert content; no project link repeated in sequence |
| Skip link (2) | first Tab stop and visible on focus; moves focus to `main` |
| Testimonials (6) | no auto-rotation (checked over 7 s); next/previous with wrap-around; arrow keys; one active slide with the others inert; all six quotes in the DOM with attribution |
| Image viewer at 1440 and 390 | opens as a modal; "1 / 13" count; focus on Close; image loads with alt text; arrow keys with wrap-around; Tab trapped; controls at least 44 px; swipe on mobile; Escape and Close both close it; focus returns to the opener; page scroll restored; a photograph in the full set or in the story opens at its own position (section 14) |
| Forms (6) | empty submit flags all required fields and focuses the first; specific messages; invalid email and phone caught; demo mode says nothing was sent; no network request is made in demo mode |
| Stage index and anchors | the Construction stage index and four direct `#anchor` URLs: see section 14 |
| Contact (7) | see section 14 |
| Reduced motion (3) | all content visible immediately; no parallax; no smooth scrolling |
| Parallax (2) | applied on a fine pointer and kept small; off on touch devices |
| No JavaScript (8) | content visible on three page types; the menu link falls back to the footer navigation; all six testimonials readable; photograph links open the large image; Selected Work still swipes, the craft panels stack and "Talk to us" links to the contact page; Work shows both views without buttons |

**Forms:** at no point was a real enquiry sent. The tests assert that no network request leaves the page,
and the "Talk to us" tests that no `tel:` or `mailto:` link is followed.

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
The phone pass added the Construction and Joinery panels' titles and links (and, on phones, the narrow
panel's vertical name) and the captions of the six homepage slides on phones, each measured at its
resting place in the slider.

| Run | Regions | Below threshold (90th percentile) |
|---|---|---|
| First measurement | 154 | 23: the breadcrumb on 11 project openings at 1440 and 9 at 390 (small grey text over skies); Kingstown Street's name at 1440 (2.6:1); the header logo over Waterloo Road and the navigation over Station House at 1440 |
| After the fixes | 154 | **0**; tightest: Station House breadcrumb 4.70:1, Kingstown Street breadcrumb 4.73:1, Station House header navigation 5.22:1 |

Fixes: the breadcrumb moved from the top of the photograph to directly above the title, on the dark ground
the title already stands on, and is set in white with hierarchy from weight instead of grey; the opening
shade gained a soft wash behind the title column and a longer bottom gradient; the header scrim was
strengthened.

At the 99th percentile (the very brightest pixels in a box, such as a lamp) two regions are below: the
Station House breadcrumb (4.07:1) and the homepage headline at 1440 (2.73:1; its 90th percentile is 4.42:1,
against 3:1 needed). These are small highlights behind parts of letters, not whole words, and are left as
they are. The refinement pass re-measured all 154 regions after the hero headline was resized: still 0 below.
The phone pass measured 166 (0 below at the 90th percentile). At the 99th, one new region is below: the
second slide's caption (Kingstown Street's white render) at 3.62:1. The box includes the project name,
which is display type and needs 3:1; the smaller text below it sits on the darkest part of the shade. The
floating "Talk to us" button is hidden while a region is captured, as the header is, since it is not part of
the text measured.

The fifth pass measured 167: the slider's new closing card ("View more" over a photograph under a deep
shade) reads 16.4:1 at the 90th percentile and 14.8:1 at the 99th. The other figures are unchanged.

The sixth pass measured 174: the slider is now on desktop too, so its seven captions are measured at 1440 as
well. The lowest is Kingstown Street's at 6.25:1 (90th percentile) and 5.59:1 (99th); the closing card reads
16.6:1. The phone figures are unchanged.

## 7. Performance (lab)

Lighthouse 12.x, run one page at a time against the local preview server. Mobile uses Lighthouse's default
simulated slow-4G throttling and a mid-range phone CPU; desktop uses the desktop preset. Each run starts with
an empty session, so **the homepage figures include the opening sequence** (a first visit).

| Page | Mobile perf. | FCP | LCP | TBT | CLS | Transfer | Desktop perf. | Desktop LCP |
|---|---|---|---|---|---|---|---|---|
| `/` | 99 | 1.1 s | 2.0 s | 0 ms | 0 | 541 KiB | 99 | 0.7 s |
| `/work/` | 100 | 1.0 s | 1.8 s | 0 ms | 0 | 345 KiB | 100 | 0.4 s |
| `/about-us/` | 100 | 1.0 s | 1.8 s | 0 ms | 0 | 197 KiB | 100 | 0.5 s |
| `/construction/` | 99 | 1.0 s | 2.0 s | 0 ms | 0 | 313 KiB | 100 | 0.6 s |
| `/joinery/` | 99 | 1.0 s | 2.2 s | 0 ms | 0 | 318 KiB | 100 | 0.6 s |
| `/contact/` | 100 | 1.0 s | 1.6 s | 0 ms | 0 | 104 KiB | 100 | 0.4 s |
| `/portfolio/harford-manor/` | 99 | 1.2 s | 2.1 s | 0 ms | 0 | 686 KiB | 100 | 0.6 s |
| `/portfolio/victor-wharf/` | 98 | 1.2 s | 2.3 s | 0 ms | 0 | 683 KiB | 100 | 0.7 s |

The homepage row was re-run after the sixth pass (desktop transfer 647 KiB; section 13); the other rows are
from the phone pass. Re-run after the phone pass (the figures above). Scores and timings are unchanged from the refinement pass
(within a tenth of a second). **Transfer rose on the pages with sliders**: the homepage 433 → 529 KiB and the
two project pages about 390 → 685 KiB (Construction 309 → 313). Lighthouse's mobile run uses a 412 px
screen, where the sliders are on. Their photographs are still `loading="lazy"`, and the slider's own
script fetches only the slides on screen once a slider comes near. The extra images are fetched by
Chrome itself: recent versions apply the lazy-loading distance sideways inside scrolling rows as well as
downwards, so the next few slides of each slider within reach are fetched ahead, which is the browser's
intended behaviour for carousels. They are requested after the opening photograph, at the size each
slide displays them, and do not affect LCP or the score. On a project page that is up to six gallery
photographs (about 300 KiB) that a reader swiping the gallery would load a moment later anyway. Hidden
desktop layouts download nothing on a phone (tested).

The refinement pass's note still applies: project pages fetch the next project's photograph once the page
is idle (19–48 KiB), so that the next case study opens at once.

Accessibility and Best Practices were 100 on every run. **SEO scored 69 only because preview builds are
`noindex`** (the single failing audit is "Page is blocked from indexing"); with `PUBLIC_INDEXING=true` that
audit passes.

How to read these numbers honestly:

- They are **lab** results on a local server, no CDN and no third-party code. Real-world (field) Core Web
  Vitals can only be measured after deployment, from real visitors.
- **Run-to-run variance is real**: a run made while other work is using the CPU can score several points
  lower; the figures above were taken one page at a time with nothing else running.
- **INP cannot be measured in the lab.** Total Blocking Time is the lab proxy. The site's own JavaScript is
  small and framework-free: a shared module of 13.0 KB (6.9 KB before the phone pass added the sliders, 11.0 KB
  before the sixth pass added mouse dragging), the homepage's 7.4 KB (opening sequence, craftsmanship and its
  split screen; 9.6 KB while it also ran the showcase), a 1.3 KB line
  splitter, and 5–12 KB inlined per page, which now includes the "Talk to us" panel's 3.1 KB (all
  uncompressed); nothing is loaded from third parties.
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

## 10. Refinement pass: pacing, image reveals and phones

This pass kept the design and changed proportions, timing and loading. "Before" screenshots of the build as
it stood were taken first, and the same captures were repeated afterwards. The side-by-side images are in
[docs/screenshots/refine/](screenshots/refine/).

### Hero

Headline size before (from the previous stylesheet) and after (measured in the browser with the opening
sequence finished). The headline is three lines at every size, before and after.

| Window | Before | After | Change | Headline top (after) | Credit and "View our work" in the first screen |
|---|---|---|---|---|---|
| 1280 × 720 | 99 px | 84 px | −15% | 49% down the screen | yes |
| 1366 × 768 | 105 px | 89 px | −15% | 50% | yes |
| 1440 × 900 | 109 px | 93 px | −15% | 55% | yes |
| 1536 × 864 | 116 px | 99 px | −15% | 52% | yes |
| 1920 × 1080 | 141 px | 120 px | −15% | 54% | yes |
| 2560 × 1440 | 148 px | 132 px | −11% | 59% | yes |

The size is now capped by the window's height as well as its width (`12.4vh`), so a wide but short window
does not get a headline that climbs into the facade; at the proportions above the width rule decides. The
line height opened slightly (0.98 to 1) so ascenders and descenders no longer touch between lines. The
roofline stays clear of the headline at every size. Phones have their own setting: three lines, sized from
the column width so the longest line fits without wrapping (about 38 px at 375, 40 px at 390 and 45 px at
430 px wide).

### Rhythm (homepage)

Distances between the visible content of consecutive sections, measured in the browser at 1440 × 900 and
390 × 844. Each gap was judged
on its own; the dark showcase's lead-in was left alone, because its stage needs the run-up.

| Gap | 1440 before | 1440 after | Change | 390 before | 390 after |
|---|---|---|---|---|---|
| Hero → introduction label | 163 px | 119 px | −27% | 88 px | 64 px |
| Introduction label → heading | 66 px | 34 px | −48% | 40 px | 24 px |
| End of introduction → showcase | 186 px | 119 px | −36% | 64 px | 64 px |
| Showcase top → first photograph | 172 px | 172 px | unchanged | 165 px | 165 px |
| End of showcase → next photograph | 119 px | 96 px | −19% | 64 px | 51 px |
| Last plate → "All 12 projects" | 119 px | 95 px | −20% | 64 px | 51 px |
| "All 12 projects" → craftsmanship | 164 px | 120 px | −27% | 88 px | 64 px |
| Craftsmanship top → panels | 186 px | 157 px | −16% | 121 px | 106 px |

The end of the introduction fell further than the other gaps because part of it was not deliberate: the
detail photograph spanned two grid rows, and the empty second row added 66 px. The label now sits closer to
its heading. Among the plates after the showcase, the third plate's downward offset was also reduced (at
1440, from 202 px to 144 px). From the hero to the testimonials the homepage is about 350 px shorter at
1440; no content was removed.

### Image reveals: what caused the dark empty panels, and what changed

Diagnosed on a throttled connection (5 Mbit/s, brisk scrolling), recording when each frame entered the
screen, when it was revealed and when its photograph finished loading:

- **Photographs in closed frames were not fetched early.** A closed frame has no visible area, and the
  browser's native lazy loading does not fetch images it considers invisible, so each photograph was only
  requested when its frame was revealed. In the homepage showcase the second and third photographs arrived
  0.7–1.5 s after their stage came on screen. **Now** a small preloader requests every framed photograph about
  1.2 screens ahead of the reader, and the showcase's three photographs together. Measured again: every frame
  opened onto a loaded photograph on all three pages tested.
- **The frames did not actually animate.** The closed state was an `inset()` clip and the open state was
  `none`; the two cannot be interpolated, so the frame jumped open with no transition. The open state is now an
  inset too, and the frame opens over 750 ms on a curve that is half open at about 190 ms and visually settled
  by about 450 ms (sampled frame by frame).
- **Reveals waited too long.** A frame was revealed only once it was 10% of the screen height above the
  bottom edge, and staggered items waited 110 ms each. Now 2%, 70 ms per item, and line masks, rules and
  fades are 22–36% shorter (1050 → 820 ms, 1400 → 1000 ms, 1100 → 700 ms). A frame opens only when its
  photograph has loaded, or after 450 ms at most.
- **Nothing is left covered.** Content scrolled past, jumped over (End key, a fling, an anchor) or returned
  to with Back is shown at once, finished, without animating.
- **The next project loads ahead.** On a case study, the next project's photograph is fetched when the page
  is idle; gallery photographs further down are still left to load as the reader approaches them.

`scripts/qa/reveals.cjs` (`npm run qa:reveals`) makes these checks repeatable (17 assertions): frames open
onto loaded photographs on `/`, a project page and `/work/` at 5 Mbit/s; nothing covered after scrolling to
the end, after an End-key jump, after scrolling back up, or after an instant jump to the bottom of a project
page; the next project's photograph is prefetched while most of the gallery is not; and (until the sixth
pass) the showcase kept photograph, title, place, value and link together through rapid scrolling, index
clicks and Back from a case study. The sixth pass replaced those with the desktop slider's checks (section
13). With reduced motion no frame is ever clipped.

### Phones (375, 390, 768)

Eight representative pages (home, Work, About, Construction, Joinery, Contact, Harford Manor and Ruislip
Library) were captured at 375 × 667, 390 × 844 and 768 × 1024 before and after, as first screens and full
pages, and reviewed as contact sheets. The automated audit now covers all 21 routes at 375 as well.
Changes made:

- the homepage headline set as three deliberate lines at a phone-specific size;
- the introduction heading no longer breaks "London-based" at its hyphen, and its label spans the column;
- the enquiry block at the foot of every page except Contact and the 404 page now puts its form **after**
  its heading on phones and tablets (up to 1099 px); before, the form came first;
- the Contact page no longer stacks two section paddings where the opening meets the form on the same dark
  ground (the gap was 96 px at 375, 126 px at 768; now 64 and 87).

Checked and left as they were: navigation and the menu at all three widths, the service pages' panels (links
are always visible; nothing depends on hover), galleries and the image viewer (swipe tested), forms (labels,
errors and 44 px controls), no horizontal overflow on any route, reduced motion and keyboard use.

## 11. Phones: sliders, split screen and "Talk to us"

The fourth pass answered three points of feedback: the phone version scrolled for too long, the
Construction/Joinery split screen did not work on a phone, and there was no call to action within reach on
every page. Before/after images are in [docs/screenshots/phones/](screenshots/phones/).

### Less scrolling (390 × 844, page height in screens)

| Page | Before | After | What changed |
|---|---|---|---|
| `/` | 12.8 | **7.6** | Selected Work (4.9 screens: three stages and three plates) is one slider; Construction and Joinery (2.2 screens) is one split screen |
| `/portfolio/harford-manor/` | 12.4 | **9.1** | both photograph galleries are sliders |
| `/construction/` | 10.1 | **8.5** | Selected work (three cards one under another) is a slider |
| `/work/` | 10.9 | 10.6 | enquiry block only (the Work index is the page's content and stays a list) |
| `/about-us/` | 8.8 | 8.5 | enquiry block only |
| `/joinery/` | 7.4 | 7.1 | enquiry block only |
| `/portfolio/ruislip-library/` | 5.4 | 5.2 | enquiry block only (one photograph, no gallery) |
| `/contact/` | 3.4 | 3.4 | (no enquiry block) |

"Enquiry block only": on phones the block at the foot of the page no longer repeats the address, telephone
and email that the footer gives just below (about a third of a screen).

Measured with the same script before and after (scroll height ÷ 844). "Before" is the refinement pass
(commit 6e3311f).

### What the tests assert

`qa:interactions` replaced its three old phone checks (a vertical showcase, two stacked craft panels) with
49 new ones (145 in all, all passing):

| Area | What is asserted |
|---|---|
| Homepage slider (14) | a labelled carousel region (`aria-roledescription="carousel"`, "Selected projects") holding the list, which keeps its list role, and its controls; six projects plus "All 12 projects", one link each; the first sits on the page margin with the next showing at the edge; the desktop showcase is not shown and **its photographs are not downloaded** on a phone; as the slider comes near only the first two photographs are fetched, and once the reader moves on the next two; "01 / 06" with Previous disabled; 44 px buttons; Next glides exactly to the second project and announces "2 of 6"; after a long swipe to the end "06 / 06", Next disabled, and every photograph on screen fetched |
| Other sliders (3) | project galleries are sliders of equal-height photographs with their own counters; a slider further down the page fetches nothing yet; Construction's selected work is a slider |
| Split screen (6) | both panels side by side in one screen; the narrow one carries a labelled control (`aria-expanded`, `aria-controls`) the size of the whole strip; only the open panel's text shows; a tap opens Joinery with its text; a swipe goes back; Enter on the control opens the panel and moves focus to its link |
| Desktop (1) | at 1440 no slider, no counter and no carousel roles: the layouts are unchanged |
| "Talk to us" on phones (20) | visible on arrival on seven page types, a link to the contact page without JavaScript (on the contact page it steps aside while that page's own form is on screen); opens a modal sheet from the bottom edge (`aria-haspopup="dialog"`), focus on Close, telephone / email / call back routes, page scroll locked, Tab goes round inside, Escape closes and returns focus; Call back closes the panel and puts the cursor in the form on the same page; the button steps aside over a form and over a slider's buttons (which stay tappable); it folds to a 48 px mark while scrolling down and unfolds on the way up; nothing submitted, no `tel:` or `mailto:` followed |
| "Talk to us" on desktop (4) | the header carries it (no floating button) and Contact stays in the navigation; a side panel from the right; a click outside closes it and focus returns to the header button; on the contact page Call back leads to that page's own form and there is no "Contact page" link |
| No JavaScript (1) | Selected Work still swipes, the craft panels stack at full width, "Talk to us" is a link to the contact page |

No form was submitted and no `tel:` or `mailto:` link was followed: the test fails if any request other
than GET leaves the page or the page navigates away from the site.

### Found and fixed during testing

- The floating button covered a slider's Next button when that row was at the foot of the screen. It now
  steps aside while any control it would cover passes beneath it (only for what lies under its own box, so
  it stays on the first screen beside "View our work").
- On a tablet the hero's "View our work" and a project opening's "View all images" sit at the bottom right,
  under the button: both openings now leave room for it below 1100 px. Lifting those rows put them on
  lighter photography, so the project openings' shade rises with them (Kingstown Street had dropped to
  4.24:1; now above 4.5:1).
- On a touch tablet in landscape the split screen's "+" overlapped "Explore Joinery". The split screen is now
  used only below 960 px; above it both panels show in full with their own links.
- Tab could leave the panel after its last link (to the browser's own controls); it now goes round.
- The slider's counter ("/ 06") was 3.9:1 on white; it is now set back by weight rather than opacity
  (4.5:1 or better on both grounds).
- The slider made its own list into the carousel region, which removed the list's role (axe:
  `aria-allowed-role`, `listitem`), and its label repeated the section's (`landmark-unique`). The region is
  now a wrapper named "Selected projects". The floating button now has its own landmark ("Talk to us"),
  since axe reported it as content outside any landmark.
- Restoring the list role brought back the global list reset (`padding: 0`), which outranks the rail rule,
  so the first slide touched the screen edge. The slider restates its margin. A test now checks it.
- The first slider caption measured 3.24:1 over Victor Wharf's sky; the caption's shade is deeper (all six
  captions now 5.59–6.2:1 at the 90th percentile).
- The first version fetched each slider's first three photographs as soon as the page loaded, wherever the
  slider was, and the homepage showcase's "load the whole section" rule fetched all six of its slides.
  Sliders now fetch only what is on screen as they come near, and one more once the reader swipes; a
  slider further down the page fetches nothing (tested). Chrome's own lazy loading still fetches a few
  slides ahead, so Lighthouse's transfer figures rose (section 7).
- On touch screens a tapped button could keep its hover colours; the floating button's hover now applies
  only where there is a real pointer.

## 12. Fifth pass: a shorter introduction, and no project count

Requested changes: the homepage should not say how many projects Ethos has done ("All 12 projects", the
large "12" closing the slider); the closing card should read more like "View more"; and the introduction
under the hero was too wordy and should carry more impact, with its photograph worked into the text.

### What changed

- **Introduction.** Two paragraphs became one statement, "Good design and quality construction enriches
  lives.", set at 41 px on a phone and 99 px at 1440, with two photographs of Newspaper House set into the
  line (its street corner after "good design"; its end-grain timber wall, the photograph the section used
  before, after "quality construction"), and three facts: "London-based specialist main contractor", "Prime
  residential and residential-led mixed-use projects", "Three generations of construction expertise". Every
  phrase is lifted word for word from the source introduction and heading; `scripts/audit/build-content.py`
  (`phrase()`) refuses to write the content files if one is not found there. The content check records the
  two source paragraphs as shortened on request rather than missing.
- **No project count anywhere.** "All projects" replaces "All 12 projects" (homepage header link, the plates'
  closing link, project pages). The slider's closing card is now a photograph of another project (Old
  Police Station) under a deep shade with "View more" and "All projects" (accessible name "View more
  projects"). The "04 / 12" position on project openings and beside "Next project", the "12 projects" line on
  the Work page and its 01–12 row and plate numbers were removed.
- **Header.** The solid band is fully opaque (it was 97%, and dark type on a white page showed through it in
  a screenshot from a phone).
- **Line reveals.** Headings whose lines rise used to be put back from a copy when the motion ended; the
  wrappers are now removed in place, so a photograph inside a heading keeps its loaded image and state.

### Measured (previous commit and this one, same build and method)

| | Before | After |
|---|---|---|
| Introduction words | 108 | **27** (label, statement, facts, link) |
| Introduction height at 390 × 844 | 1,306 px (1.5 screens) | **669 px** (0.8 screens) |
| Introduction height at 1440 × 900 | 1,179 px | 749 px |
| Homepage height at 390 × 844 | 7.6 screens | **6.8 screens** |
| Introduction photographs (phone) | one 49 KB file | 8 KB + 14 KB (240 px files for frames about 80 px wide) |
| Slider closing card contrast ("View more") | - (no photograph) | **16.4:1** at the 90th percentile |
| Homepage transfer, Lighthouse mobile | 529 KiB | 542 KiB (+13: the closing card's photograph, served at two thirds of its width under the shade) |
| Homepage transfer, Lighthouse desktop | 376 KiB | 626 KiB (see below) |

**Desktop transfer.** With the shorter introduction the showcase now starts about 750 px below the first
screen, inside the distance at which its three photographs are fetched ahead as a group, so on a 1440 × 900
screen they are fetched on arrival rather than at the first scroll (the reader reaches them one scroll
later either way). The group now waits for the page's load event so it never competes with the hero
photograph and the fonts. Desktop performance reads 99 rather than 100 (LCP 0.6 s rather than 0.5 s; the
LCP element is the headline text, and the hero is unchanged).

### Tests added (9, all passing)

- the introduction is the one statement, in the source's words; two photographs in the line, decorative
  (empty alternative text, hidden from screen readers); after the lines have risen both are still there and
  loaded; the three facts, in order; the introduction fits within one 844 px screen;
- the slider's closing card reads "View more", links to the Work page and its photograph loads; the
  "Selected work" link reads "All projects";
- on 18 pages (every main page and all 12 project pages) no text states a number of projects ("N projects",
  "/ 12", "twelve");
- the scrolled header band is `rgb(9, 9, 9)`.

The parallax checks moved to the About page's wide photograph (the homepage's parallax detail became part
of the statement), and the contrast suite measures the closing card's caption.

## 13. Sixth pass: one slider for Selected Work at every width

Requested change: on desktop the first three projects were shown one way (a pinned stage, "01 / 03") and the
other three another (separate plates below), while the phone showed all six in one slider, which made more
sense. The desktop should show them all as a slider, like the phone, presented well for a large screen.

### What changed

- **One slider at every width** (`data-rail="all"`). On desktop it starts on the page margin and runs off the
  right edge, about two and a half projects in view (495 × 619 px each at 1440 × 900, 631 × 788 at
  1920 × 1080; on a 1280 × 720 laptop, limited by height, 358 × 448 with three and a bit in view), so the
  heading, photographs and controls fit one screen under the header. The same six projects, order,
  captions and closing "View more" card as the phone.
- **Desktop ways to move it:** dragging with the mouse (grab cursor; snapping waits while the row is held; a
  flick carries on to the next project; it settles on a project when let go; a drag never opens the link it
  started on), the previous/next buttons, a trackpad's sideways scroll, and Tab, which brings each project
  fully into view. Hover eases the photograph closer and extends the arrow.
- **Motion:** photographs drift across the screen with the row; captions of projects fully in view are
  crisp, and the one cut by the screen's edge is set back (opacity about 0.35) until it comes in.
- **Removed:** the pinned stage, its index and script (`showcase.ts`), the three plates and their "All
  projects" link (the heading's "All projects" link and the closing card remain), and the preload group
  that fetched the stage's three photographs together.
- **Phones and tablets are unchanged** (same slide sizes, same page height).

### Measured (previous commit and this one, same build and method)

| | Before | After |
|---|---|---|
| Selected Work, 1440 × 900 | 4,277 px (4.75 screens) | **936 px (1.04 screens)** |
| Homepage height, 1440 × 900 | 9,506 px (10.6 screens) | **6,166 px (6.9 screens)** |
| Homepage height, 1920 × 1080 | 10.1 screens | 6.4 screens |
| Homepage height, 390 × 844 | 6.9 screens | 6.9 screens (unchanged) |
| Lighthouse homepage, mobile | 99; LCP 2.0 s; 542 KiB | 99; LCP 2.0 s; 541 KiB |
| Lighthouse homepage, desktop | 99; LCP 0.6 s; 626 KiB | 99; LCP 0.7 s; 647 KiB |
| Homepage script | 9.6 KB | 7.4 KB (the shared module grew 11.0 → 13.0 KB for dragging) |

### What the tests assert

`qa:interactions`, at 1440 × 900 (18): a labelled carousel region with its controls; six projects and the
closing card, one link each; no stage or plates remain; the row starts on the page margin and runs off the
right edge, three slides in view; heading, photographs and controls fit one screen under the header; the
three photographs in view are fetched as it comes near, not all seven; captions in view are crisp and the
cut one set back; drifting photographs always cover their frames; the counter starts at 01 / 06 with
Previous disabled; a grab cursor; a 300 px mouse drag moves the row by 300 px with snapping off; let go, it
settles on 02 / 06 without opening the link under the pointer; a quick flick moves on one project; Next
glides to the next; at the end the closing card sits on the right margin, 06 / 06, Next disabled, and every
photograph on screen is fetched; Tab walks all seven links in order, each brought fully into view; a plain
click opens the project. The keyboard sweep (60 Tab stops, none hidden) still passes.

`qa:reveals`, at 1440 × 900 (8, replacing 5): the three photographs in view are loaded a screen before the
slider arrives; arriving, every frame on screen opens onto its photograph; rapid mouse drags in both
directions settle on a project with the counter in step and no link opened; quick presses of Next end on a
resting project in step; Back from a case study finds the slider in step with no opening sequence; scrolled
past, the projects still off to the right are not opened unseen; moved to the end afterwards, every frame on
screen opens onto its photograph.

### Found and fixed during testing

- **A focused project could stay half off screen.** Chrome does not scroll a link into view when it is partly
  visible, so Tab could land on the third project, cut by the edge with its caption set back. The slider now
  brings a focused project fully into view by the shortest move.
- **Frames opened unseen.** When the page was scrolled past the slider, the "nothing left covered" rule
  opened the frames of projects still off to the right, before their photographs had loaded (2 of 7 at
  5 Mbit/s). Projects outside a slider's visible width are now left closed until they are brought into view.
- **Focus after "Skip intro" (found while re-running the opening-sequence suite, unrelated to the slider).**
  Skipping with the button left keyboard focus on that button as the overlay disappeared; Chrome moves it off
  a hidden element only at the next frame, so one check failed about one run in three. Focus is now handed
  to the page's main content (where the skip link leads) without moving the view; 4 runs of 4 passed after.

## 14. Seventh pass: inner pages

Requested change: recompose About, Construction, Joinery, Work, Contact and every project page (clearer
hierarchy, a better balance of photographs and text, distinct compositions, less scrolling between
meaningful content, reveals that never leave blank sections), keeping the approved homepage exactly as it is
and every piece of source content. Design notes: [visual-direction.md](visual-direction.md), "Seventh pass".

### The homepage is unchanged

The changes to shared code (`Base.astro`, `motion.ts`, `global.css`) only take effect on inner pages
(`html[data-page="inner"]`). Checked against the approved build (commit a35a34b, built and served side by
side):

- Full-page screenshots at 1440 × 900, 768 × 1024 and 390 × 844 (reduced motion, every image loaded):
  **0 differing pixels** at all three widths, same page heights (6,158 / 5,746 / 5,773 px).
- With motion: the opening sequence still plays on a first visit; the 17 reveal elements have identical
  transition durations, delays and easing; scrolling through at reading pace releases the reveals in an
  identical sequence (1440 and 390).
- `qa:intro`: 42/42, unchanged.

### What changed

- **Image roles** (hero, supporting at most 500 px high on desktop, detail at most 300 px), section tones and
  type steps shared by all inner pages (`src/styles/inner.css`); per-project curation of which photograph goes
  with each part of a case study (`src/lib/curation.ts`, checked at build time); every photograph still
  reachable whole in the viewer.
- **About:** typographic opening over a wide photograph; company introduction beside one photograph; the
  director's section with the family history as a dated sequence (only the source's dates; the 2009 / 1990s
  conflict is flagged, not resolved: [source-issues.md](source-issues.md) 1.1); Values as three numbered rows;
  closing Ethos section with links to the work.
- **Construction:** the four stages as compact numbered sections beside a sticky stage index, each with one
  supporting photograph captioned with its project; Handover as the one wide moment; three projects as evidence.
- **Joinery:** split opening; Workshop, Craftsmanship (a room photograph with a joinery detail set over it),
  the four capabilities as a readable list with their full descriptions, Installation, and St James Interiors
  with its external link and the Ethos projects it is credited on.
- **Work:** one browsing experience with Gallery (default) and Index views of the same twelve projects,
  replacing the index followed by a second complete display of the same projects.
- **Contact:** title, telephone, email, location and the form in the first screen (two columns on desktop);
  the introduction at reading size; recruitment as its own section; the form still says plainly that the
  preview sends nothing.
- **Project pages:** shorter openings; verified facts first; the introduction beside a photograph; each
  numbered section with its own photographs; "All photographs (n)" as a compact grid; one closing band
  (enquiry line, next project, previous and all projects) instead of three stacked sections.
- **Reveals on inner pages:** earlier trigger, shorter and capped stagger, and no animation for content
  arrived at by an anchor, an in-page link, Back or a fast scroll. A page opened at an anchor now lands on it
  directly instead of gliding down from the top.
- **Removed components:** `SectionNav`, `ServiceSections`, `Gallery`, `EnquiryBand` (their content is in the
  new compositions). No route, copy, credit, testimonial or source photograph was removed:
  `qa:coverage` reports 0 missing on all 21 pages.

### Measured (approved build and this one, same method)

Page height in screens (height ÷ viewport height):

| Page | 1440 × 900 before | after | 390 × 844 before | after |
|---|---|---|---|---|
| Home | 6.8 | **6.8** (unchanged) | 6.8 | **6.8** (unchanged) |
| About | 9.3 | 6.4 | 8.5 | 7.8 |
| Construction | 9.3 | 6.2 | 8.5 | 7.9 |
| Joinery | 7.0 | 5.7 | 7.1 | 7.6 |
| Work | 9.6 | 7.2 | 10.4 | 7.8 |
| Contact | 3.1 | 2.2 | 3.4 | 3.1 |
| Harford Manor | 15.5 | 7.3 | 9.1 | 8.7 |
| Kingstown Street | 12.6 | 7.2 | 9.5 | 8.7 |
| Newspaper House | 11.6 | 7.0 | 9.9 | 8.6 |
| Victor Wharf | 13.3 | 7.2 | 8.9 | 8.5 |
| Waterloo Road | 13.2 | 7.9 | 9.8 | 9.2 |
| Single-photograph projects (7) | 4.8–4.9 | 3.1–3.3 | 5.1–5.2 | 3.9–4.0 |

Joinery on phones is half a screen longer: the four capabilities and the St James Interiors projects are now
shown in full. On phones the project pages show every photograph in the "All photographs" grid, where before
they sat in sliders. Before/after sheets (both widths, every image loaded):
[screenshots/inner/](screenshots/inner/).

On Contact at 1440 × 900 the title, introduction, telephone, email and the whole form are in the first screen
(before: the introduction at display size pushed the form below it).

### What the tests assert (new or rewritten in this pass)

`qa:interactions` (200 in all):

- Work at 1440: Gallery is the default and the index is not rendered a second time; the gallery lists all 12;
  rows are pairs of equal frames with occasional featured projects; every card keeps a visible label without
  hovering; no project numbers in either view (they would state a count, section 12); the Index button swaps the views, updates `aria-pressed` and sets `#index`; both views list the
  same projects in the same order; each line gives name, location and value; reloading `#index` reopens the
  index; the preview frame follows pointer and focus and is hidden from assistive technology; Back from a
  project returns to the index at the same place; Gallery clears `#index`.
- Work at 390: a single-column gallery; index lines at least 44 px high, within the screen, names at 16 px or
  more; no preview frame.
- Construction stage index: the four stages in order; beside the content below the header without covering
  it; a stage jumped to clears the header, is marked current and is shown at once. At 390: four links of at
  least 44 px; a stage jumped to clears the header.
- Direct anchors (`/joinery/#craftsmanship`, `/about-us/#values`, `/construction/#handover`,
  `/portfolio/harford-manor/#photographs`): each lands just below the header with its content shown within
  400 ms.
- Project pages and viewer (1440 and 390): opened from "View full screen", from a photograph in the full set
  and from a photograph in the story, at the right position; Close visible and at least 44 px; focus returns
  to whatever opened it; "View all images" lands on the full set below the header with every photograph
  listed. At 390 the full set is three columns of equal frames, none fetched up front.
- Contact at 1440 and 390: the options come first in the right order; the introduction at reading size;
  recruitment as a separate section after them.
- No JavaScript: photograph links open the large image; Work shows both views and no buttons that cannot work.

`qa:reveals` (59 in all): every frame opens onto a loaded photograph at 5 Mbit/s on About, Construction and
Joinery as well as Harford Manor and Work; on seven inner pages at 1440 and 390, nothing on screen is still
waiting to appear at reading pace, after rapid flicks to the end or rapid scrolling back up; arriving at
four anchors and after Back to a page part-way down, the content on screen is shown within 150–250 ms;
photographs shown only in a project's full set are not fetched up front.

`qa:text-over-image` now measures only openings that set type over a photograph (the homepage,
Construction, and the five long case studies): About, Joinery and the single-photograph projects no longer do.

### Found and fixed during testing

- **Anchor arrivals glided from the top.** A page opened at `#handover` or `#photographs` smooth-scrolled
  for about 0.8 s from the top, passing over content on the way. Inner pages opened at an anchor now land
  there directly; smooth scrolling resumes after load.
- **Frames opening before their photograph on a slow connection** (Work's first featured project, one
  Harford Manor photograph, at 5 Mbit/s): frames already on screen while an inner page is still loading now
  wait up to 1.2 s for their photograph; elsewhere the wait stays at most 450 ms.
- **Small caption links** (21 px high) under photographs on Construction and Joinery: now 24 px targets.
- **A source label lost:** the contact lines read "Telephone" / "Email" instead of the source's "T:" / "E:";
  restored (full words kept for screen readers), and `qa:coverage` is back to 0 missing.

## 15. Eighth pass: the introduction's headline and photograph

Requested change: keep the photograph set into the statement "Good design and quality construction enriches
lives." but recompose it. The two shallow strips sat almost directly above each other and split the sentence
down the middle. Use one stronger photograph in a taller crop, set the statement about 10–15% smaller and
try it on two lines, handle tablets and phones deliberately (on phones, place the photograph below the
statement if it would otherwise be cramped), keep the facts and "More about us", keep motion secondary, and
leave everything else unchanged. Design notes: [visual-direction.md](visual-direction.md), "Eighth pass".

### Only the introduction changed

`src/pages/index.astro` is the only page source changed. Checked against the approved build and the previous
commit (6efb747), each built and served side by side:

- **The rest of the homepage.** Full-page screenshots (reduced motion, every image loaded) at 390, 768,
  1024, 1440 and 1920, with the introduction held at the same height in both builds so that nothing below it
  moves: **0 differing pixels** above and below the introduction at all five widths. (Compared at their
  natural heights, the sections below shift by a fraction of a pixel and their anti-aliasing differs; holding
  the height equal removes that.)
- **Every other page.** The built HTML of the other 20 pages is **byte-identical** to the previous commit's
  build, and so is every script. The only changed assets are the photograph's own image files (two sizes of
  Harford-14 added; the sizes made only for the two strips gone).

### What changed

- **One photograph**, Harford-14 (the Harford Manor library: walnut shelving and two chairs), cropped to the
  shelving and chairs so dark wood forms all four edges. It replaces Newspaper-09 and Newspaper-04, which lost
  their subject as thin strips. Newspaper-09 stays on `/construction/`, `/work/` and the Newspaper House page,
  and is recorded as the homepage's third art-direction exception (`scripts/qa/content-coverage.py`;
  [source-issues.md](source-issues.md) 3.2).
- **Desktop (960 px and wider):** two lines, "Good design [photograph] and / quality construction enriches
  lives." Tablets (700–959): three lines with the photograph still in the first. Phones (under 700): three
  lines without it, and the same photograph below the complete statement.
- **Measured settled sizes** (approved → now): statement 112 → 96 px at 1920, 99 → 86.8 px at 1440 (−12%),
  75.7 → 61.7 px at 1024, 61.4 → 54.3 px at 768, 42.9 → 39.8 px at 390; lines 3 → 2 at 1440, 4 → 3 at 390.
  The photograph is 130 × 80 px at 1440, about 1.63:1 (was two strips of 188 × 71 px, 2.65:1), and on phones 209 × 139 px
  at 390. Section height: 749 → 626 px at 1440, 673 → 570 px at 1024, 627 → 609 px at 768, 669 → 776 px at
  390 (the photograph now sits below the statement; still within one 844 px screen). Homepage length at
  1440 × 900: 6.8 → 6.7 screens; at 390 × 844: 6.8 → 7.0.
- **No horizontal overflow** at any of 13 widths from 320 to 1920 (320, 360, 390, 430, 699, 700, 768, 834,
  959, 960, 1024, 1440, 1920).
- **The reveal** is the one already in place: the lines rise and the photograph settles in its frame. When
  the line masks come off, the heading's height and everything after it stay put, and the photograph moves
  by 0.03 px.

### What the tests assert (new or rewritten in this pass)

`qa:interactions` (229 in all; the fifth pass's five introduction checks were replaced by these 34):

- At 1440, 1920, 1024 and 768: the statement reads whole in Ethos's words, on two lines (three at 768) with
  the expected breaks; exactly one photograph, set into the first line between "design" and "and",
  decorative and loaded; its top within 1 px of the capital height and its bottom within 1 px of the
  descender line (measured from the baseline and Playfair Display's metrics); equal space on each side (at
  least 0.25 em) and a frame rather than a strip (no wider than 1.8:1, at least 40 px high); no horizontal
  overflow; no second photograph below. At 1440 the statement is 84–89 px.
- At 390 and 320: three lines with the expected breaks; the photograph out of the line and placed 8–40 px
  below the complete statement; it is the same photograph, decorative, loaded, 3:2, and at least half the
  column wide; the three facts and "More about us" unchanged; no overflow. At 390 the introduction fits in
  one 844 px screen.
- The heading's accessibility tree is the plain sentence ("Good design and quality construction enriches
  lives.", level 2), with no image in it.
- No JavaScript: the photograph stands in its frame below the statement.

`qa:intro` 42/42, `qa:reveals` 59/59, `qa:text-over-image` 87 regions with none below the threshold,
`qa:coverage` 0 missing, `qa:audit` 0 issues on 93 internal links, `astro check` 0 / 0 / 0.

### Found and fixed during this pass

- **The statement grew when the window narrowed** past 960 px (58 px on two lines, then 64 px on three).
  The tablet size now tops out at 58 px, the size the two-line setting starts at.
- **Pale edges.** The first crop kept the white ceiling and side wall, which blurred the frame's top and
  right edges against the white page. The photograph is now set 7.6% wider than its frame, with its right
  edge cut off, and positioned just below the ceiling.

### Noted, not changed (outside this pass)

When any line-masked heading on the site finishes its reveal, its words move a few pixels to the left. Here,
"lives." moves 4.9 px at 1440; in the approved version it moved 3.0 px. The cause is in the shared
line-mask script (`src/scripts/lines.ts`): while each word is its own masked box, the font's kerning
between a word's last letter and the following space is lost, and it returns when the masks come off. With
kerning turned off, the masked and settled positions match exactly. Fixing it changes every page's
headings, so it was left for a separate change.

## 16. Not done, or not possible here

- **View transitions between pages** (Work plate → project opening) use the browser's cross-document View
  Transitions API. The tests check that the names are set correctly on both pages; the animation itself was
  not captured, since headless screenshots do not record it. Browsers without support simply navigate.
- **External links (17):** not checked; the build environment's network policy blocked requests to those
  hosts. Check them once before launch ([source-issues.md](source-issues.md), 6.6).
- **Real devices:** tested in Chromium only, with device emulation for touch and viewport sizes. Not tested
  in Safari (iOS or macOS) or Firefox. The opening sequence uses the Web Animations API and `clip-path`; the
  sliders use scroll snapping and pointer events. All are widely supported, and the page works without them,
  but a pass on an iPhone in Safari is the most important manual check outstanding.
- **Dragging and trackpads on real desktops:** the desktop slider's mouse dragging was tested with
  Playwright's mouse in Chromium; a trackpad's sideways scroll and the feel of the snap on a real Mac or
  Windows laptop, and in Safari and Firefox, were not tried.
- **Swiping on real phones:** the sliders use the browser's own scrolling and snapping
  (`scroll-snap-type`, `scroll-snap-stop`), and the split screen a simple swipe on pointer events. Both were
  tested with emulated touch in Chromium, not with a finger on an iPhone or an Android phone, where momentum
  and snapping feel are the browser's own. Worth trying on a real iPhone in Safari before launch, together
  with the "Talk to us" sheet (a native `<dialog>`, supported in Safari since 15.4).
- **Screen readers:** not tested (section 3). The sliders follow the carousel pattern (a labelled region
  with `aria-roledescription`, a polite live status, labelled buttons) and the panel is a native modal
  dialog, but neither was heard with VoiceOver or NVDA.
- **Field performance and INP:** only measurable after deployment (section 7).
- **Form delivery:** cannot be tested without an endpoint; demo mode only. Test with an address you
  control, never by sending enquiries to Ethos.
- **Redirects:** `public/_redirects` is written for Netlify/Cloudflare and was checked by reading, not by
  running on a host.
