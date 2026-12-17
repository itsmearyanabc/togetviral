export function GET({site}){return new Response('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+new URL('/sitemap-index.xml',site)+'\n')}
