import {defineConfig} from 'astro/config'
import sitemap from '@astrojs/sitemap'
// Dates of the last real content change, by section. Update them only when the words on those pages change.
const changed='2026-12-28',latest='2026-12-31'
// Worksheets (/guides/industry/exercise/) carry a noindex tag, so they must stay out of the sitemap too.
const worksheet=/\/guides\/[^/]+\/[^/]+\/$/
export default defineConfig({site:process.env.SITE_URL||'http://127.0.0.1:8787',trailingSlash:'always',integrations:[sitemap({filter:url=>!worksheet.test(url),serialize:item=>/\/(privacy|work|founders|sitemap)\//.test(item.url)?item:{...item,lastmod:/\/(services|guides|leads|about)\//.test(item.url)||new URL(item.url).pathname==='/'?latest:changed}})]})
