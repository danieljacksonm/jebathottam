# Travel Agency Website Template v2.0 — Northwind Journeys

A complete multi-page website for tour operators, travel agents and tailor-made travel planners.
Pure HTML, CSS and JavaScript. Open `index.html` and it works.

## Pages (10 HTML files)
- `index.html` — hero with trip finder, trust bar, popular trips, how it works, reviews
- `trips.html` — all trips with Mountains / Coast / Culture / Adventure filters
- `trip-*.html` — 4 trip pages: facts, day-by-day itinerary, inclusions, sticky price card
- `destinations.html` — region grid linking to trips
- `about.html` — story and promises
- `enquire.html` — enquiry form: trip, start date, travellers, budget (validated)
- `404.html`

## Quick start
1. Open `assets/js/config.js`: set `contactEmail`, optional `formEndpoint` (Formspree etc.) and `whatsappNumber`.
2. Replace **Northwind Journeys**, trips, prices and photos with your own.
3. To add a trip: copy a `trip-*.html` page, add a card in `trips.html`, add an `<option>` in `enquire.html`, and list it in `sitemap.xml`.
4. Upload to any static host (Netlify, GitHub Pages, cPanel).

`enquire.html?type=<trip-slug>` pre-selects that trip in the form (used by the trip page buttons).

## Design
Colours and fonts are CSS variables at the top of `assets/css/style.css` (`--brand` ocean blue, `--accent` sunset orange).
Contrast is 4.5:1 or better; the menu becomes a hamburger below 860 px.

## Photos
12 Unsplash photos stored locally in `assets/img/` — see CREDITS.md.
Demo trips, prices and reviews are fictional.

## Support
https://ebenezerdigital.store
