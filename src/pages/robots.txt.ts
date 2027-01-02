// Search and AI crawlers we want reading the site. A named group replaces the * group, so the rules must be repeated for it.
const bots=['Googlebot','Google-Extended','Bingbot','Applebot','Applebot-Extended','DuckDuckBot','DuckAssistBot','OAI-SearchBot','ChatGPT-User','GPTBot','Claude-SearchBot','Claude-User','ClaudeBot','PerplexityBot','Perplexity-User','MistralAI-User','meta-externalagent','meta-externalfetcher','Amazonbot','CCBot']
const rules='Allow: /\nDisallow: /admin\nDisallow: /api/\n'
export function GET({site}){return new Response('User-agent: *\n'+rules+'\n'+bots.map(b=>'User-agent: '+b+'\n').join('')+rules+'\nSitemap: '+new URL('/sitemap-index.xml',site)+'\n')}
