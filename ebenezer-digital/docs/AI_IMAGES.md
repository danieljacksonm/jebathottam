# AI illustrations (lib/ai-image.ts)

Free AI images for **illustrations, backgrounds and abstract concept art only**: journal/news article headers, social
post card backgrounds, product best-of guide headers and blog sections. **Never** for real products, portfolio/client
screenshots, real people, logos, or anything that pretends to be a real photo. Enforced in code: `purpose` must be one
of `AI_IMAGE_PURPOSES` and prompts are screened (`checkAiImagePolicy`, throws `AiImagePolicyError`).

## Providers / free limits
1. Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b` (primary, ~105 neurons per 1600×900 image)
2. Cloudflare Workers AI `@cf/black-forest-labs/flux-1-schnell` (fallback, ~96 neurons)
3. Gemini `gemini-2.5-flash-image` (only if the key gets free image quota; currently 429 limit 0 → auto-paused 24h)

Workers AI free tier = 10,000 neurons/day (resets 00:00 UTC = 05:30 IST), shared with the site's LLM calls, so the module
caps itself at `AI_IMAGE_CF_DAILY` (default 40/day ≈ 4,200 neurons) with a 4 s gap between calls (`AI_IMAGE_MIN_GAP_MS`).
Usage: `data/ai-images/usage.json`. Gemini cap: `AI_IMAGE_GEMINI_DAILY` (20); disable with `AI_IMAGE_GEMINI_DISABLED=1`.

## Storage
WebP in `data/ai-images/<hash>.webp` (git-ignored), served by `/api/ai-images/<hash>.webp`; metadata + alt text
(always ends "(AI illustration)") + key map in `data/ai-images/index.json`. Cached by prompt hash.

## API
```ts
import { generate, findAiImage, socialCardBackground } from "@/lib/ai-image";
await generate("subject…", { purpose: "article-illustration", width: 1600, height: 900, style: "paper-cut", alt: "…", key: "journal:slug" });
findAiImage("journal:slug") // sync, read-only lookup for pages — never generates at request time
await socialCardBackground(kind, title, postId) // 1080² abstract bg; no headlines sent to the model; skips sensitive news
```

## Wired in
- Journal `app/blog/[slug]/page.tsx`: posts without a cover use `journal:<slug>`; hero shows "AI illustration" tag + alt.
- News `lib/news-service.ts`: CMS stories with no/weak photo use `news:<slug>` before the stock desk photo.
- Best-of guides `app/catalog/best/[slug]/page.tsx`: header figure from `best:<slug>` with "AI illustration" caption.
- Social `scripts/social-autopost.ts` `makeImage()`: journal/news/product cards without our own image get an AI
  background under the branded text (+ small "AI illustration" note). Off switch: `SOCIAL_AI_BACKGROUNDS=0`.
- Fill gaps: `npx tsx scripts/ai-images-backfill.ts [--best|--journal|--news] [--max=10] [--dry-run]` (cron suggestion in file).
