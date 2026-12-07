# Redirects and URL mapping

Every page URL of the current WordPress site is preserved exactly, including trailing slashes, so no page
needs a redirect. The rules in `public/_redirects` (Netlify / Cloudflare Pages syntax) cover only
WordPress-specific paths that have no page in the new build.

| Old path | New target | Why |
|---|---|---|
| `/`, `/about-us/`, `/work/`, `/construction/`, `/joinery/`, `/contact/` | same | preserved |
| `/portfolio/<project>/` (12 projects) | same | preserved |
| `/privacy-policy/`, `/cookie-policy/`, `/disclaimer-policy/` | same | preserved |
| `/portfolio-category/london-bridge/` | `/portfolio/victor-wharf/` | each category tagged exactly one project on /work/ |
| `/portfolio-category/windsor-8m/` | `/portfolio/harford-manor/` | " |
| `/portfolio-category/regents-park-1m/` | `/portfolio/kingstown-street/` | " |
| `/portfolio-category/london-bridge-4-5m/` | `/portfolio/newspaper-house/` | " |
| `/portfolio-category/waterloo-12-4m/` | `/portfolio/waterloo-road/` | " |
| `/portfolio-category/ruislip-5-6m/` | `/portfolio/ruislip-library/` | " |
| `/portfolio-category/harrow-6-6m/` | `/portfolio/preston-waye/` | " |
| `/portfolio-category/muswell-hill-3-3m/` | `/portfolio/old-police-station/` | " |
| `/portfolio-category/southwark-4-2m/` | `/portfolio/long-lane/` | " |
| `/portfolio-category/westminster-8-7m/` | `/portfolio/regency-street/` | " |
| `/portfolio-category/south-bank-3-8m/` | `/portfolio/lant-street/` | " |
| `/portfolio-category/station-house-912k/` | `/portfolio/station-house/` | " |
| any other `/portfolio-category/*`, `/portfolio/` | `/work/` | archive pages |
| `/feed/`, `/comments/feed/`, `/*/feed/` | home / the page | WordPress feeds |
| `/author/*` | `/about-us/` | WordPress author archives |
| `/sitemap_index.xml`, `/sitemap.xml`, `/page-sitemap.xml`, `/portfolio-sitemap.xml`, `/portfolio-category-sitemap.xml`, `/wp-sitemap.xml` | `/sitemap-index.xml` | new sitemap |
| `/about-us`, `/work`, `/construction`, `/joinery`, `/contact` (no slash) | with slash | common variants |

Image URLs under `/wp-content/uploads/` are not redirected. If old image URLs are known to be linked from
elsewhere (press, directories), keep the WordPress uploads folder available or add rules for those files.

The new sitemap is `/sitemap-index.xml` (generated at build, 404 page excluded). `robots.txt` is generated
from `PUBLIC_INDEXING` (see README).
