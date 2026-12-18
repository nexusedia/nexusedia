import type { APIRoute } from 'astro';
import { tools } from '../registry/index';
import { categories } from '../registry/categories';
import { site } from '../../config/site';

export const GET: APIRoute = () => {
  const paths = [
    '/',
    '/tools/',
    '/categories/',
    '/about/',
    '/contact/',
    '/privacy/',
    '/terms/',
    '/faq/',
    '/status/',
    ...categories.map((category) => `/category/${category.slug}/`),
    // Only available tools are indexable; planned tools stay out of the sitemap.
    ...tools.filter((tool) => tool.status === 'available').map((tool) => `/tools/${tool.id}/`),
  ];
  const urls = paths
    .map((path) => `  <url><loc>${new URL(path, site.url).toString()}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
