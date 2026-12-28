import {defineConfig} from 'astro/config'
import sitemap from '@astrojs/sitemap'
// Date of the last real content change. Campaign guides did not change in this release, so they carry no date.
const changed='2026-12-28'
export default defineConfig({site:process.env.SITE_URL||'http://127.0.0.1:8787',trailingSlash:'always',integrations:[sitemap({serialize:item=>/\/(guides|privacy|work|founders|sitemap)\//.test(item.url)?item:{...item,lastmod:changed}})]})
