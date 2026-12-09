# Ethos Construction: website redesign preview

A rebuilt, redesigned version of [ethosconstruction.co.uk](https://ethosconstruction.co.uk/) as a static
[Astro](https://astro.build/) site. It is a working preview, not a mock-up: every page of the current site
exists here at the same URL, with the original wording and photography, in a new design.

**This build does not touch the live site.** Preview builds are marked `noindex`, and the enquiry forms run
in a clearly labelled demo mode until a delivery endpoint is configured (they never claim a message was sent).

## Documents

| Document | What it covers |
|---|---|
| [docs/visual-direction.md](docs/visual-direction.md) | The design direction ("architecture revealed"): the opening sequence, the Selected Work slider and craftsmanship panels, typography, colour, imagery, motion, and why |
| [docs/content-inventory.md](docs/content-inventory.md) | Every source page and text block, and where it lives now (generated) |
| [docs/asset-manifest.md](docs/asset-manifest.md) | Every source image: origin, status, alt text, where it is used (generated) |
| [docs/source-issues.md](docs/source-issues.md) | Contradictions and gaps found in the source, unavailable assets, open integrations |
| [docs/redirects.md](docs/redirects.md) | URL mapping from the WordPress site |
| [docs/qa-report.md](docs/qa-report.md) | The checks that were run and their results |
| [docs/screenshots/](docs/screenshots/) | Screenshots of the final build at 1440 px and 390 px, the opening sequence frame by frame, `compare-*.jpg` before/after images against the first preview (kept in `screenshots/v1/`), `refine/`: before/after images for the refinement pass (hero at desktop and phone sizes, homepage rhythm, phone fixes), and `phones/`: the phone sliders, the split screen and "Talk to us", and (`fifth-*.jpg`) the shorter homepage introduction and the slider's "View more" card; `compare-selected-work-slider.jpg`: the desktop's Selected Work before and after it became one slider (sixth pass); `compare-home-intro.jpg`: the homepage introduction before and after it was recomposed around one photograph (eighth pass) |

## Quick start

Requirements: Node 20 or newer (built with Node 22) and npm. Python 3.10+ only for the content and QA scripts.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:4321. For a production-like build:

```bash
npm run build
```

```bash
npm run preview
```

`npm run check` type-checks the project (`astro check`).

## Configuration

All switches are environment variables read at build time; copy `.env.example` to `.env` for local use.
Nothing secret is needed.

| Variable | Default | Effect |
|---|---|---|
| `SITE_URL` | `https://ethosconstruction.co.uk` | Origin used for canonical links, Open Graph URLs, structured data and the sitemap. Set it to the preview host for a preview deployment. |
| `PUBLIC_INDEXING` | unset (= preview) | Unless `true`, every page carries `noindex, nofollow` and `robots.txt` disallows all crawling. |
| `PUBLIC_FORM_ENDPOINT` | unset (= demo mode) | URL that accepts a JSON `POST` of the form fields and returns 2xx on success. |
| `PUBLIC_TYPEKIT_KIT_ID` | unset | Adobe Fonts kit for Freight Sans Pro (the live kit is `vlt1eqo`; it must list the new domain). Unset: self-hosted Source Sans 3 is used. |

### Production switch (going live)

1. Set `SITE_URL=https://ethosconstruction.co.uk` and `PUBLIC_INDEXING=true`.
2. Set `PUBLIC_FORM_ENDPOINT` (see below) and send one real test enquiry *to an address you control*.
3. Review the policy texts flagged in [docs/source-issues.md](docs/source-issues.md) (cookies, analytics, consent).
4. Build, deploy, then check `/robots.txt` (should allow crawling and list the sitemap) and view source on
   any page (no `noindex` meta).
5. Deploy `public/_redirects` with the site (or translate it to your host's format) and submit
   `/sitemap-index.xml` in Google Search Console.

## Deployment

`npm run build` writes a fully static site to `dist/` (one `index.html` per URL, trailing slashes kept).
Any static host works:

- **Netlify / Cloudflare Pages:** build command `npm run build`, output directory `dist`. `public/_redirects`
  is read natively.
- **Vercel:** framework preset Astro; convert `_redirects` to `vercel.json` redirects.
- **Any web server:** upload `dist/`; serve `404.html` for missing paths; add the redirects from
  [docs/redirects.md](docs/redirects.md).

Set long cache lifetimes for `/_astro/*` (file names are content-hashed) and a short one for HTML.

## Enquiry forms

Two forms exist: the callback form at the foot of most pages (Name, Email, Contact Number, optional Message)
and the Contact page form (Name, Email, Telephone). Field names match the current Contact Form 7 forms
(`your-name`, `your-email`, `your-phone`, `your-message`), so either a WordPress endpoint or any form
service can receive them. With `PUBLIC_FORM_ENDPOINT` set, the browser sends:

```json
{ "your-name": "…", "your-email": "…", "your-phone": "…", "your-message": "…", "form": "callback", "page": "/about-us/" }
```

A hidden honeypot field (`website`) is included; discard submissions where it is filled. The forms validate
in the browser with specific, accessible messages, show a sending state, and report success only on a 2xx
response. Without JavaScript the form still posts to the endpoint, as ordinary form-encoded fields, so the endpoint should accept both.

## Editing content

Copy is kept apart from presentation, in JSON files shaped for a future CMS:

- `src/content/pages/*.json`: Home, About, Work, Construction, Joinery, Contact
- `src/content/projects/*.json`: one file per project (order, card label, text, sections, galleries, team, testimonial)
- `src/content/testimonials.json`, `src/content/site.json` (navigation, address, phone, email, social links)
- `src/content/policies/*.json`, `src/content/alt-text.json`

Inline formatting in content strings: `[label](href)`, `**bold**`, `_italic_`. Everything else is escaped.

These files were generated from the audit of the live site by `npm run content`
(`scripts/audit/build-content.py`, which reads `docs/source/`). Running it again overwrites hand edits, so
after launch edit the JSON (or a CMS) directly and treat the script as the record of the migration.

Images are referenced by their original WordPress filename and live in `src/assets/images/<group>/`.
To add one, put the file there and add its alt text to `src/content/alt-text.json` (the build fails if
alt text is missing, by design).

## Quality checks

With `npm run preview` running in another terminal (Playwright with Chromium must be available,
e.g. `npm i -g playwright && npx playwright install chromium`):

```bash
npm run qa:coverage
```

```bash
npm run qa:audit
```

```bash
npm run qa:interactions
```

```bash
npm run qa:intro
```

```bash
npm run qa:reveals
```

```bash
npm run qa:text-over-image
```

- `qa:coverage` checks that every source text block and image appears on its destination page (text
  shortened on request is listed as edited, with where its words went).
- `qa:audit` loads every page at 375, 390, 768, 1440 and 1920 px: console errors, failed requests, overflow,
  headings, images, text size, touch targets, skip link, internal links and anchors, and an axe-core scan.
- `qa:interactions` exercises the menu, header, craftsmanship panels (including the split screen on phones),
  the sliders (the homepage's Selected Work on desktop too: mouse dragging, buttons, keyboard), the "Talk to us" button and panel, the Work page's
  Gallery and Index views (state, `#index`, reload, Back, phones), project pages (Back, next/previous,
  view-transition names, "All photographs"), keyboard order, testimonials, image viewer (focus return),
  forms, the Contact layout, the Construction stage index and direct anchor links (landing below the header,
  shown at once), reduced motion, parallax rules and no-JavaScript behaviour, the homepage introduction, and
  that no page states a number of projects. It never submits a form and never follows a `tel:` or `mailto:` link.
- `qa:intro` checks the homepage opening sequence: first and repeat visits, skip (button, Escape, scroll),
  replay, reduced motion, a slow or failed hero image, direct links, no JavaScript, and phones at 375 and 390.
- `qa:reveals` checks image loading and reveals on a throttled connection: every frame opens onto a loaded
  photograph, nothing is left covered after fast scrolling, jumps or Back, nothing on an inner page is still
  waiting to appear at reading pace, after rapid scrolling either way or on arrival at an anchor (1440 and
  390), the next project is prefetched,
  and the desktop slider opens every frame it shows onto its photograph, with its counter in step, through
  rapid dragging, button presses and Back.
- `qa:text-over-image` measures the contrast of white type over each opening photograph that has type over it, the craftsmanship
  panels and the homepage slider's captions.
- `qa:shots` rewrites the review screenshots in `docs/screenshots/`, the opening-sequence sheet and the
  before/after comparisons.

The Python checks need Pillow for the image-based ones (`qa:text-over-image`, `qa:shots`).

Results are written to `qa-output/` (git-ignored). `npm run docs:generate` refreshes the generated documents.

## Project structure

```
src/
  pages/            routes (index, about-us, work, construction, joinery, contact, [policy], portfolio/[slug], 404, robots.txt)
  layouts/Base.astro  document shell: meta, fonts, structured data, header, callback, footer
  components/       Header, Footer, TalkToUs, InnerOpening, ChapterIndex, PageOpening (policies, 404), ProjectCard, Viewer, ...
  lib/curation.ts   which photographs sit with each part of a case study (the rest are in its full set)
  scripts/          intro (opening sequence), motion (apertures, line reveals, header state, parallax), lines, menu, viewer, forms,
                    rail (sliders: touch, mouse dragging, keyboard), craft (split screen on phones), talk ("Talk to us" button and panel)
  styles/global.css design tokens and base styles
  styles/inner.css  the inner pages' system: image roles, section tones, type steps (imported by inner pages only)
  content/          all copy and data (JSON)
  assets/images/    original photography and logos
public/             _redirects
scripts/audit/      source audit and migration scripts
scripts/qa/         QA scripts
docs/               deliverable documents; docs/source holds the raw audit data
source-assets/      source images not shipped (duplicates and variants), kept for reference
```
