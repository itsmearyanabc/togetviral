# To Get Viral • Launch plan

Founded in 2024. Proposed anniversary campaign on 10 January 2027. Treat the date as a target pending sign-off. The four service offers and customer segments are hypotheses. Confirm delivery capacity, markets, languages, pricing model and target contract size with the founder before publishing.

## Positioning and research

The proposed pitch connects shareable creative to sales conversations. Start a call by asking what buyers ask twice. Demonstrate how one answer becomes a piece of content and how its impact will be measured.

Selected Indian agency benchmarks reviewed 17 December 2026. This is a qualitative sample across disciplines, without a revenue or quality ranking.

| Source | Content observed | Application |
|---|---|---|
| [Schbang](https://www.schbang.com/) | Integrated positioning, scale figures and campaign headlines | Lead with a creative idea and show the actual asset before reporting results |
| [Social Beat](https://www.socialbeat.in/) | Industry, service and case study navigation | Link buyer problems to one relevant offer and verified project |
| [WATConsult](https://www.watconsult.com/) | Separate work, awards, certifications and client sections | Put attributable evidence beside the claim it supports |
| [BC Web Wise](https://www.bcwebwise.com/) | Product-specific campaign narratives including Gatsby | Explain the product constraint that shaped a concept |
| [Pinstorm](https://www.pinstorm.com/) | Beliefs, outcomes and commercial arrangements | Explain what fees cover and who pays media costs |
| [Techmagnate](https://www.techmagnate.com/) | Search specialisation and detailed service navigation | Give each service one canonical destination |
| [ShootOrder](https://www.shootorder.com/) | Channel summaries tied to buyer outcomes | Specify the decision each report helps the buyer make |

## Release calendar

* Dec 18–21 • Founder and sales select two priority audiences from recent qualified enquiries. Collect ten anonymised questions, two approved projects, team bios, rights to footage and written permission for logos. Assign a lead owner and backup.
* Dec 22–29 • Creative produces a launch film following one question from a customer call to a finished cut. Show a real shoot, subtitles and the final clip. Editor adds About, Work, individual case studies, contact, privacy and service scope. Each case records dates, starting point, intervention, spend, denominator, attribution limits and client approval. Leave unsupported claims out.
* Dec 30–Jan 5 • Engineering stages behind access control. Test 360, 768 and 1440px, keyboard navigation, reduced motion, contrast, long briefs, validation, error recovery and duplicate sends. Verify new submissions survive a restart and a backup restore. Sales rehearses triage and follow-up.
* Jan 6–9 • Founder approves content and disclosures. Freeze a release, lower DNS TTL if moving hosts, keep the last working deployment, test redirects and TLS. Hold if form delivery, privacy, mobile usability or canonical URLs fail.
* Jan 10 • Publish after smoke tests. Release the film on Instagram and the annotated creative breakdown on LinkedIn. Link both to the brief with separate campaign tags. Founder post opening — “Three years in, here’s the customer question we’d build a campaign around.” Follow two days later with the unused opening and the reason it was cut. Only use the anniversary line from 10 January 2027.
* Days 1–7 • Sales checks twice daily and responds within one business day. Log stage changes. Engineering monitors errors and reconciles submissions with inbox totals. Roll back code if leads disappear or routes break, preserving the database.
* Days 14 and 30 • Review qualified enquiries per landing page, booked calls, wins and cost per qualified lead with sales. Add source, consent-aware campaign attribution, owner, notes and booking date before relying on those reports. Never send form text or email to analytics.

## Preview and production

The library publishes 300 short campaign exercises. Each has an individual creative direction in src/data/ideas.txt. The fifteen reusable workshop methods in src/data/library.js supply the steps and measurement prompts. editorial.csv is the original planning inventory. Its proposed production assets are future deliverables. No sample is a client result. These exercise pages carry noindex and stay out of the sitemap because they share much of their wording. seo/check.mjs enforces this. The 20 industry pages above them stay in search. Validate the offers and add first-party evidence before seeking search traffic.

Use Node 24 and npm ci. Store ADMIN_PASSWORD as a quoted random hex string of at least 20 characters in the ignored .dev.vars file. Run npm run setup once and npm run dev to build and serve on http://127.0.0.1:8787. Use admin at /admin/. Run node verify.mjs against that local server to test the sitemap and insert a demonstration lead. Rebuild after content changes.

Production runs at https://togetviral.com with wrangler.production.jsonc and a dedicated D1 database. Apply future migrations with `npx wrangler d1 migrations apply DB --remote --config wrangler.production.jsonc`. Run `npm run deploy` to rebuild dist-live with production canonicals and publish. Never upload .dev.vars files. Rotate the production secret with `npx wrangler secret put ADMIN_PASSWORD --config wrangler.production.jsonc`. The local config is for simulation only.

In Cloudflare Workers Builds connect the existing Worker to main. Use npm run build:live and npx wrangler deploy --config wrangler.production.jsonc at the repo root. Keep ADMIN_USERNAME and ADMIN_PASSWORD as runtime secrets. Set NODE_VERSION to 24 in build variables. The live build sets SITE_URL to https://togetviral.com. Keep the apex and www attached to the Worker and update Turnstile hostnames before changing the domain. Review retention, admin MFA and rate limiting before scaling traffic.

Static pages are served as assets. The worker handles POST /api/contact/ and the authenticated inbox. Local D1 data and credentials stay out of Git. Reference integrations and attribution are not included.
