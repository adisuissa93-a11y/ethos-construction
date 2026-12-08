# Visual direction (version 2: creative elevation)

This replaces the first preview's direction (an architecture publication: white pages, offset cards, quiet
fades). Screenshots of that version are kept in [`screenshots/v1/`](screenshots/v1/); the side-by-side images
`screenshots/compare-*.jpg` show the same screens before and after.

## The idea: architecture revealed

Ethos builds things that are seen through openings: windows, doorways, courtyards, the frame of a camera.
Version 2 makes that the language of the whole site. Photographs are **revealed through apertures** (a
vertical slit that widens, a frame that rises, a panel that slides open); pages **start in the dark**, like
arriving at a building at dusk, and alternate between near-black and white grounds; **scale changes** are
abrupt and deliberate (a headline at 9 rem beside a 13 px label); and compositions are **asymmetric**,
anchored to the left edge of a 12-column grid with large calm fields opposite.

Everything else stays the business's own: the tree emblem and wordmark, Playfair Display, the theme's
near-black and greys, every word of copy, and only Ethos photography.

## Three signature moments

### 1. The opening sequence (homepage, first homepage view of a session)

A short directed sequence that ends exactly in the finished hero. Times are from navigation:

| Time | What happens |
|---|---|
| 0–400 ms | Identity: the white logo on the near-black stage; a hairline frame draws itself around the centre. Pure CSS, so it appears with the first paint. |
| 400–1080 ms | A narrow vertical slit opens in the frame onto the hero photograph; two side panels then open onto the adjacent parts of the **same** photograph, aligned in one coordinate space (a triptych seen through mullions). The photograph drifts from 1.10 to 1.06. |
| 1080–1800 ms | The slit grows into the whole screen while the frame's hairlines withdraw to its edges; the photograph settles from 1.06 to 1.00; the centred logo crossfades into the header logo. |
| 1500–2350 ms | The headline rises line by line behind masks; navigation, the project credit, the rule and "View our work" arrive. |

- **Skip intro** is visible from the first frame. Escape, scrolling, a click, a key press or moving focus into
  the page also skip. Skipping lands immediately in the finished hero.
- It plays once per browser session, on the first homepage view (inner pages always open directly and do not
  use it up). Back never restarts it. **Replay introduction** in the footer plays it again, for presenting.
- Reduced motion: it never plays; the hero is simply there.
- It fails open independently of the animation code: if the script has not taken over within 1.8 s, if the
  photograph is not ready within about 1.6 s (slow or failed), or if anything still holds the page at 7 s,
  the finished page is shown. Without JavaScript the overlay is never displayed.
- No audio, no loading counter, no "Enter" button.

### 2. The project showcase (homepage)

Three projects on a sticky stage (250 vh of ordinary scrolling; the page is never hijacked). As the reader
scrolls, each next photograph opens from a central slit over the previous one, which dims and recedes
slightly. Title, location, value, "01 / 03" and "View project" change with the photograph behind line masks;
the index (01–03) shows where you are, and its buttons scroll to each project. Only the active project's text
is reachable by keyboard (the others are inert) and the photographs are not separate tab stops, so each
project is one link. On phones, on small or short windows and with reduced motion, the stage becomes a simple
vertical sequence.

The other three selected projects follow as one wide and two intimate plates, then the link to all twelve.

### 3. Construction and Joinery panels (homepage)

Two tall photographic panels on near-black. On hover or keyboard focus (desktop, fine pointer) the active
panel widens from 50/50 to 60/40 and its photograph settles inside the frame; the service text sits below in
fixed columns, so nothing reflows while the panels move. On touch screens they are two full-width
compositions, each followed by its text. The St James Interiors copy is unchanged.

## Typography

| Role | Face | Size |
|---|---|---|
| Homepage headline | Playfair Display 400 | three fixed lines; `max(2.5rem, min(0.8rem + 5.6vw, 12.4vh, 8.25rem))`, line height 1 (phones: sized to the column, at most 3.4 rem, line height 1.04) |
| Page titles, project names, closing statements | Playfair Display 400 | `--display-l`/`--display-xl`, up to about 11.5 rem on Work |
| Section statements, standfirsts | Playfair Display 400 | `--step-4` / `--step-3` |
| Body | Freight Sans Pro where licensed, otherwise Source Sans 3 | 17–19 px, 1.62 line height |
| Labels, navigation, metadata | the same sans, capitals | 13 px, 0.14–0.18 em tracking |

Display type is set tight (−0.022 to −0.03 em) and never bold. Large headings rise line by line behind masks
when they enter; the original markup is restored once the motion has finished, so assistive technology and
copy-and-paste see the plain heading. (Freight Sans: see the note in the README; the Adobe kit serves only to
listed domains, so the preview uses the self-hosted Source Sans 3.)

## Colour and tone

The palette is still the one the current site uses; what changes is how much near-black there is.

| Token | Value | Use |
|---|---|---|
| `--ink` | `#090909` | page openings, the header band, dark chapters, the enquiry block, the footer |
| `--on-dark` / `--on-dark-muted` | `#f4f4f4` / `#a9adaf` | text on near-black (the muted grey is 8.6:1) |
| `--paper` / `--paper-2` | `#ffffff` / `#f4f4f2` | reading sections; stone bands (testimonials, recruitment, the project call to action) |
| `--body`, `--muted` | `#3d4547`, `#5e6568` | text on white (muted 6.1:1) |

Pages alternate tone and density on purpose: dark photographic opening, white reading, dark chapter, stone
quotation, dark close. The header is white over every opening and becomes a solid near-black band as soon as
the page's headline would pass under it.

**Type over photographs** is always white (`--on-dark`), never the muted grey, which only holds on solid
near-black. Each opening carries a shade built from three soft gradients (a short one under the header, a
wash behind the title column, a longer one rising from the foot) so that every word set over a photograph
meets WCAG contrast (3:1 for display type, 4.5:1 for small text) against the brighter parts of the image
behind it. This is measured, not judged by eye: `npm run qa:text-over-image` checks 154 regions across all
16 openings at desktop and phone sizes. That measurement is why the project breadcrumb sits just above the
title rather than at the top of the photograph, where it fell on open sky.

## Page by page

- **Home:** opening sequence and full-viewport hero; a white introduction with one detail photograph; the
  showcase; three further plates; the Construction/Joinery panels; testimonials at a large serif scale with a
  vertical mask between quotes (full quotes, changed only by the visitor); the enquiry as a closing statement
  beside the logo on thin rules.
- **Work:** a dark opening with the title at its largest scale and an **index** of all twelve projects (one
  ruled line each: number, name, location, value) for fast browsing. On large screens a fixed frame beside it
  opens onto the project under the pointer or keyboard focus (it changes only when a different line is
  entered; no pointer tracking). Then every project again as large plates in varied proportions.
- **Project pages:** an immersive full-viewport opening (in browsers with cross-document view transitions, the
  photograph you clicked grows into it); breadcrumb and position ("02 / 12") directly above the name; the name at display scale with
  the place in italics; value and architect on a rule; the story on white; photographs as an edited sequence
  (full-bleed plates, offset pairs, inset plates) opening as apertures; a dark chapter for the source's
  numbered sections and the remaining photographs; testimonial; project team; the source's "Talk to us / About
  your project" as a closing line; and a full-bleed **next project** passage with the previous project and all
  projects beneath it.
- **About:** photographic opening, standfirst, the family history in the director's words, Values on
  near-black, wide and inset photographs between, Ethos, and an explore list. There are no team portraits, so
  the human side is carried by the family story itself, set large, not by invented imagery.
- **Construction and Joinery:** photographic openings; the numbered services as tall photographic panels that
  alternate side and ground (white, near-black), each with a drawn rule and a masked heading; the sticky
  section bar; the external St James Interiors link.
- **Contact:** one continuous dark composition: title, the source introduction as a standfirst, the form beside
  the address and direct lines on thin rules; the recruitment note on stone.
- **Policies and 404:** dark typographic openings; policy text on white.

## Photography and art direction

- Only Ethos's own photographs. The hero is the dusk photograph of Harford Manor, now at full viewport and
  cropped to the facade (focal point 50% 64%; 44% 50% on phones). The alternatives were reviewed: it is the
  only image with a dark, even sky for the white logo and navigation and a dark foreground for the headline,
  without heavy overlays. A second, detail photograph in the hero was tried and removed because it covered the
  roofline.
- The showcase uses wider exteriors of the same projects where the listing photograph is a tight crop
  (Victor Wharf: Clink-03; Kingstown Street: Kingstown-10; Newspaper House: Newspaper-07). The listing
  photographs remain on the Work page and the project pages. These are recorded as art-direction exceptions in
  `scripts/qa/content-coverage.py`.
- Darkening is local: a low gradient where text sits and a faint wash at the top for the header, never a flat
  grey veil over the architecture.

## Motion system

One module (`src/scripts/motion.ts`) and four primitives shared by every page, the opening sequence
(`intro.ts`) and the showcase (`showcase.ts`):

| Primitive | Behaviour | Timing |
|---|---|---|
| `data-aperture` | a frame opens from a central slit (or rises, or slides from the side); the photograph settles from 1.08 to 1 inside it | frame 750 ms, `cubic-bezier(0.25, 0.35, 0.1, 1)`: half open at about 190 ms, visually settled by about 450 ms; photograph 1300 ms |
| `data-lines` | words are grouped into lines that rise behind masks, 70 ms apart | 820 ms, `cubic-bezier(0.22, 1, 0.36, 1)` |
| `data-rule` | hairlines draw from the left | 1000 ms |
| `data-reveal` | body copy fades in (opacity only, no movement) | 700 ms |

Items in one group are staggered by 70 ms. A frame opens only once its photograph has loaded (or after
450 ms at most, so a slow image never holds the page closed), so it never opens onto an empty dark panel.

Micro-interactions: arrow shafts extend on hover; photographs move inside their frames (never the frames);
underlines draw from the left. Parallax is limited to ±3.5% of a frame, desktop with a fine pointer only.
Scrolling is always native. Animations use transforms, opacity and clip-path only, never layout properties,
so nothing shifts (CLS 0 measured, including during the opening sequence).

Fail-safes: hidden states exist only while `html.js` is set and `html.no-reveal` is not; if the motion script
has not started within 3 s, `no-reveal` shows everything. With `prefers-reduced-motion: reduce` there are no
reveals, no sequence, no sticky stage, no parallax and no view transitions.

### Loading ahead of the reader

Photographs inside a closed frame have no visible area, so the browser's own lazy loading would not fetch them
until the frame opened. The motion module therefore loads them itself, a little ahead of the reader:

- Any image in a frame, or in a section marked `data-preload-group` (the homepage showcase, whose three
  stages sit on top of each other), is switched to eager loading when it comes within about 1.2 screen
  heights of the viewport.
- The next-project passage on a case study is marked `data-preload="idle"`: its photograph is fetched when
  the page is idle, so the following project opens at once. Gallery photographs further down are not all
  fetched up front.
- Anything the reader has scrolled past, jumped over (End key, a fast fling, an anchor link) or returned to
  with Back is shown in its finished state at once, without animating, so nothing is ever left covered
  behind the reader.

## Refinement pass (pacing, images, phones)

A third pass kept the direction above and adjusted proportions rather than adding anything:

- **Hero headline** reduced by about 10–15% on desktop and fixed to three deliberate lines ("Creating impact
  and / building quality, / from start to finish"). It is capped by both width and height, so on a short
  laptop (1280×720, 1366×768) the headline, the Harford Manor credit and "View our work" all sit in the first
  screen with the roofline clear. Phones have their own setting, sized so the longest line fills the column.
- **Rhythm:** the largest homepage gaps were cut by roughly 15–35%, each judged on its own (hero to
  introduction, introduction to the showcase, the plates after the showcase, the craftsmanship section); the
  introduction's label now sits with its heading. The dark showcase keeps its own generous lead-in. The
  measurements are in the QA report, section 10.
- **Phones:** the introduction heading no longer breaks "London-based" across lines; the enquiry form sits
  below its heading on phones and tablets; the Contact page no longer stacks two section paddings on its
  dark ground.

## Navigation

- Fixed header: white logo, navigation and a framed Contact over each opening; a solid near-black band after.
- Mobile menu: a full-screen near-black panel that opens and closes like a blind, with numbered serif links
  rising behind masks and contact details beneath. Escape and the toggle close it, focus stays inside and
  returns to the toggle, and the page behind cannot scroll. Without JavaScript the toggle is replaced by a
  link to the footer navigation.
