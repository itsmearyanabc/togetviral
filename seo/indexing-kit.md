# Indexing kit · togetviral.com · 31 December 2026

## The files
- Sitemap to submit: https://togetviral.com/sitemap-index.xml
- Robots file: https://togetviral.com/robots.txt (search and AI crawlers allowed; /admin and /api/ blocked)
- IndexNow key for Bing: https://togetviral.com/f95200ce89d8b2a7a4f55d4c29455513.txt

## Google Search Console
1. Add togetviral.com as a Domain property and verify it with the DNS record it gives you.
2. Open Sitemaps, enter `sitemap-index.xml` and submit.
3. Paste each address below into URL inspection and choose Request indexing. There is a daily limit, so go in this order.

## Bing (also feeds other search tools)
1. In Bing Webmaster Tools, import the site from Search Console.
2. After each release, run `node seo/indexnow.mjs`.

## Request these first
Already requested in Search Console (do not repeat them, it does not help):
- 31 December 2026: `/`, `/services/lead-generation/`, `/leads/builders/`, `/leads/channel-partners/`
- 1 January 2027: `/leads/manufacturers/`, `/leads/real-estate/`, `/services/personal-branding/`, `/leads/b2b/`

1. https://togetviral.com/
2. https://togetviral.com/services/lead-generation/
3. https://togetviral.com/services/personal-branding/
4. https://togetviral.com/services/video-editing/
5. https://togetviral.com/services/web-development/
6. https://togetviral.com/services/paid-social/
7. https://togetviral.com/services/google-ads/
8. https://togetviral.com/cost/
9. https://togetviral.com/cost/digital-marketing-agency/
10. https://togetviral.com/cost/lead-generation/
11. https://togetviral.com/cost/video-editing/
12. https://togetviral.com/cost/website/
13. https://togetviral.com/cost/meta-ads/
14. https://togetviral.com/cost/google-ads/
15. https://togetviral.com/cost/personal-branding/
16. https://togetviral.com/worldwide/
17. https://togetviral.com/worldwide/usa/
18. https://togetviral.com/worldwide/uk/
19. https://togetviral.com/worldwide/uae/
20. https://togetviral.com/worldwide/saudi-arabia/
21. https://togetviral.com/leads/
22. https://togetviral.com/leads/real-estate/
23. https://togetviral.com/answers/
24. https://togetviral.com/answers/get-found-by-ai/
25. https://togetviral.com/about/
26. https://togetviral.com/founders/
27. https://togetviral.com/services/seo/
28. https://togetviral.com/services/local-seo/
29. https://togetviral.com/services/whatsapp-automation/
30. https://togetviral.com/services/ecommerce-marketing/
31. https://togetviral.com/leads/builders/
32. https://togetviral.com/leads/channel-partners/
33. https://togetviral.com/leads/manufacturers/
34. https://togetviral.com/leads/b2b/

Submitting helps search engines find pages. It does not guarantee indexing or a position.

## Why impressions fell (checked 31 December 2026)
What Search Console and the export show:
- The domain was registered on 13 December 2026, so this is a very new site with no history.
- 18 to 22 December: about 200 impressions a day. 23 December: 56. From 26 December: 0 to 2 a day (the newest days can still change).
- Nearly all of those impressions came from searches for leaked clips, Telegram links and lottery sites, mostly in Malaysia, Indonesia and Bangladesh. Of the 564 impressions with a listed search, about 30 were loosely about business and none were for a marketing agency.
- Likely reason: Google was still guessing what "togetviral" means and matched it to "viral" searches. Google does not publish its reasons, so this is our reading.
- No manual action, no security issue, no removal request, and Googlebot reaches every page. 282 pages were indexed.
- The fall began five days before the 28 December redesign.
- No sitemap had been submitted, and Google had never seen /services/personal-branding/.

What we changed:
- The 300 worksheets under /guides/ share about half their wording with each other. They now carry `noindex` and are out of the sitemap. Visitors can still use them. Indexed pages in Search Console will fall towards 101. That is expected.
- 19 short service pages now have full content and their own questions.
- Structured data names the site "To Get Viral", with TGV and togetviral.com as other names.

What to watch, once a week:
- Pages report: the 101 sitemap pages moving to Indexed.
- Performance report: the brand name, and searches containing agency, services, cost or leads. Ignore the old "viral link" searches.
- Never block /guides/ in robots.txt. Google has to open a page to see its noindex tag.

## What competitors do
We read 16 agency websites on 28 December 2026. Two blocked us, so this covers 14.
- They lead with numbers: views, clients, leads and years.
- Their main button is a call or a free audit.
- Several now sell visibility in ChatGPT and Google AI answers (Ohh My Brand, Techmagnate, upGrowth, Justwords).
- Independent Agency publishes its cost per lead. GrowitBuddy publishes a starting price.
- The biggest gap on our site is still proof: client results, reviews, faces and logos.

## AI access check, 1 January 2027
- 18 search and AI crawler names (Google, Bing, ChatGPT, Claude, Perplexity, Apple, Meta and others) all received the full page, with no block or challenge.
- Search Console, Settings, "Search generative AI" is set to Include. Keep it that way.
- `robots.txt` now names the main AI crawlers as allowed. `OAI-SearchBot` is the one ChatGPT search uses.
- `llms.txt` is a plain summary for other assistants. Google says it ignores this file, so do not expect it to change rankings.
- Not checked: the "Block AI bots" switch in the Cloudflare dashboard, which needs a sign-in. The crawler test suggests it is off.
