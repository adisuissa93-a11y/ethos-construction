# Visual direction

## The idea

Ethos is a specialist main contractor whose case is made by finished buildings and the joinery inside them.
The redesign treats the site as an **architecture publication**: large, unhurried photographs; a serif voice
for headings and quotations; small capitals labels; fine rules; generous white space; and a grid that is
followed strictly enough that the deliberate departures from it register.

It keeps the identity the business already has rather than replacing it: the tree emblem and wordmark,
Playfair Display, the theme's near-black and greys, and the company's own photography. What changes is how
these are composed. The current site centres almost everything in a single column; the new one uses a
12-column grid with offset columns and asymmetric image pairs, so pages read as edited spreads.

Positioning references were Size Group and Knight Harwood (both quiet, photography-led contractor sites);
nothing was taken from them beyond that level of restraint.

## Typography

| Role | Face | Notes |
|---|---|---|
| Display and headings, standfirsts, quotations | Playfair Display (OFL), self-hosted variable font, weight 400 | As on the current site. Set large and light, tight tracking on display sizes, never bold. |
| Text, labels, interface | Freight Sans Pro where licensed (Adobe kit), otherwise Source Sans 3 (OFL), self-hosted | See below. |

- One display size only appears on the homepage headline and page titles (`--step-5`/`--step-4`, fluid).
- Labels are 13 px capitals with wide tracking, used for section names, metadata and navigation.
- Body text is 17 to 19 px with a 1.62 line height and a 38 rem measure. Nothing that is read is smaller than 16 px.
- The homepage headline keeps the exact source words in natural case and is set as three deliberate lines
  with the last line indented, like a magazine opener.

**Freight Sans.** The current theme asks for `freightsans`, but the site's Adobe kit (`vlt1eqo`) registers
the family as `freight-sans-pro`, so the live site's body text actually renders in the visitor's system font.
This build names `freight-sans-pro` first, so if the kit is enabled for the new domain
(`PUBLIC_TYPEKIT_KIT_ID`), Freight Sans is used as intended. Adobe kits serve only to listed domains, so for
the preview the self-hosted Source Sans 3 (similar proportions, open licence) is used. Both serif and sans
are self-hosted, Latin subset, preloaded, with `font-display: swap`.

## Colour

Only the palette the current site already uses (verified in the live theme CSS):

| Token | Value | Use |
|---|---|---|
| `--ink` | `#090909` | headings, links, the near-black sections (Values, testimonials, footer, project call to action) |
| `--heading` | `#343434` | secondary headings |
| `--body` | `#3d4547` | body text |
| `--muted` | `#5e6568` | metadata and captions (the body grey darkened slightly to pass AA contrast, 6.1:1) |
| `--grey-source` | `#94969b` | the source's secondary grey, kept for rules and non-text only (2.9:1 is too light for text) |
| `--paper-2` | `#f7f7f7` | the callback band and recruitment note |

No accent colour, gradient or tint was added: photography supplies the colour. The pages are mostly white,
with near-black used sparingly as punctuation (testimonials, values, the enquiry band, footer).

## Grid and composition

- 12 columns, gutters that scale from 20 to 72 px, content up to 1560 px wide.
- **Opening of each page:** title on the left, the source introduction on the right as a serif standfirst.
- **Selected work and Work:** cards of different sizes and proportions on an offset rhythm
  (wide, offset narrow, narrow, offset wide), titles and location/value always visible under the image.
- **Project pages:** full-bleed hero, then "Project info" with the source tagline and text in an offset
  column, then photographs as an editorial sequence (full plate, offset pair, inset plate, reversed pair),
  each photograph uncropped at its own proportions.
- **Construction and Joinery:** numbered sections alternate image left and right, with an unobtrusive
  section bar that sticks under the header on desktop and becomes a plain list on phones.
- **Mobile** is composed, not just stacked: the first project card runs edge to edge, the following cards
  alternate between left- and right-aligned 86 % widths, and long headings are sized so the homepage
  headline holds its three lines on a 390 px phone.

## Photography

- Only Ethos's own photographs, downloaded from the original uploads (not the CDN's recompressed copies),
  each kept with the project it belongs to. No stock, competitor or generated images.
- One strong still hero (Harford Manor at dusk) instead of a slider.
- Crops are art-directed with explicit focal points so buildings are not decapitated at any width;
  galleries show every photograph uncropped.
- The six 2022 portfolio entries have one image each, some of which look like styled or marketing
  imagery (see `source-issues.md`). They keep their associations but are not used as headline images.

## Motion

Quiet, architectural, never decorative. One easing curve throughout: `cubic-bezier(0.22, 1, 0.36, 1)`.

| Element | Behaviour | Timing |
|---|---|---|
| Opening headline and hero | lines rise 16 px and fade in, staggered; the hero image settles from 1.035 to 1 | 820 ms / 1.4 s |
| Content reveals | fade and rise 18 px as they enter the viewport, staggered by 80 ms | 650 ms |
| Image hover | scale to 1.025 within its frame | 620 ms |
| Links | underline draws from the left; arrows move 4 px | 220 ms |
| Header | compacts (logo scale 0.9, hairline) after scrolling; height never changes, so nothing shifts | 300 ms |
| Mobile menu | panel fades and drops 8 px; links stagger | 300 ms |
| Parallax | homepage hero and About plate drift by up to 3.5 % of the frame height | desktop with a fine pointer only |

Scrolling is native (no scroll hijacking). Everything is visible without JavaScript: the reveal styles are
applied only after the script has started and has marked what is already on screen. With
`prefers-reduced-motion: reduce`, all animation and smooth scrolling are switched off and parallax does not run.
Parallax never runs on touch devices.

## Interaction details

- Desktop navigation is always visible; the header stays at the top with a constant height.
- Testimonials: all six with full attribution, changed only by the visitor (buttons or arrow keys), never
  rotating on their own; without JavaScript they simply appear one after another.
- Project photographs open in a full-screen viewer with a count, keyboard and swipe navigation, focus kept
  inside and returned on close.
- Forms label every field, explain errors specifically, and tell the truth about what happened.
