import type { APIRoute } from 'astro';

/**
 * Preview builds ask every crawler to stay away. Set PUBLIC_INDEXING=true (with SITE_URL set to the
 * production origin) for the production build; it then allows crawling and points to the sitemap.
 */
export const GET: APIRoute = ({ site }) => {
  const indexing = import.meta.env.PUBLIC_INDEXING === 'true';
  const sitemap = new URL('/sitemap-index.xml', site).href;
  const body = indexing
    ? `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`
    : `# Preview build: not for indexing. See README (Production switch).\nUser-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
