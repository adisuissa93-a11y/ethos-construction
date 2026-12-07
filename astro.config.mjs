// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL is the canonical origin used for canonical links, Open Graph URLs and the sitemap.
// It defaults to the live domain so canonical tags always point at production, even on a preview host.
const site = process.env.SITE_URL || 'https://ethosconstruction.co.uk';

export default defineConfig({
  site,
  // Preserve the existing WordPress URL shapes: /about-us/, /portfolio/harford-manor/ ...
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !/\/404\/?$/.test(page) })],
  devToolbar: { enabled: false },
});
