# Free client-side tools (tools.ebenezerdigital.com)

- Registry (titles, meta, how-to, FAQ, related): app/tools/_free/registry.ts
- Affiliate CTA slots (owner fills url + enabled): app/tools/_free/affiliate-ctas.ts
- Implementations: app/tools/_free/impl/*.tsx (pure logic in impl/logic.ts, Tamil in impl/tamil.ts)
- Shared page shell (hero, tool card, how-to, FAQ, related, JSON-LD): app/tools/_free/FreeToolPage.tsx
- Directory with search + categories: /free-tools  (app/tools/free-tools)
- Sitemap: /free-tools-sitemap.xml (add to robots.ts / sitemap index)
- Vendored libs (MIT/Apache): public/vendor/free-tools (pdf-lib 1.17.1, pdfjs-dist 3.11.174, qrcode-generator 1.4.4), lazy-loaded per tool.
- Add a tool: registry entry + impl + case in ToolClient.tsx + app/tools/<slug>/page.tsx.
