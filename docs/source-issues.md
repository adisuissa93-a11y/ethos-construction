# Source issues, missing assets and open integrations

This is the list of things found during the audit that this preview **did not silently fix**. Where the
source contradicts itself, both statements are still published exactly as the source has them; they are
flagged here for Ethos to decide. Nothing on this list was invented, softened or "corrected" in the build.

Each item says where it appears, what the conflict is, what the preview does, and what decision is needed.
Paths are destination URLs; the source URL is the same unless [docs/redirects.md](redirects.md) says otherwise.

---

## 1. Contradictions in the copy

### 1.1 When the company was founded

| Where | Source text (verbatim) |
|---|---|
| `/about-us/` | "In 2009, Pritesh Lad established Ethos Construction to continue his grandfather and father’s legacy in the construction industry." |
| `/about-us/` | "…his father Dhan who had founded his construction business in the 1970s." / "We are a third-generation construction business…" |
| `/joinery/` | "Since Ethos Construction was founded in the 1990s, joinery has been one of our strengths…" |
| `/construction/` | "Our project managers have been with the company for over 20 years." |

The 2009 founding date conflicts with "founded in the 1990s", and "over 20 years" with the company is
not possible from a 2009 start unless it counts the earlier family business. **Preview:** all three
statements kept verbatim. No founding year appears anywhere else in the design (no "Est." line, no
structured-data `foundingDate`). **Decision needed:** which date is correct, and whether the Joinery and
Construction sentences refer to Ethos itself or to the family business.

**Inner-page pass (seventh):** the About page now shows the family history as a short sequence
(`src/pages/about-us.astro`, `lineage`). It uses only dates the source gives, each beside the source's own
words: Vithal (grandfather, no date in the source, so none shown), Dhan (father, "founded his construction
business in the 1970s"), Pritesh Lad ("In 2009 … established Ethos Construction") and St James Interiors
("In 2018, our joinery division was established as a separate business", from the Joinery page). The
sequence follows the About page's 2009; it does **not** resolve the conflict with the Joinery page's
"founded in the 1990s", which is still shown verbatim on `/joinery/`. If Ethos confirms a different date,
change the `lineage` entry and the source sentence together.

### 1.2 Project locations

| Project | Work listing card | Project page heading | Other source text |
|---|---|---|---|
| Station House | "Station House £912k" (project name used in the location slot) | "Station House, Muswell Hill, London"; page H2 "Muswell Hill £912k" | intro: "…in Muswell Hill…" |
| Kingstown Street | "Regent's Park £1m" | "Kingstown Street, Regents Park, London" (no apostrophe) | intro and meta description: Primrose Hill, NW1 |
| Victor Wharf | "London Bridge £3.6m" | "Victor Wharf, Clink Street, London" | intro: "situated on London’s historic Southbank" |
| Harford Manor | "Windsor £8m" | "Harford Manor, Holyport, Berkshire" | intro: "a handful of miles from Ascot and Windsor" |
| Newspaper House | "London Bridge £4.5m" | "Newspaper House, Southwark, London" | (consistent, different granularity) |

**Preview:** the Work cards show the source card labels; project pages show the source heading as
"name, place" and the card label as the value line, exactly as published. The Station House card therefore
still reads "Station House" where every other card names a place. **Decision needed:** one location per
project (the Station House card is the only clear error; the others are naming-level differences).

### 1.3 Names that differ between copy and image files

- **Preston Waye** (copy, page title, URL) vs **Preston-Way**-2560px-Ethos-Construction.jpg (file name and
  source alt text). The copy spelling is used everywhere a reader sees it.
- **Ruislip Library** (copy, URL) vs **South-Ruislip**-Library-2560px-Ethos-Construction.jpg.

File names were kept so the asset manifest can be traced back to WordPress; rename them if wanted.

### 1.4 Contract values

Work cards write values in lower case ("£8m", "£12.4m"); the project pages' team lists write
"VALUE £8M", "VALUE £12.4M". **Preview:** the facts line under each project title uses the card value; the
"Project team" list uses the page value (prefix removed, figure unchanged). Both are the source's own
spelling. Choose one style.

---

## 2. Typing errors kept verbatim

The brief asked for the copy to be preserved, so these were not corrected. Suggested corrections, for
Ethos to approve:

| Where | Source | Suggested |
|---|---|---|
| `/portfolio/kingstown-street/` | "extended onto a **slither** of garden space" | sliver |
| `/portfolio/victor-wharf/` | "…and **compliment** the local wharf architecture" | complement |
| `/portfolio/harford-manor/` | "To **compliment** the bold architecture of the house…" | complement |
| `/construction/` | "Each construction project is **lead** by a site manager" | led |
| `/joinery/` | "to confirm if joinery **can built** in one piece" | can be built |
| `/joinery/` | "staircases, **paneling**, architectural…" | panelling (UK spelling, as used elsewhere) |
| `/portfolio/station-house/` | "with a **contact** value of £912k" | contract |
| `/portfolio/kingstown-street/` | "Regents Park" | Regent's Park (as on the Work card) |

"focussed" in the Acorn testimonial is an accepted British spelling and is a quotation; it is not listed as
an error.

---

## 3. Photography questions

### 3.1 The seven projects added in 2022

Lant Street, Long Lane, Old Police Station, Preston Waye, Regency Street, Ruislip Library and Station
House each have **one** photograph, two to three sentences of copy, no sections, no project team and no
testimonial, and their page H2 repeats the card label. Several of the photographs are styled interiors
(a bedroom, a bathroom vanity, a living room, an interior detail) rather than views of the building:

- **Regency Street** (Westminster): the living room looks out on Tower Bridge, which is unusual for a
  Westminster address.
- **Preston Waye, Long Lane, Lant Street, Ruislip Library**: interior shots with no identifying exterior.

The audit found nothing to say these are not Ethos's own images, and the build uses them exactly as the
source associates them. **Decision needed:** confirm each photograph shows the named project and that
Ethos holds the rights; supply more images (ideally an exterior for each) if the pages are to match the
richer project pages. The preview's project template handles a single image gracefully, but these pages are
visibly thinner than the others.

### 3.2 Reused and art-directed images

- The **Health & Safety** section on `/construction/` uses a Victor Wharf photograph
  (Ethos-Construction-Clink-03.jpg). The source served it under a second file name, Clink-15, which is
  pixel-identical; only one copy ships.
- **Victor Wharf's Work card** uses Clink-12, which is also the **Quality** image on `/construction/`.
  Two places in the preview use a different Victor Wharf photograph from the same project to avoid showing
  the same frame twice on one screen: the homepage (Clink-03) and the Construction page's "Selected
  work" card (Clink-06). Both are in `src/pages/index.astro` and `src/pages/construction.astro` and can be
  reverted in one line each. The Work listing and the project page are unchanged.
- **The homepage's Selected Work slider** shows each project in a tall frame (it began as a wide,
  full-height stage for three projects; since the sixth pass all six are in one slider at every width). Two
  of the source's card photographs are tight crops that do not survive that format, so the slider uses
  another photograph of the same project: **Kingstown Street** shows Kingstown-10 (the whole
  facade) instead of Kingstown-05, and **Newspaper House** shows Newspaper-07 (the balconies with the Shard)
  instead of Newspaper-09. The source photographs remain on `/work/` and on each project page.
- **The homepage introduction** (eighth pass) sets one photograph into its statement: the library at
  Harford Manor (Harford-14), dark walnut shelving that stays recognisable at the size of a word. It
  replaces the two Newspaper House photographs that sat there before (Newspaper-09, the building on its
  street corner, and Newspaper-04, its timber wall), which lost their subject when reduced to a thin strip.
  Newspaper-09 therefore no longer appears on the homepage; it remains on `/construction/`, `/work/` and
  the Newspaper House page. The three homepage exceptions (Victor Wharf, Kingstown Street and Newspaper
  House) are recorded, with these reasons, in `scripts/qa/content-coverage.py`; each is one line in
  `src/pages/index.astro`.
- **Every caption names the project it shows.** Each slide of the homepage slider is one link holding its
  own photograph, name, place and value, and the QA scripts check that every Work plate and project opening
  carries its own project's name.
- No photograph was cropped destructively. Crops in the layout are CSS `object-fit` with a set focal point;
  the full frame opens in the image viewer.

### 3.3 Ruislip Library thumbnail: client asset request

The Ruislip Library card on the homepage (the compact project list) and on `/work/` shows a styled interior
detail: a person arranging flowers in a vase. It does not show the library building. The refinement pass
checked where it comes from:

- The source site has **one** photograph for this project. It is served under three file names: the
  2560 px original (`South-Ruislip-Library-2560px-Ethos-Construction.jpg`), a tighter crop used as the
  source's Home and Work card (`Ethos-projects-SR-01.jpg`) and a darkened copy used as a call-to-action
  background (`South-Ruislip-Library-cta-Ethos-Construction.jpg`). All three are the same frame.
- No other Ruislip Library image is referenced anywhere on the source site: the audit catalogued every
  image its pages use (`docs/asset-manifest.md`), and these three files are the only ones for this project.

The thumbnail is therefore **kept**, with a focal point that keeps the subject in frame. Using a photograph
of another project, a stock image or a generated building was ruled out. **Request to Ethos:** supply one or
more verified photographs of the completed library (ideally an exterior, or a recognisable interior such as
the main reading room) for the card and the project page. Swapping the image is a one-line change in
`src/content/projects/ruislip-library.json` (`cardImage`, `hero`, `gallery`) and `src/pages/index.astro`.

---

## 4. Policies and legal text

These are reproduced word for word. They need review before launch because the preview does not do what
some of them describe.

- **Cookie policy** describes Google Analytics cookies and says that using the site implies consent. The
  preview sets **no cookies** and loads **no analytics**, and the source's cookie banner was removed. If
  analytics are reinstated, UK rules (PECR/UK GDPR) generally require consent *before* non-essential
  cookies are set, which implied consent does not provide. Either rewrite the policy to describe a
  cookie-free site, or add a consent mechanism together with the analytics. The policy pages carry a short
  note in preview builds saying the text is unchanged and that this preview sets no cookies; the note
  disappears when `PUBLIC_INDEXING=true`.
- **Privacy policy** lists 83 High Street, Chesham, Buckinghamshire HP5 1DE (presumably the registered
  office), while the site's trading address is Vithal House, 35 Gorst Road, Park Royal, London NW10 6LA. Both
  are kept. The policy does not mention a third-party form processor; update it if one is chosen for the
  enquiry forms (section 6.1).
- The cookie policy names the company as **"Ethos Construction London Ltd"**; the rest of the site says
  "Ethos Construction". The site shows no company number or place of registration. UK company websites are
  normally expected to show the registered name, number, place of registration and registered office;
  confirm with the company secretary and add them to the footer if needed. They were not added here because
  they are not published on the source.
- The **Disclaimer** page's meta description on the source was the single word "Disclaimer"; the preview
  uses the page's first sentence. This is the only meta description that was rewritten.
- The footer still reads **"© 2023 Ethos Construction"**, as on the source.
- The privacy policy's phone link uses the national format (`tel:02089611342`); kept as published. The rest
  of the site uses the international `tel:+442089611342`.

---

## 5. Source features removed or replaced

| Source feature | Preview | Reason |
|---|---|---|
| Shopping bag/cart icon in the header | removed | no shop exists; the cart was empty and unused |
| Empty social icons (no link target) | removed | only Instagram has a real profile link; it is kept |
| Embedded Google Map on Contact | "Open in Google Maps" link | no third-party embeds; no cookies before consent |
| Cookie consent banner | removed | the preview sets no cookies (see 4) |
| Scroll-to-top button with the black tree emblem (Ethos-2.png) | removed | native scrolling and the header suffice; the file is kept in `source-assets/unused-variants/brand/` |
| Second enquiry form at the foot of the Contact page | not shown on Contact | it duplicated the main form on the same page; it still appears on every other page |
| WordPress category, tag, author, feed and sitemap URLs | redirected | see [redirects.md](redirects.md) |

The tree emblem and wordmark themselves are unchanged (original PNG files, no redraw).

---

## 6. Integrations still to set up

### 6.1 Enquiry forms (not connected)

The source forms are Contact Form 7. There is no delivery endpoint in this static build, so both forms run
in **demo mode**: they validate, then say plainly that nothing was sent and give the phone number and email
address. **No test enquiry was sent to Ethos.** To connect: set `PUBLIC_FORM_ENDPOINT` (any service that
accepts a JSON POST and returns 2xx). See the README section "Enquiry forms" for the payload, the honeypot
field, and the no-JavaScript fallback. The source's "Request a Call Back" form has an optional message field;
the Contact page form does not; both are reproduced as published.

### 6.2 Fonts

- **Playfair Display** (headings) is self-hosted from the open-source release; same family as the source.
- **Freight Sans** (body): the source theme asks for the family `freightsans`, but the Adobe Fonts kit it
  loads (`vlt1eqo`) registers `freight-sans-pro`, so on the live site the body text falls back to the
  visitor's system font. The licence belongs to Ethos's Adobe account and cannot be used from here. The
  preview uses **Source Sans 3** (open licence, similar proportions) and switches to Freight Sans Pro
  automatically when `PUBLIC_TYPEKIT_KIT_ID` is set and the kit lists the new domain.

### 6.3 Analytics

None installed, by instruction. If wanted, choose a tool and a consent approach together (section 4).

### 6.4 Instagram

Linked from the Work page and footer; no feed embed (no third-party embeds).

### 6.5 Hosting, redirects and the production switch

Not deployed. `public/_redirects` is in Netlify/Cloudflare format; other hosts need translating
([redirects.md](redirects.md)). Going live needs `SITE_URL` and `PUBLIC_INDEXING=true` (README,
"Production switch"). **Nothing has been published over the existing site.**

### 6.6 External links not verified

The 17 outbound links (architects, engineers and consultants in the project credits, Acorn Property
Group, St James Interiors, an Asian Wealth Magazine article on the About page, Instagram, Google Maps, and
the ICO and Google Analytics pages linked from the policies) are reproduced exactly but could not be checked
from the build environment, whose network policy blocked requests to those hosts. Four credit links use plain `http://`
(kkmarchitects, gdcpartnership, nigelray, orbellassociates); they are kept as published. Check them all
once before launch.

---

## 7. Assets that do not exist on the source

The design was built without these, and nothing was made up to fill the gap:

- **Portraits**: none of Pritesh Lad or the team. The About page's director section is typographic.
- **Accreditations, memberships, client logos, awards**: none are published, so none are shown, and no
  such claims appear in the copy or structured data.
- **Completion dates**: some projects state a year in their copy; there is no structured date field, so the
  design shows no date column.
- **Higher-resolution originals**: the largest source files are 2560 px wide; the build's largest
  rendition is 2400 px. Images were taken from the WordPress uploads originals, not resized CDN copies.
- **Freight Sans licence** (6.2).

Structured data on every page is limited to verified facts: name, URL, logo, email, telephone, trading
address and the Instagram profile (`GeneralContractor`), plus breadcrumbs on inner pages. No reviews or
ratings markup, even though testimonials are shown.

---

## 8. Decisions for Ethos, in one list

1. Founding date: 2009 or the 1990s, and the meaning of "over 20 years" (1.1).
2. Station House card location; one place name per project (1.2).
3. Approve the spelling corrections (2).
4. Confirm the rights and project association of the seven single-image project photographs (3.1); supply
   more images if available. **Priority: a representative photograph of Ruislip Library**, whose only
   image is an interior detail with a person and flowers (3.3).
5. Keep or revert the homepage and Construction art-direction swaps (3.2).
6. Rewrite or confirm the cookie policy; decide on analytics and consent (4, 6.3).
7. Confirm the registered company details for the footer (4).
8. Choose a form endpoint and update the privacy policy to match (6.1).
9. Add the new domain to the Adobe Fonts kit, or keep Source Sans 3 (6.2).
10. Pick a host and approve the go-live switch (6.5).
