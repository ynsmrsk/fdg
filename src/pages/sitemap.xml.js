import { getStaticPaths } from './[...path].astro';
import { LANGS, href } from '../i18n.js';

// Her sayfa, diğer dillerdeki karşılıklarıyla
export async function GET({ site }) {
  const pages = (await getStaticPaths()).filter(p => p.props.lang === 'tr' && p.props.page !== 'favoriler');
  const url = (l, page) => new URL(href(l, page), site).href;
  const body = pages.map(({ props: { page } }) => Object.keys(LANGS).map(l => `<url><loc>${url(l, page)}</loc>${
    Object.keys(LANGS).map(a => `<xhtml:link rel="alternate" hreflang="${a}" href="${url(a, page)}"/>`).join('')}</url>`).join('')).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
}
