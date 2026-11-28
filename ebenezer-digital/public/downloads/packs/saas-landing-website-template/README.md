# SaaS Landing Website Template v2.0 — Brightbook

A complete marketing site for a software product or startup. Pure HTML, CSS and JavaScript; open `index.html` and it works.

## Pages (9 HTML files)
- `index.html` — hero with an HTML dashboard mock-up, features, how it works, stats, quotes
- `features.html` — feature rows and device section
- `pricing.html` — 3 plans with monthly / yearly toggle, comparison table, FAQ
- `customers.html` — three customer stories
- `changelog.html` — release notes with New / Improved / Fixed filters
- `about.html` — story, values, team
- `contact.html` — "book a demo" form with validation
- `privacy.html` — short sample privacy policy (have it reviewed)
- `404.html`

## Quick start
1. Edit `assets/js/config.js`: `contactEmail`, optional `formEndpoint` (Formspree etc.) and `whatsappNumber`.
2. Find-and-replace **Brightbook** and the demo copy, plans and prices.
3. Prices live on the plan cards in `pricing.html` (`data-monthly` / `data-yearly`).
4. The dashboard in the hero is HTML/CSS (`.mock` in style.css) so it stays sharp. Replace it with a screenshot of your product if you prefer.
5. Upload to any static host.

## Design
Tokens are at the top of `assets/css/style.css` (`--brand` indigo). Contrast 4.5:1+, focus styles, skip link, hamburger menu below 860 px.

## Photos
5 Unsplash photos stored locally (see CREDITS.md). People, companies, figures and quotes are fictional demo content.
