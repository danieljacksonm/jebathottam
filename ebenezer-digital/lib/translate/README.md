# lib/translate — shared translation layer

Chain per string: **cache → IndicTrans2 (local, Indian languages) → NLLB-200 (public HF Space `winstxnhdw-nllb-api.hf.space`, non-Indic) → Ollama `qwen2.5:1.5b` on 127.0.0.1:11434 (local gaps) → Groq (only when `GROQ_API_KEY` set, not disabled, and not in a 429 cooldown) → fallback**.

- `index.ts` — `translateTexts({ texts, src, tgt, format })`, `providerStatus()`
- `protect.ts` — masks placeholders (`{x}`, `{{x}}`, `%s`, `${x}`), URLs, emails, `code`, brand names as `[n]` tokens; splits HTML so only text nodes are translated
- `checks.ts` — every output must pass: target script ratio, placeholders unchanged, HTML tag sequence unchanged, no quota/error/LLM-chatter text, sane length, not left untranslated. Failures fall through to the next provider; final fallback returns the source text with `fallback: true` (never cached)
- `cache.ts` — persistent translation memory (`data/translate-cache/<src>-<tgt>.json`, gitignored); only validated output is stored
- `providers/indictrans2.ts` — `INDICTRANS2_URL` (default `http://127.0.0.1:8765`), en↔ta,hi,ml,te,kn,bn,mr,gu,pa,or,as,ur,ne,sa
- `providers/nllb.ts` — Meta NLLB-200 via `NLLB_URL` (default `https://winstxnhdw-nllb-api.hf.space`), no API key; non-Indic only
- `providers/ollama.ts` — local Ollama `qwen2.5:1.5b` for non-Indic gaps
- `providers/groq.ts` — `GROQ_API_KEY`, `GROQ_TRANSLATE_MODEL` (default `llama-3.3-70b-versatile`)

HTTP: `POST /api/ai/translate` with header `x-ai-api-key: $AI_API_KEY` (or `Authorization: Bearer`).
Body `{ "texts": ["..."], "src": "en", "tgt": "ta", "format": "text" | "html" }`. `GET` returns provider status.

## News / dynamic English content

- Overlays: `data/translate-cache/news/<locale>/<slug>.json` (gitignored) via `lib/news-localize.ts`
- Sample batch (IndicTrans2 only, RAM-gated): `npx tsx scripts/translate-news-sample.ts --limit=3 --locales=ta,hi`
- Render: `/ta` and `/hi` news pages + `/api/news?locale=` apply overlay when present, else English
- No MyMemory. Groq optional / skipped when unset. No DB migrate for news (file cache preferred)

## Enabling Groq
Add `GROQ_API_KEY=...` (optionally `GROQ_TRANSLATE_MODEL=...`) to `.env`, then `pm2 restart ebenezer-digital --update-env`.
No rebuild needed (server-side env). Groq is then used for non-Indian languages and as a second try when an
IndicTrans2 output fails checks. The chat route (`lib/ai-hybrid.ts`) picks up the same key.

## Still open
Bulk UI/page-ui translation into locale bundles; expand news sample beyond a few seed stories as RAM allows.
