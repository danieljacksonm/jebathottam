# Portfolio Website Template v2.0

A complete, multi-page portfolio website for designers, developers, photographers,
consultants and other freelancers. Pure HTML, CSS and JavaScript: no build step, no
framework, no monthly fee. Open `index.html` in a browser and it works.

## What's included

| File | What it is |
|---|---|
| `index.html` | Home: hero, client list, featured work, services, process, testimonials, call to action |
| `work.html` | All case studies with Branding / Product / Web filter buttons |
| `project-*.html` | 6 case-study pages (challenge, approach, results, quote, next project) |
| `services.html` | 3 pricing packages and an FAQ accordion |
| `about.html` | Bio, portrait, values, experience timeline, tools, recognition |
| `contact.html` | Contact form with validation, email or Formspree delivery, optional WhatsApp |
| `404.html` | Friendly "page not found" page |
| `assets/css/style.css` | All styles. Colours and fonts are variables at the top |
| `assets/js/config.js` | **Your settings**: email, form endpoint, WhatsApp number |
| `assets/js/main.js` | Mobile menu, work filter, form validation, scroll effects |
| `assets/img/` | 17 optimised photos, favicon, touch icon, social share image |
| `sitemap.xml`, `robots.txt` | SEO starter files |
| `CREDITS.md`, `LICENSE.txt` | Photo credits and your licence |

## Features

- Fully responsive, with a working hamburger menu on phones and tablets (Esc closes it)
- Accessible: semantic HTML, skip link, visible focus styles, alt text on every image,
  text contrast of 4.5:1 or better, respects "reduce motion" settings
- Fast: no external fonts or libraries, lazy-loaded WebP images
- SEO ready: unique titles and meta descriptions, Open Graph tags, canonical links, sitemap
- Contact form with friendly inline error messages and a spam honeypot
- Optional floating WhatsApp button that only appears when you add a number
- Still usable with JavaScript turned off

## Quick start (5 minutes)

1. Unzip the folder and open `index.html` in your browser.
2. Open `assets/js/config.js` in a text editor (VS Code, Notepad++, TextEdit) and set:
   - `contactEmail`: your email address.
   - `formEndpoint`: optional, see "Contact form" below.
   - `whatsappNumber`: optional, digits only in international format (country code first,
     no `+` or spaces). Leave it as `""` to hide WhatsApp completely.
3. Replace **Maya Fernandes** with your name in all `.html` files.
4. Replace the text and photos with your own (see below).
5. Upload the folder to your host.

## Customising

### Your name, text and contact details
- Every page shares the same header and footer. Use your editor's "Find in files"
  (Ctrl/Cmd + Shift + F) to replace `Maya Fernandes`, `hello@mayafernandes.studio`,
  `Bengaluru, India` and the social links in the footer in one go.
- Each page's Google title and description are the `<title>` and
  `<meta name="description">` tags at the top of the HTML file.

### Colours and fonts
Open `assets/css/style.css`. The first block (`:root`) holds every colour and font:
- `--accent` is the brand colour used on buttons, links and highlights.
- `--bg`, `--ink` and `--muted` set the page background and text colours.
- `--font-serif` (headings) and `--font-sans` (body text) use system fonts so pages load
  instantly. To use Google Fonts, add their `<link>` tag to the `<head>` of each page and
  put the font name first in the variable.
Keep text contrast at 4.5:1 or higher (check at https://webaim.org/resources/contrastchecker/).

### Projects / case studies
- Cards on `index.html` and `work.html` are `<article class="project-card">` blocks.
  Copy one to add a project. Its `data-category` must match a filter button
  (`Branding`, `Product` or `Web`); rename the buttons in `work.html` to use your own categories.
- Each card links to a `project-*.html` page. Duplicate one, rename it, edit the text and
  images, and add the new page to `sitemap.xml`.

### Images
- Put your photos in `assets/img/` and update each `src` and `alt` attribute.
- Recommended sizes: project covers 1400 x 933 px, portrait 800 x 1000 px.
- Convert to WebP for speed (free tool: https://squoosh.app). Always write a short,
  meaningful `alt` text that describes the image.
- `assets/img/og-image.jpg` (1200 x 630) is the picture shown when your site is shared on
  social media. `favicon.svg` and `apple-touch-icon.png` are the browser and phone icons.

### Contact form
The form checks every field in the browser, then sends it one of two ways:
1. **No setup (default):** with `formEndpoint` empty, *Send message* opens the visitor's
   email app with the message filled in, addressed to your `contactEmail`.
2. **Recommended, form service:** create a free form at Formspree (https://formspree.io),
   Getform or Basin, copy its endpoint URL (it looks like `https://formspree.io/f/abcdwxyz`)
   and paste it into `formEndpoint`. Messages then arrive in your inbox without the visitor
   leaving the page, and they see a thank-you message.
The hidden `_gotcha` field is a honeypot that stops simple spam bots.

### SEO
- Replace `https://www.yourdomain.com` with your real domain in every page (canonical and
  Open Graph tags), in `sitemap.xml` and in `robots.txt`.
- After launch, submit `sitemap.xml` in Google Search Console.

## Deploying

Any static host works. Upload the whole folder so `index.html` sits at the root.
- **Netlify:** drag the folder onto https://app.netlify.com/drop.
- **GitHub Pages:** push to a repository, then Settings > Pages > deploy from branch.
- **Cloudflare Pages / Vercel:** create a project from the folder with no build command.
- **cPanel / shared hosting:** upload the contents into `public_html` with File Manager or FTP.
Netlify, GitHub Pages and Cloudflare Pages show `404.html` automatically for missing pages.

## Browser support
Current Chrome, Edge, Firefox and Safari on desktop, Android and iOS.

## Support
Questions about this template? Contact Ebenezer Digital through https://ebenezerdigital.store.

## Changelog
- **2.0 (October 2026):** Complete rebuild with 12 pages, real photos, a mobile menu,
  case-study pages, pricing and FAQ, a working contact form, a config file, SEO files and
  an accessibility pass.
- 1.0 (August 2026): First release.
