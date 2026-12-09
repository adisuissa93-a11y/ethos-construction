# Content inventory: source to destination

Every public page of ethosconstruction.co.uk (from its sitemaps), what it contained, and where that
content lives in this build. The block lists are generated from `docs/source/source-inventory.json`
(the audit of the live HTML) and checked against the built pages by `scripts/qa/content-coverage.py`.
Read this with the notes on wording and presentation changes at the top of the file.

## How content was carried over

- **Wording is unchanged.** Copy was extracted programmatically (`scripts/audit/build-content.py`) by
  matching unique opening words in the audited source, so every paragraph is the source text itself.
  Spelling and grammar slips in the source are kept and listed in `docs/source-issues.md`.
- **Typographic normalisation only:** non-breaking spaces became ordinary spaces; WordPress absolute links
  to the site became root-relative; labels the source typed in capitals (e.g. "PRITESH LAD, DIRECTOR",
  "VISIT THE ST JAMES INTERIORS WEBSITE", the Waterloo Road section headings) are stored in natural case
  and set in capitals by CSS where the design calls for it; "Role: Name" credit lines became a definition
  list (role / name); "VALUE £1m" became the label "Value" with the amount.
- **Headings:** each page has one H1 (the source pages had duplicate H1s for mobile/desktop). Project
  section headings (source H6) are now H2s; no heading was invented. The homepage H1 keeps the exact
  words "Creating impact and building quality, from start to finish", set on three lines.
- **Titles and meta descriptions** are the source values, except the Disclaimer page, whose source
  description was the single word "Disclaimer"; it now uses the opening of the policy text.
- **Removed (not content):** the empty shopping-bag/cart panel, the cookie banner that treated browsing
  as consent, the Google Map embed (replaced with an "Open in Google Maps" link), social icons with empty
  links, the scroll-to-top emblem, duplicate mobile copies of headings, and the WordPress spam honeypot
  label ("Δ").
- **Added interface wording** (navigation, not claims): "Selected work", "All projects",
  "Construction and joinery", "Explore", "More projects", "Project info"/"Project team" (source labels in
  natural case), "View all images (n)", "Open in Google Maps", "Policies", form validation messages, the
  preview notes on forms and policies, and the 404 page. The second design pass added: "Skip intro",
  "Replay introduction", "Index" (Work page), "View project", "Next project" / "Previous", the accessible name "Working with us" on the Contact page's recruitment note, and
  the section numbers ("01", "02"…). The project pages' closing band ("Talk to us / About your project. /
  Get in touch") is the source's own call to action, re-set. The fourth pass added "Talk to us" (the same
  source wording) and slider controls; the fifth added "View more" (the slider's closing card) and "More
  about us"; the sixth added none (the desktop's Selected Work became the phone's slider, and the stage's
  "01 / 03" counter and index went with it). The seventh pass (inner pages) added: "Gallery" / "Index" (Work
  view buttons), "On this page" (the Construction stage index), "All photographs (n)", "View full screen",
  "Photographs" (a project fact label), "Enquiry form", "In our projects" (Joinery), "Sister company" (the
  source's own words for St James Interiors), "Selected work" (Construction), and on About the relation
  words "Grandfather", "Father", "Director" beside the names, as the source states them. The Work page has
  no project numbers (they would state a count). None of these states a fact about Ethos.
- **No project count (fifth pass, on request):** the site no longer says how many projects there are:
  "All 12 projects" became "All projects", the slider's closing card says "View more", and the "03 / 12"
  positions on project pages, the "12 projects" count and the 01–12 numbers on the Work page were removed.
- **Shortened on request (fifth pass):** the homepage introduction's two paragraphs (about 110 words)
  became one statement and three facts, every phrase lifted word for word from those paragraphs and the
  source heading (`scripts/audit/build-content.py`, `phrase()`): "Good design and quality construction
  enriches lives." / "London-based specialist main contractor" / "Prime residential and residential-led
  mixed-use projects" / "Three generations of construction expertise". Nothing was added. The rest of the
  two paragraphs is no longer on the site; the coverage check lists them as edited (below).

## Page map

| Source URL | Destination | Built from |
|---|---|---|
| https://ethosconstruction.co.uk/ | `/` | src/pages/index.astro ← src/content/pages/home.json, testimonials.json, projects/*.json |
| https://ethosconstruction.co.uk/about-us/ | `/about-us/` | src/pages/about-us.astro ← src/content/pages/about.json |
| https://ethosconstruction.co.uk/work/ | `/work/` | src/pages/work.astro ← src/content/pages/work.json, projects/*.json |
| https://ethosconstruction.co.uk/construction/ | `/construction/` | src/pages/construction.astro ← src/content/pages/construction.json |
| https://ethosconstruction.co.uk/joinery/ | `/joinery/` | src/pages/joinery.astro ← src/content/pages/joinery.json |
| https://ethosconstruction.co.uk/contact/ | `/contact/` | src/pages/contact.astro ← src/content/pages/contact.json, site.json |
| https://ethosconstruction.co.uk/privacy-policy/ | `/privacy-policy/` | src/pages/[policy].astro ← src/content/policies/privacy-policy.json |
| https://ethosconstruction.co.uk/cookie-policy/ | `/cookie-policy/` | src/pages/[policy].astro ← src/content/policies/cookie-policy.json |
| https://ethosconstruction.co.uk/disclaimer-policy/ | `/disclaimer-policy/` | src/pages/[policy].astro ← src/content/policies/disclaimer-policy.json |
| https://ethosconstruction.co.uk/portfolio/preston-waye/ | `/portfolio/preston-waye/` | src/pages/portfolio/[slug].astro ← src/content/projects/preston-waye.json |
| https://ethosconstruction.co.uk/portfolio/old-police-station/ | `/portfolio/old-police-station/` | src/pages/portfolio/[slug].astro ← src/content/projects/old-police-station.json |
| https://ethosconstruction.co.uk/portfolio/long-lane/ | `/portfolio/long-lane/` | src/pages/portfolio/[slug].astro ← src/content/projects/long-lane.json |
| https://ethosconstruction.co.uk/portfolio/harford-manor/ | `/portfolio/harford-manor/` | src/pages/portfolio/[slug].astro ← src/content/projects/harford-manor.json |
| https://ethosconstruction.co.uk/portfolio/newspaper-house/ | `/portfolio/newspaper-house/` | src/pages/portfolio/[slug].astro ← src/content/projects/newspaper-house.json |
| https://ethosconstruction.co.uk/portfolio/kingstown-street/ | `/portfolio/kingstown-street/` | src/pages/portfolio/[slug].astro ← src/content/projects/kingstown-street.json |
| https://ethosconstruction.co.uk/portfolio/waterloo-road/ | `/portfolio/waterloo-road/` | src/pages/portfolio/[slug].astro ← src/content/projects/waterloo-road.json |
| https://ethosconstruction.co.uk/portfolio/victor-wharf/ | `/portfolio/victor-wharf/` | src/pages/portfolio/[slug].astro ← src/content/projects/victor-wharf.json |
| https://ethosconstruction.co.uk/portfolio/ruislip-library/ | `/portfolio/ruislip-library/` | src/pages/portfolio/[slug].astro ← src/content/projects/ruislip-library.json |
| https://ethosconstruction.co.uk/portfolio/lant-street/ | `/portfolio/lant-street/` | src/pages/portfolio/[slug].astro ← src/content/projects/lant-street.json |
| https://ethosconstruction.co.uk/portfolio/regency-street/ | `/portfolio/regency-street/` | src/pages/portfolio/[slug].astro ← src/content/projects/regency-street.json |
| https://ethosconstruction.co.uk/portfolio/station-house/ | `/portfolio/station-house/` | src/pages/portfolio/[slug].astro ← src/content/projects/station-house.json |

Also mapped (no page of their own): `/portfolio-category/*` (one per project) and WordPress feeds/sitemaps, see `docs/redirects.md`.

## /

- Source: https://ethosconstruction.co.uk/
- Title: Ethos Construction \| London and the Home Counties, UK
- Description: Ethos Construction is a specialist main contractor delivering prime residential projects in and around London and the Home Counties
- Coverage: 23 text blocks found on the built page, 0 missing, 2 shortened on request

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Creating impact and building quality, | present |
| h1 | from start to finish | present |
| h6 | **ETHOS CONSTRUCTION** | present |
| h3 | **London-based specialist main contractor** | present |
| p | At Ethos Construction, we believe good design and quality construction enriches lives and adds substantial lon… | edited: Homepage introduction shortened on request: now the statement "Good design and quality construction enriches lives." (this paragraph's words) |
| p | We are a specialist main contractor delivering prime residential and residential-led mixed-use projects in and… | edited: Homepage introduction shortened on request: now three facts in this paragraph's words ("Prime residential and residential-led mixed-use projects", "Three generations of construction expertise") |
| image | `Ethos-Construction-Clink-12.jpg` | not on this page (art direction): Homepage Victor Wharf card uses Clink-03 (same project, exterior); Clink-12 remains on /work/ and /portfolio/victor-wharf/ |
| h6 | Victor Wharf | present |
| image | `Ethos-Construction-Harford-02.jpg` | present |
| h6 | Harford Manor | present |
| image | `Ethos-Construction-Kingstown-05.jpg` | not on this page (art direction): Homepage Selected Work slider uses Kingstown-10 (same project, the whole facade, suited to the tall frame); Kingstown-05 remains on /work/ and /portfolio/kingstown-street/ |
| h6 | Kingstown Street | present |
| image | `Ethos-Construction-Newspaper-09.jpg` | not on this page (art direction): Homepage introduction sets one photograph into its statement (eighth pass: Harford-14, a joinery interior that stays legible at the size of a word); Newspaper-09 remains on /construction/, /work/ and /portfolio/newspaper-house/ |
| h6 | Newspaper House | present |
| image | `Ethos-Construction-Waterloo-Rd-01.jpg` | present |
| h6 | Waterloo Road | present |
| image | `Ethos-projects-SR-01.jpg` | present as South-Ruislip-Library-2560px-Ethos-Construction.jpg |
| h6 | Ruislip Library | present |
| blockquote | “We have worked with Ethos for over 14 years and have completed many projects in the London and Greater London… | present |
| cite | Duncan Rothwell MRICS Group Commercial & Project Director | present |
| blockquote | “The control of the workmanship on site and consequently the finished product was of a very high standard. Nee… | present |
| cite | Malcolm Pawley, Director | present |
| blockquote | “We have worked with Ethos on numerous projects. The company offers top-notch quality, service and rates. Acro… | present |
| cite | Kaushik C. Patel | present |
| blockquote | “Our decision to award them the contract has been fully justified. Being a tight-run company, we are able to d… | present |
| cite | Tayeb Chakera, COO | present |
| blockquote | “We appointed Ethos on a £7.2m scheme in Chelsea, Fulham Road comprising of 52 flats and 14 commercial units. … | present |
| cite | Gerard Cunningham, Director | present |
| blockquote | “I have known them for four years and have used them as the main contractor and manager of the re-building and… | present |
| cite | Geordie Greig, Editor | present |

## /about-us/

- Source: https://ethosconstruction.co.uk/about-us/
- Title: About Ethos Construction \| London and the Home Counties, UK
- Description: Find out more about Ethos Construction, the team, our history and our values. We are focused on creating enduring value for every client
- Coverage: 18 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | About | present |
| h6 | [WHO WE ARE](#1)     [VALUES](#2)     [ETHOS](#3) | present |
| h1 | About | present |
| h6 | [WHO WE ARE](#1) | present |
| h6 | [VALUES](#2) | present |
| h6 | [ETHOS](#3) | present |
| p | Ethos Construction is a niche main contractor specialising in prime residential and high-end residential-led m… | present |
| image | `About-1.jpg` | present |
| h3 | Who we are | present |
| p | We are a third-generation construction business comprised of experienced professionals and niche specialist te… | present |
| h6 | PRITESH LAD, DIRECTOR | present |
| p | In 2009, Pritesh Lad established Ethos Construction to continue his grandfather and father’s legacy in the con… | present |
| p | As a child, during holidays and weekends, Pritesh would accompany his father to work in the family business. H… | present |
| image | `About-3.jpg` | present |
| h3 | Values | present |
| h6 | RESPECT | present |
| p | We are kind and friendly to everyone we work with; specifiers, developers, clients, suppliers and each other. … | present |
| h6 | PROACTIVITY | present |
| p | We always think ahead and are looking for ways to create value and impact for each project. Anticipating what … | present |
| h6 | COLLABORATION | present |
| p | Throughout each project, we work collaboratively to build trust, push boundaries and achieve original work. We… | present |
| image | `About-4.jpg` | present |
| h3 | Ethos | present |
| p | Our ethos and can-do culture are built around our values of respect, proactivity and collaboration. These valu… | present |
| p | It is this that allows us to deliver exceptional projects, properties and developments across London and the H… | present |
| p | See examples of our [work](https://ethosconstruction.co.uk/work/). | present |
| image | `About-6.jpg` | present |

## /work/

- Source: https://ethosconstruction.co.uk/work/
- Title: Work - Ethos Construction \| London and the Home Counties, UK
- Description: We are proud of the work we have completed for our clients. View our portfolio of completed projects in London and the home counties
- Coverage: 16 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Work | present |
| p | We are proud of the work we have completed for our clients. View some of our previous projects below to see ho… | present |
| p | While the majority of our projects are within London, recent locations include properties in the Home Counties… | present |
| h1 | Work | present |
| p | We are proud of the work we have completed for our clients. View some of our previous projects below to see ho… | present |
| p | While the majority of our projects are within London, recent locations include properties in the Home Counties… | present |
| image | `Ethos-Construction-Clink-12.jpg` | present |
| h6 | Victor Wharf | present |
| image | `Ethos-Construction-Harford-02.jpg` | present |
| h6 | Harford Manor | present |
| image | `Ethos-Construction-Kingstown-05.jpg` | present |
| h6 | Kingstown Street | present |
| image | `Ethos-Construction-Newspaper-09.jpg` | present |
| h6 | Newspaper House | present |
| image | `Ethos-Construction-Waterloo-Rd-01.jpg` | present |
| h6 | Waterloo Road | present |
| image | `Ethos-projects-SR-01.jpg` | present as South-Ruislip-Library-2560px-Ethos-Construction.jpg |
| h6 | Ruislip Library | present |
| image | `Preston-Way-2540px-Ethos-Construction.jpg` | present as Preston-Way-2560px-Ethos-Construction.jpg |
| h6 | Preston Waye | present |
| image | `Old-Police-Station-2540px-Ethos-Construction.jpg` | present as Old-Police-Station-2560px-Ethos-Construction.jpg |
| h6 | Old Police Station | present |
| image | `Long-Lane-2540px-Ethos-Construction.jpg` | present as Long-Lane-2560px-Ethos-Construction.jpg |
| h6 | Long Lane | present |
| image | `Ethos-projects-RS-01.jpg` | present as Regency-Street-2560px-Ethos-Construction.jpg |
| h6 | Regency Street | present |
| image | `Ethos-projects-LS-01.jpg` | present as Lant-Street-2560px-Ethos-Construction.jpg |
| h6 | Lant Street | present |
| image | `Ethos-projects-FG-01.jpg` | present |
| h6 | Station House | present |
| p | Browse the posts on our [Instagram](https://www.instagram.com/ethosconstruction/) feed to see more visuals and… | present |

## /construction/

- Source: https://ethosconstruction.co.uk/construction/
- Title: Construction - Ethos Construction \| London and Home Counties, UK
- Description: Construction - we are a specialist main contractor with highly skilled teams of project managers, builders, joiners and more
- Coverage: 17 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Construction | present |
| h6 | [PROJECT MANAGEMENT](#1)    [QUALITY](#2)    [HEALTH & SAFETY](#3)    [HANDOVER](#4) | present |
| h1 | Construction | present |
| h6 | [PROJECT MANAGEMENT](#1) | present |
| h6 | [QUALITY](#2) | present |
| h6 | [HEALTH & SAFETY](#3) | present |
| h6 | [HANDOVER](#4) | present |
| p | We work for private individuals, architects, developers, agents and investors on a variety of construction wor… | present |
| p | Every project needs different services and methods of working. We clarify these at the briefing stage and act … | present |
| image | `Ethos-projects-9.jpg` | present |
| h3 | Project Management | present |
| p | Our project managers have been with the company for over 20 years. We appoint a dedicated project manager at t… | present |
| image | `Ethos-Construction-Newspaper-09.jpg` | present |
| h3 | Quality | present |
| p | Our [founders](https://ethosconstruction.co.uk/about-us/) instilled a respect for craftsmanship within the bus… | present |
| p | The passionate craftspeople in our in-house [joinery](https://ethosconstruction.co.uk/joinery/) division creat… | present |
| p | Each construction project is lead by a site manager who checks all works meet our exacting standards and those… | present |
| image | `Ethos-Construction-Clink-12.jpg` | present |
| h3 | Health & Safety | present |
| p | Each project undergoes an initial Health & Safety audit by our in-house H&S advisor which is then verified by … | present |
| image | `Ethos-Construction-Clink-15.jpg` | present as Ethos-Construction-Clink-03.jpg |
| h3 | Handover | present |
| p | Once a project is complete, we undertake a thorough practical completion meeting to handover the project to th… | present |
| p | [View some of our previous work.](https://ethosconstruction.co.uk/work/) | present |
| image | `Ethos-Construction-handover.jpg` | present |
| image | `Ethos-Construction-Clink-12.jpg` | present |
| h6 | Victor Wharf | present |
| image | `Ethos-Construction-Harford-02.jpg` | present |
| h6 | Harford Manor | present |
| image | `Ethos-Construction-Kingstown-05.jpg` | present |
| h6 | Kingstown Street | present |

## /joinery/

- Source: https://ethosconstruction.co.uk/joinery/
- Title: Joinery - Ethos Construction \| London and the Home Counties, UK
- Description: Joinery is one of our strengths. Our sister company St James Interiors works as our joinery division and also separately to Ethos
- Coverage: 17 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Joinery | present |
| h6 | [WORKSHOP](#1)    [CRAFTSMANSHIP](#2)    [INSTALLATION](#3) | present |
| h1 | Joinery | present |
| h6 | [WORKSHOP](#1) | present |
| h6 | [CRAFTSMANSHIP](#2) | present |
| h6 | [INSTALLATION](#3) | present |
| p | Since Ethos Construction was founded in the 1990s, joinery has been one of our strengths and taps directly int… | present |
| p | St James Interiors creates joinery for all our [projects](https://ethosconstruction.co.uk/work/) and also dire… | present |
| image | `Ethos-Construction-Harford-04.jpg` | present |
| h3 | Workshop | present |
| p | A team of highly skilled and experienced craftspeople form the heart of St James Interiors. Working from our w… | present |
| p | We continually invest in new manufacturing technology and training in traditional skills to ensure we continue… | present |
| image | `Ethos-workshop-1.jpg` | present |
| h3 | Craftsmanship | present |
| p | We are experienced in working in a wide variety of materials and timbers. Quality, detail and imagination are … | present |
| p | We are skilled at all types of joinery: | present |
| p | Architectural – including windows, staircases, paneling, architectural internal supporting joinery, doors and … | present |
| p | Furniture – stand-alone and fully fitted furniture, including built-in furniture such as libraries, dressing r… | present |
| p | Kitchens – free-standing or built-in, and fully installed. | present |
| p | Bathrooms – free-standing or built-in, and fully installed. | present |
| image | `Ethos-Construction-Harford-14.jpg` | present |
| h3 | Installation | present |
| p | Our installation teams are proactive, experienced and involved from the beginning of the design process. Acces… | present |
| p | Deliveries are undertaken by our installation team working directly with our site and project managers. | present |
| h5 | [VISIT THE ST JAMES INTERIORS WEBSITE](https://www.stjamesinteriors.com/) | present |
| image | `Ethos-projects-6.jpg` | present |

## /contact/

- Source: https://ethosconstruction.co.uk/contact/
- Title: Contact Us - Ethos Construction \| London and Home Counties, UK
- Description: Contact us to find out more about our services, our work or to discuss your project. We work in and around London and the Home Counties
- Coverage: 15 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Contact | present |
| p | Our clients value us as their approachable specialist contractor that delivers results to programme. In an era… | present |
| p | Contact us about your project. We would be delighted to hear from you and to discuss how we can help. | present |
| p | Name* | present |
| p | Email* | present |
| p | Telephone* | present |
| p | Δ | present |
| p | **Our location** | present |
| p | Vithal House \| 35 Gorst Road \| Park Royal  London NW10 6LA | present |
| p | **Contact us** | present |
| p | T: [020 8961 1342](tel:02089611342) | present |
| p | E: [info@ethosconstruction.co.uk](mailto:info@ethosconstruction.co.uk) | present |
| p | We are always interested in hearing from people who are passionate, open-minded and experienced in constructio… | present |

## /privacy-policy/

- Source: https://ethosconstruction.co.uk/privacy-policy/
- Title: Privacy - Ethos Construction
- Description: 
- Coverage: 16 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | PRIVACY POLICY | present |
| p | This website is owned and controlled by Ethos Construction London Ltd, a company incorporated in England and W… | present |
| p | Your use of this website is subject to the terms and conditions set out below and by using the website you sho… | present |
| p | **Terms and Conditions** | present |
| p | This Privacy Policy has been formulated to assure you of our commitment to your privacy and that of all our cl… | present |
| p | **Information collected and Purpose** | present |
| p | We ask you to provide your full name and email address when you contact us. When we register you as a client, … | present |
| p | **Security** | present |
| p | We are committed to ensuring that your information is secure. In order to prevent unauthorised access or discl… | present |
| p | Amending or Removing your Details:  You may amend your registration details at any time or ask us to remove yo… | present |
| p | **Changes** | present |
| p | Any changes we make to our privacy policy will be posted in this page so as to ensure that you are kept inform… | present |
| p | **COPYRIGHT** | present |
| p | This website [www.ethosconstruction.co.uk](https://www.ethosconstruction.co.uk/) and its entire content of ima… | present |
| p | The site is provided free of charge and for information only. The content on this site is for the personal, no… | present |

## /cookie-policy/

- Source: https://ethosconstruction.co.uk/cookie-policy/
- Title: Cookie Policy - Ethos Construction \| London and the Home Counties
- Description: 
- Coverage: 14 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | COOKIE POLICY | present |
| p | A cookie is a small data file generated by a website and saved in your web browser. Its job is to remember inf… | present |
| li | Strictly necessary cookies | present |
| li | Performance cookies | present |
| li | Functional cookies | present |
| li | Cookies for marketing purposes | present |
| p | Strictly necessary cookies allow you to move around a website and are essential for the website to function pr… | present |
| p | Performance cookies assemble information about how you use a website. For example, the domain name of the webs… | present |
| p | Functionality cookies remember choices you made, preferences and customisable options, like text size and font… | present |
| p | Targeting and advertising cookies observe trends in your browsing and offer interest-based target advertising.… | present |
| p | **Google Analytics Cookies** | present |
| p | This site uses [Google Analytics](https://analytics.google.com/analytics/web/provision/#/provision). Google An… | present |
| p | **Cookies Policy** | present |
| p | Ethos Construction London Ltd website uses cookies to help you move around this website, provide functionality… | present |

## /disclaimer-policy/

- Source: https://ethosconstruction.co.uk/disclaimer-policy/
- Title: Disclaimer - Ethos Construction \| London and the Home Counties
- Description: Disclaimer
- Coverage: 14 text blocks found on the built page, 0 missing; notes: meta description differs from source

| Source element | Content (start) | Status |
|---|---|---|
| h1 | DISCLAIMER | present |
| p | This disclaimer applies to the entire contents of this Website under the domain name [www.ethosconstruction.co… | present |
| p | This website is provided by Ethos Construction in good faith on an “as is” basis. Your use of this site indica… | present |
| p | The site is provided free of charge and for information only. Unless otherwise stated, the content on this sit… | present |
| p | It may not be copied, reproduced, distributed, edited or in any other way modified without prior written conse… | present |
| p | **Ethos Construction** | present |
| li | makes every effort to make sure the site provides up-to-date and accurate information. | present |
| li | to the extent permitted by applicable law, gives no representations, warranties or conditions concerning the s… | present |
| li | does not represent or warrant that the site will be free from errors. | present |
| li | does not warrant that the site will be free from viruses not that access to the site will be uninterrupted. | present |
| li | does not accept liability for any error or omission in the information or services provided on, downloaded fro… | present |
| li | may make changes to the content on this site at any time. Sometimes links to third party sites will be provide… | present |
| li | does not accept any responsibility or liability, nor offer any warranties or representations relating to the c… | present |
| p | Ethos Construction reserves all intellectual property rights for the content on this site, unless otherwise st… | present |

## /portfolio/preston-waye/

- Source: https://ethosconstruction.co.uk/portfolio/preston-waye/
- Title: Preston Waye London - Portfolio \| Ethos Construction
- Description: A design led scheme of 35 new build units in a compact land site with underground parking. Preston Waye has a contract value of £6.6m
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Preston Waye, Harrow, London | present |
| h6 | PROJECT INFO | present |
| h2 | Harrow £6.6m | present |
| p | A design led scheme of 35 new build units in a compact land site with underground parking, all within a stone’… | present |
| image | `Preston-Way-2560px-Ethos-Construction.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/old-police-station/

- Source: https://ethosconstruction.co.uk/portfolio/old-police-station/
- Title: Old Police Station London - Portfolio \| Ethos Construction
- Description: Muswell Hill site consisted of the development of an old police station, part new built and part conversion, with a contract value of £3.3m
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Old Police Station, Muswell Hill, London | present |
| h6 | PROJECT INFO | present |
| h2 | Muswell Hill £3.3m | present |
| p | This site in Muswell Hill consisted of the development of an old police station, part new built and part conve… | present |
| image | `Old-Police-Station-2560px-Ethos-Construction.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/long-lane/

- Source: https://ethosconstruction.co.uk/portfolio/long-lane/
- Title: Long Lane London - Portfolio \| Ethos Construction
- Description: 171 Long Lane consisted of 19 new build units plus commercial. We developed this site on behalf of Acorn Group with a contract value of £4.2m.
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Long Lane, Southwark, London | present |
| h6 | PROJECT INFO | present |
| h2 | Southwark £4.2m | present |
| p | 171 Long Lane consisted of 19 new build units plus commercial. We developed this site on behalf of Acorn Group… | present |
| image | `Long-Lane-2560px-Ethos-Construction.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/harford-manor/

- Source: https://ethosconstruction.co.uk/portfolio/harford-manor/
- Title: Harford Manor, Berkshire - Portfolio \| Ethos Construction
- Description: Harford Manor is a new build modern manor house located at the heart of a forty-acre equestrian estate in Berkshire, near Windsor and Ascot
- Coverage: 19 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Harford Manor, Holyport, Berkshire | present |
| h6 | PROJECT INFO | present |
| h2 | Outstanding modern country estate | present |
| p | Harford Manor is a new build contemporary 27,000 sqft manor house set at the centre of a new 40-acre estate. S… | present |
| image | `Ethos-Construction-Harford-01.jpg` | present |
| image | `Ethos-Construction-Harford-15.jpg` | present |
| image | `Ethos-Construction-Harford-12.jpg` | present |
| image | `Ethos-Construction-Harford-13.jpg` | present |
| h6 | Project complexities | present |
| p | Harford Manor and its estate are extensive, and every specification is of the highest calibre. As main contrac… | present |
| p | From project inception to practical completion, we worked closely with architect Nick Henley and project manag… | present |
| h6 | Simplicity of materials | present |
| p | To compliment the bold architecture of the house, our master joiners and sister company [St James Interiors](h… | present |
| h6 | Impactful details | present |
| p | We purposefully focused on details that would soften or balance the scale, strong angles and light-filled inte… | present |
| image | `Ethos-Construction-Harford-16.jpg` | present |
| image | `Ethos-Construction-Harford-14.jpg` | present |
| image | `Ethos-Construction-Harford-10.jpg` | present |
| image | `Ethos-Construction-Harford-06.jpg` | present |
| image | `Ethos-Construction-Harford-04.jpg` | present |
| image | `Ethos-Construction-Harford-07.jpg` | present |
| image | `Ethos-Construction-Harford-17.jpg` | present |
| image | `Ethos-Construction-Harford-18.jpg` | present |
| p | PROJECT TEAM | present |
| p | Architect: Studio Henley | present |
| p | Civil & Structural Engineering: [Fenton Holloway](https://fentonholloway.com/) | present |
| p | Project management: [Louis de Soissons](https://louisdesoissons.com/) | present |
| p | Interior Joinery: [St James Interiors](https://www.stjamesinteriors.com/) | present |
| p | VALUE £8M | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/newspaper-house/

- Source: https://ethosconstruction.co.uk/portfolio/newspaper-house/
- Title: Newspaper House, London - Portfolio \| Ethos Construction
- Description: Newspaper House is a prime residential mixed-use development in London's dynamic Southwark. We designed and built the development in SE1
- Coverage: 25 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Newspaper House, Southwark, London | present |
| h6 | PROJECT INFO | present |
| h2 | Realising desirable developments | present |
| p | Newspaper House is a five-storey residential-led mixed-use development situated just minutes away from the Riv… | present |
| p | Completed in 2015, the development was built on the site of a former newspaper printing premises. Newspaper Ho… | present |
| image | `Ethos-Construction-Newspaper-07.jpg` | present |
| image | `Ethos-Construction-Newspaper-04.jpg` | present |
| image | `Ethos-Construction-Newspaper-05.jpg` | present |
| h6 | Project complexities | present |
| p | The development is surrounded by residential properties and small businesses including some light industrial b… | present |
| h6 | Simplicity of materials | present |
| p | Materials and finishes were carefully considered to create a desirable destination. The mixed exterior brickwo… | present |
| h6 | Impactful details | present |
| p | Every apartment was fitted with designer kitchens by Leicht, a balcony with bleached wood decking and glass ba… | present |
| image | `Ethos-Construction-Newspaper-03.jpg` | present |
| image | `Ethos-Construction-Newspaper-02.jpg` | present |
| image | `Ethos-Construction-Newspaper-01.jpg` | present |
| p | PROJECT TEAM | present |
| p | Owner / Developer: [The Acorn Property Group](https://www.acornpropertygroup.org/) | present |
| p | Planning / Construction drawings: [thompson + baroni architects](https://www.thompsonbaroni.com/) | present |
| p | Architect: MPA | present |
| p | Quantity Surveyor: [Orbell Associates](http://www.orbellassociates.co.uk/) | present |
| p | Structural engineer: [G.D.C. Partnership](http://www.gdcpartnership.co.uk/) | present |
| p | VALUE £4.5m | present |
| p | _“We have worked with Ethos for over 14 years and have completed many projects in the London and Greater Londo… | present |
| p | **Duncan Rothwell MRICS**  Group Commercial & Project Director  Acorn Property Group, London | present |
| h5 | Talk to us _About your project._ | present |
| link | GET IN TOUCH | present |

## /portfolio/kingstown-street/

- Source: https://ethosconstruction.co.uk/portfolio/kingstown-street/
- Title: Kingstown Street, London - Portfolio \| Ethos Construction London
- Description: Kingstown Street is in the conservation area of Primrose Hill. We helped Robert Dye Architects achieve their vision for this mews house
- Coverage: 23 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Kingstown Street, Regents Park, London | present |
| h6 | PROJECT INFO | present |
| h2 | Revitalising traditional property | present |
| p | We helped Robert Dye Architects achieve their vision for this traditional mews house on Kingstown Street in Pr… | present |
| p | We excavated the basement, extended onto a slither of garden space at the rear and added a floor at the roof l… | present |
| p | The property was shortlisted for the 2013 Camden Design Award ‘Enhancing Context’ and the 2014 RIBA Regional A… | present |
| image | `Ethos-Construction-Kingstown-06.jpg` | present |
| image | `Ethos-Construction-Kingstown-05.jpg` | present |
| image | `Ethos-Construction-Kingstown-04.jpg` | present |
| h6 | Project complexities | present |
| p | The masonry facade of the property was retained as per the planning permission, whilst large sections of the o… | present |
| h6 | Simplicity of materials | present |
| p | The property is characterised by the choice of materials and the simple colour palette. Concrete, wood, glass … | present |
| h6 | Impactful details | present |
| p | We recreated period architectural details on the street level facade that had been lost when the property was … | present |
| image | `Ethos-Construction-Kingstown-03.jpg` | present |
| image | `Ethos-Construction-Kingstown-02.jpg` | present |
| image | `Ethos-Construction-Kingstown-09.jpg` | present |
| image | `Ethos-Construction-Kingstown-01.jpg` | present |
| image | `Ethos-Construction-Kingstown-10.jpg` | present |
| p | PROJECT TEAM | present |
| p | Architect: [Robert Dye Architects](https://www.robertdye.com/) | present |
| p | Structural Engineer: Greig Ling | present |
| p | Services Engineer: [Peter Deer and Associates](https://peterdeer.co.uk/) | present |
| p | Quantity Surveyor: [Nigel Ray & Partners](http://www.nigelray.co.uk/) | present |
| p | VALUE £1m | present |
| p | _“We found the quality of this building company to be superb. They were thorough, hard working, focussed, comm… | present |
| p | **Dr Emma Friedman**  Private Client, London | present |
| h5 | Talk to us _About your project._ | present |
| link | GET IN TOUCH | present |

## /portfolio/waterloo-road/

- Source: https://ethosconstruction.co.uk/portfolio/waterloo-road/
- Title: Waterloo Road, London - Portfolio \| Ethos Construction
- Description: Waterloo Road is a mixed use property which was completely redeveloped in 2017 to maximise the commercial space and two residential storeys
- Coverage: 23 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Waterloo Road, Southwark, London | present |
| h6 | PROJECT INFO | present |
| h2 | Rebuilding and recrafting | present |
| p | 250 Waterloo Road is a seven-storey high quality mixed-use development launched in 2018 after a complete rebui… | present |
| p | We converted the top two floors into eight high-end residential apartments and duplexes with private terraces … | present |
| image | `Ethos-Construction-Waterloo-Rd-03.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-05.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-02.jpg` | present |
| h6 | PROJECT COMPLEXITIES | present |
| p | Every detail of the new building was extensively researched and meticulously designed by KKM architects to ref… | present |
| h6 | SIMPLICITY OF MATERIALS | present |
| p | The design style set by the architects extends into the interiors of Waterloo Road, and in the commercial spac… | present |
| h6 | IMPACTFUL DETAILS | present |
| p | Floor to ceiling folding glass screens, metal balustrades and decked terraces extend the bespoke apartments be… | present |
| image | `Ethos-Construction-Waterloo-Rd-04.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-06.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-08.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-09.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-07.jpg` | present |
| image | `Ethos-Construction-Waterloo-Rd-10.jpg` | present |
| h6 | PROJECT TEAM | present |
| p | Architect: [KKM Architects](http://kkmarchitects.com/) | present |
| p | Architectural Joinery: [St James Interiors](https://www.stjamesinteriors.com/) | present |
| p | VALUE £12.4M | present |
| p | _“We have worked regularly with Ethos since it inception and have always produced a scheme reflecting the qual… | present |
| p | **Alistair Russell MRICS FRSA**  Senior Partner  Ian Sayer & Co, London | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/victor-wharf/

- Source: https://ethosconstruction.co.uk/portfolio/victor-wharf/
- Title: Victor Wharf, London - Portfolio \| Ethos Construction
- Description: Victor Wharf, Clink Street, London is an eight-storey residential-led development with prime residential apartments and a striking penthouse.
- Coverage: 18 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Victor Wharf, Clink Street, London | present |
| h6 | PROJECT INFO | present |
| h2 | Creating a pedigree property | present |
| p | Victor Wharf is an eight-storey apartment building with a ground floor restaurant situated on London’s histori… | present |
| p | We worked closely with the architects and developers to ensure the project was achieved on programme with mini… | present |
| image | `Ethos-Construction-Clink-06.jpg` | present |
| image | `Ethos-Construction-Clink-02.jpg` | present |
| image | `Ethos-Construction-Clink-04.jpg` | present |
| h6 | Project complexities | present |
| p | The corner site of Victor Wharf is incredibly complex and required considerable collaboration between multiple… | present |
| h6 | Simplicity of materials | present |
| p | We designed, manufactured and installed over 500 meranti windows in a five-storey circular tower and a three-s… | present |
| h6 | Impactful details | present |
| p | The curved banks of windows connect the cluster of buildings that form the Victor Wharf development and compli… | present |
| image | `Ethos-Construction-Clink-11.jpg` | present |
| image | `Ethos-Construction-Clink-13.jpg` | present |
| image | `Ethos-Construction-Clink-10.jpg` | present |
| image | `Ethos-Construction-Clink-07.jpg` | present |
| image | `Ethos-Construction-Clink-09.jpg` | present |
| image | `Ethos-Construction-Clink-08.jpg` | present |
| image | `Ethos-Construction-Clink-14.jpg` | present |
| p | PROJECT TEAM | present |
| p | Architect: [CZWG](https://czwg.com/) | present |
| p | Developer: Stoney Street Developments | present |
| p | Architectural Joinery: [St James Interiors](https://www.stjamesinteriors.com/) | present |
| p | VALUE £3.6m | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/ruislip-library/

- Source: https://ethosconstruction.co.uk/portfolio/ruislip-library/
- Title: Ruislip Library - Portfolio \| Ethos Construction
- Description: This project was a first of its kind from Hillingdon council. With 31 residential units, completed in Dec 2020 the contract value was £5.6m
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Ruislip Library, Ruislip | present |
| h6 | PROJECT INFO | present |
| h2 | Ruislip £5.6m | present |
| p | This project was a first of its kind from Hillingdon council which was commissioned through Hillingdon First. … | present |
| image | `South-Ruislip-Library-2560px-Ethos-Construction.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/lant-street/

- Source: https://ethosconstruction.co.uk/portfolio/lant-street/
- Title: Lant Street, London - Portfolio \| Ethos Construction
- Description: A premium development of 14 new build apartments plus commercial in South Bank of SE1. The contract value for the site was £3.8m. Completed in Nov 2006.
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Lant Street, South Bank, London | present |
| h6 | PROJECT INFO | present |
| h2 | South Bank £3.8m | present |
| p | A premium development of 14 new build apartments plus commercial in the postcode of SE1. Completed in Nov 2006… | present |
| image | `Lant-Street-2560px-Ethos-Construction.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/regency-street/

- Source: https://ethosconstruction.co.uk/portfolio/regency-street/
- Title: Regency Street, London - Portfolio \| Ethos Construction
- Description: A Central London based development of 32 new build units + commercial, completed in 2016. The contract value for this project was £8.7m
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Regency Street, Westminster, London | present |
| h6 | PROJECT INFO | present |
| h2 | Westminster £8.7m | present |
| p | A Central London based development of 32 new build units + commercial, completed in 2016. Regency Street invol… | present |
| image | `Regency-Street-2560px-Ethos-Construction.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |

## /portfolio/station-house/

- Source: https://ethosconstruction.co.uk/portfolio/station-house/
- Title: Station House, London - Portfolio \| Ethos Construction
- Description: A new build development of 3 premium new build homes in Muswell Hill, completed in 2018 with a contact value of £912k, built for developer – Acorn Property Group.
- Coverage: 6 text blocks found on the built page, 0 missing

| Source element | Content (start) | Status |
|---|---|---|
| h1 | Station House, Muswell Hill, London | present |
| h6 | PROJECT INFO | present |
| h2 | Muswell Hill £912k | present |
| p | A new build development of 3 premium new build homes in Muswell Hill, completed in 2018 with a contact value o… | present |
| image | `Ethos-projects-FG-01.jpg` | present |
| h4 | Talk to us _About your project_ | present |
| link | GET IN TOUCH | present |
