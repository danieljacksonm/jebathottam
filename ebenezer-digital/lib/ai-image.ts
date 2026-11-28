/**
 * Free AI illustration generator (server-only; Node runtime / scripts).
 *
 * Providers, in failover order:
 *   1. Cloudflare Workers AI  @cf/black-forest-labs/flux-2-klein-4b  (~26 neurons per 512² output tile → ~105 neurons @1024x576)
 *   2. Cloudflare Workers AI  @cf/black-forest-labs/flux-1-schnell    (1024², ~4×4.8 + steps×9.6 ≈ 96 neurons @6 steps)
 *   3. Google Gemini image    gemini-2.5-flash-image (only if the key has free image quota; the current key gets 429 limit=0,
 *      so it is auto-paused for 24h after a quota error).
 * Workers AI free allocation = 10,000 neurons/day (resets 00:00 UTC) and is SHARED with the site's LLM calls,
 * so this module caps itself at AI_IMAGE_CF_DAILY images/day (default 40 ≈ 4,000 neurons).
 *
 * Usage rules (enforced by `purpose` + prompt screening): AI images are ONLY for illustrations, backgrounds and
 * abstract concept art on journal/news articles, social post cards, guide headers and blog sections. NEVER for real
 * products, portfolio/client screenshots, real people, logos, or anything posing as a real photo.
 *
 * Output: optimised WebP in data/ai-images/<hash>.webp, served by /api/ai-images/<hash>.webp; metadata incl. alt
 * text (always ending in "AI illustration") in data/ai-images/index.json. Cached by prompt hash.
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";

export const AI_IMAGE_PURPOSES = [
  "article-illustration", // journal article header / inline section art
  "news-illustration", // news header when no real photo exists
  "social-card-background", // background behind branded social card text
  "guide-header", // product best-of guide header (abstract, never the product)
  "blog-section", // illustration for a blog section
  "abstract-background", // generic abstract background
] as const;
export type AiImagePurpose = (typeof AI_IMAGE_PURPOSES)[number];

export type AiImageStyle = "editorial" | "paper-cut" | "isometric" | "abstract" | "photo-texture" | "scene";
export type GenerateOptions = {
  purpose: AiImagePurpose;
  width?: number;
  height?: number;
  style?: AiImageStyle;
  /** Human-readable subject used for alt text, e.g. the article title. */
  alt?: string;
  /** Optional lookup key (e.g. "journal:my-slug") so pages can find the image without regenerating. */
  key?: string;
  /** Skip cache and generate a new variant. */
  force?: boolean;
};
export type AiImage = {
  hash: string;
  file: string; // absolute path
  url: string; // public URL path
  alt: string;
  caption: "AI illustration";
  purpose: AiImagePurpose;
  model: string;
  width: number;
  height: number;
  prompt: string;
  createdAt: string;
  cached?: boolean;
};

export class AiImagePolicyError extends Error {}

export const AI_IMAGE_DIR = path.join(process.cwd(), "data", "ai-images");
const INDEX_FILE = path.join(AI_IMAGE_DIR, "index.json");
const USAGE_FILE = path.join(AI_IMAGE_DIR, "usage.json");
export const AI_IMAGE_URL_PREFIX = "/api/ai-images/";
export const AI_CAPTION = "AI illustration" as const;

/* ---------------- policy ---------------- */
const FORBIDDEN: { re: RegExp; why: string }[] = [
  { re: /\b(logo|logos|logotype|brand mark|wordmark|trademark|emblem of)\b/i, why: "logos" },
  { re: /\b(screenshot|screen ?grab|ui mockup of our|portfolio|client (site|website|work)|case study shot)\b/i, why: "portfolio/client screenshots" },
  { re: /\b(photo of|photograph of|real photo|photojournalis\w*|press photo|documentary photo|candid shot|dslr|taken with|shot on|paparazzi)\b/i, why: "fake real photos" },
  { re: /\b(photorealistic|hyper-?realistic|ultra-?realistic|realistic photo)\b/i, why: "fake real photos" },
  { re: /\b(portrait|selfie|headshot|face of|celebrity|politician|prime minister|president|ceo of|actor|actress|cricketer)\b/i, why: "real people" },
  { re: /\b(modi|rahul gandhi|trump|biden|musk|zuckerberg|sundar pichai|kohli|dhoni|tendulkar|stalin|vijay|rajinikanth)\b/i, why: "real people" },
  { re: /\b(iphone|ipad|macbook|galaxy|samsung|xiaomi|redmi|poco|realme|oneplus|oppo|vivo|iqoo|motorola|nokia|pixel \d|nothing phone|lava|infinix|tecno|lenovo|hp |dell|asus|acer|sony|apple|google|microsoft|amazon|flipkart|whatsapp|instagram|facebook|youtube)\b/i, why: "real products/brands" },
  { re: /\b(product shot|packshot|unboxing|product photo)\b/i, why: "real products" },
];

export function checkAiImagePolicy(purpose: string, prompt: string): void {
  if (!(AI_IMAGE_PURPOSES as readonly string[]).includes(purpose)) {
    throw new AiImagePolicyError(`AI images are not allowed for purpose "${purpose}". Allowed: ${AI_IMAGE_PURPOSES.join(", ")}`);
  }
  for (const f of FORBIDDEN) if (f.re.test(prompt)) throw new AiImagePolicyError(`AI image prompt rejected (${f.why}): never generate ${f.why}.`);
}

const STYLE: Record<AiImageStyle, string> = {
  editorial: "professional editorial illustration for a quality magazine, conceptual and calm, flat shapes with subtle grain, considered composition with generous negative space",
  "paper-cut": "layered paper-cut collage illustration, tactile paper texture, soft natural shadows, editorial magazine feel",
  isometric: "clean isometric editorial illustration, restrained detail, soft daylight shading",
  abstract: "abstract editorial concept art, geometric and organic shapes, subtle film grain, quiet and sophisticated",
  // Literal, topic-specific scene for blog covers (lib/site-blog-cover.ts). The extra negatives live here, not in the
  // subject, so they never trip the policy filter.
  scene:
    "clean professional flat vector illustration in a modern editorial style, one clear literal scene that shows the subject, simple friendly stylised characters without detailed faces, real everyday objects, soft even lighting, light warm background, tidy composition with a single focal point; any laptop or phone screen is blank or shows only a soft glow; absolutely no user interface, no website or app mockup, no browser window, no header bar, no navigation menu, no buttons, no charts with labels, no abstract colour blocks, no geometric panels, no collage of rectangles",
  "photo-texture": "abstract close-up material texture study (stone, paper, fabric, light), shallow depth of field, clearly abstract and non-documentary",
};
const PALETTE = "muted natural palette: deep navy, warm ochre, terracotta, sage green, off-white paper";
const NEGATIVE =
  "no text, no letters, no words, no numbers, no typography, no watermark, no logos, no brand names, no recognisable people or faces, no robots, no robot heads, no glowing brains, no purple-pink neon gradients, no glossy 3D chrome, no lens flare, not a photograph";

export function buildAiPrompt(subject: string, purpose: AiImagePurpose, style: AiImageStyle = "editorial"): string {
  const role =
    purpose === "social-card-background"
      ? "full-bleed background artwork, the left half is plain dark empty negative space, all shapes sit on the right, "
      : purpose === "guide-header"
        ? "wide header illustration using generic unbranded abstract objects only, "
        : "wide header illustration, ";
  return `${role}${STYLE[style]}. Subject: ${subject.trim()}. ${PALETTE}. ${NEGATIVE}.`;
}

/* ---------------- storage ---------------- */
type IndexFile = { images: Record<string, Omit<AiImage, "file" | "cached">>; keys: Record<string, string> };
function readJson<T>(f: string, d: T): T {
  try { return JSON.parse(fs.readFileSync(f, "utf8")) as T; } catch { return d; }
}
function writeJson(f: string, v: unknown) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(v, null, 2));
  fs.renameSync(tmp, f);
}
const readIndex = () => readJson<IndexFile>(INDEX_FILE, { images: {}, keys: {} });

/** Sync lookup for server components: returns a previously generated image for a key, or undefined. Never generates. */
export function findAiImage(key: string): { url: string; alt: string; caption: string } | undefined {
  const idx = readIndex();
  const h = idx.keys[key];
  const m = h ? idx.images[h] : undefined;
  if (!m || !fs.existsSync(path.join(AI_IMAGE_DIR, `${h}.webp`))) return undefined;
  return { url: m.url, alt: m.alt, caption: AI_CAPTION };
}
export const isAiImageUrl = (u?: string | null) => Boolean(u && u.includes(AI_IMAGE_URL_PREFIX));

/* ---------------- pacing / quotas ---------------- */
type Usage = { day: string; counts: Record<string, number>; pausedUntil: Record<string, number>; lastCallAt: number };
const utcDay = () => new Date().toISOString().slice(0, 10);
function usage(): Usage {
  const u = readJson<Usage>(USAGE_FILE, { day: utcDay(), counts: {}, pausedUntil: {}, lastCallAt: 0 });
  if (u.day !== utcDay()) { u.day = utcDay(); u.counts = {}; }
  u.pausedUntil ||= {};
  return u;
}
const LIMITS = () => ({
  cloudflare: Number(process.env.AI_IMAGE_CF_DAILY || 40),
  gemini: Number(process.env.AI_IMAGE_GEMINI_DAILY || 20),
});
const MIN_GAP_MS = Number(process.env.AI_IMAGE_MIN_GAP_MS || 4000);
export function aiImageQuota() {
  const u = usage();
  const l = LIMITS();
  return { day: u.day, used: u.counts, limits: l, pausedUntil: u.pausedUntil };
}

/* ---------------- providers ---------------- */
type Provider = { name: string; group: "cloudflare" | "gemini"; available: () => boolean; run: (p: string, w: number, h: number) => Promise<Buffer> };
const cfBase = () => `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/`;
const cfOk = () => Boolean(process.env.CLOUDFLARE_AI_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID);
const snap = (n: number) => Math.max(256, Math.min(1920, Math.round(n / 16) * 16));

async function cfJson(r: Response): Promise<Buffer> {
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j?.result?.image) {
    const msg = (j?.errors?.[0]?.message || `HTTP ${r.status}`).toString().slice(0, 200);
    const e: any = new Error(`cloudflare: ${msg}`); e.status = r.status; throw e;
  }
  return Buffer.from(j.result.image, "base64");
}
const PROVIDERS: Provider[] = [
  {
    name: "@cf/black-forest-labs/flux-2-klein-4b", group: "cloudflare", available: cfOk,
    run: async (prompt, w, h) => {
      const fd = new FormData();
      fd.append("prompt", prompt); fd.append("width", String(snap(w))); fd.append("height", String(snap(h)));
      return cfJson(await fetch(cfBase() + "@cf/black-forest-labs/flux-2-klein-4b", { method: "POST", headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_AI_TOKEN}` }, body: fd, signal: AbortSignal.timeout(120000) }));
    },
  },
  {
    name: "@cf/black-forest-labs/flux-1-schnell", group: "cloudflare", available: cfOk,
    run: async (prompt) =>
      cfJson(await fetch(cfBase() + "@cf/black-forest-labs/flux-1-schnell", { method: "POST", headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_AI_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ prompt: prompt.slice(0, 2000), steps: 6 }), signal: AbortSignal.timeout(120000) })),
  },
  {
    name: process.env.AI_IMAGE_GEMINI_MODEL || "gemini-2.5-flash-image", group: "gemini",
    available: () => Boolean(process.env.GEMINI_API_KEY) && process.env.AI_IMAGE_GEMINI_DISABLED !== "1",
    run: async (prompt, w, h) => {
      const model = process.env.AI_IMAGE_GEMINI_MODEL || "gemini-2.5-flash-image";
      const ratio = w / h > 1.6 ? "16:9" : w / h > 1.2 ? "4:3" : w / h < 0.8 ? "3:4" : "1:1";
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!, "Content-Type": "application/json" }, signal: AbortSignal.timeout(120000),
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio } } }),
      });
      const j: any = await r.json().catch(() => ({}));
      const part = j?.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data);
      if (!r.ok || !part) { const e: any = new Error(`gemini: ${(j?.error?.message || `HTTP ${r.status}`).slice(0, 160)}`); e.status = r.status; throw e; }
      return Buffer.from(part.inlineData.data, "base64");
    },
  },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Generate (or return cached) an AI illustration.
 * `prompt` is the SUBJECT (e.g. "a shield of layered paper protecting a small business network"); house style is added.
 */
export async function generate(prompt: string, opts: GenerateOptions): Promise<AiImage> {
  const { purpose, style = "editorial" } = opts;
  checkAiImagePolicy(purpose, `${prompt} ${opts.alt || ""}`);
  const width = opts.width || 1600;
  const height = opts.height || 900;
  const full = buildAiPrompt(prompt, purpose, style);
  const hash = crypto.createHash("sha256").update(`${full}|${width}x${height}`).digest("hex").slice(0, 24);
  const file = path.join(AI_IMAGE_DIR, `${hash}.webp`);
  const idx = readIndex();
  if (!opts.force && idx.images[hash] && fs.existsSync(file)) {
    if (opts.key && idx.keys[opts.key] !== hash) { idx.keys[opts.key] = hash; writeJson(INDEX_FILE, idx); }
    return { ...idx.images[hash], file, cached: true };
  }

  const sharp = (await import("sharp")).default;
  const errors: string[] = [];
  for (const p of PROVIDERS) {
    if (!p.available()) continue;
    const u = usage();
    if ((u.pausedUntil[p.group] || 0) > Date.now()) { errors.push(`${p.name}: paused`); continue; }
    if ((u.counts[p.group] || 0) >= LIMITS()[p.group]) { errors.push(`${p.name}: daily cap reached`); continue; }
    const wait = u.lastCallAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    u.lastCallAt = Date.now();
    u.counts[p.group] = (u.counts[p.group] || 0) + 1; // count attempts: failed calls can still cost neurons
    writeJson(USAGE_FILE, u);
    try {
      const raw = await p.run(full, width, height);
      fs.mkdirSync(AI_IMAGE_DIR, { recursive: true });
      await sharp(raw).resize(width, height, { fit: "cover", position: "attention" }).webp({ quality: 80, effort: 5 }).toFile(file);
      const alt = `${(opts.alt || prompt).replace(/\s+/g, " ").trim().slice(0, 180)} (${AI_CAPTION})`;
      const meta = { hash, url: `${AI_IMAGE_URL_PREFIX}${hash}.webp`, alt, caption: AI_CAPTION, purpose, model: p.name, width, height, prompt: full, createdAt: new Date().toISOString() };
      const idx2 = readIndex();
      idx2.images[hash] = meta;
      if (opts.key) idx2.keys[opts.key] = hash;
      writeJson(INDEX_FILE, idx2);
      return { ...meta, file };
    } catch (e: any) {
      errors.push(`${p.name}: ${e?.message || e}`);
      if (e?.status === 429 || /quota|limit/i.test(String(e?.message))) {
        const u2 = usage(); u2.pausedUntil[p.group] = Date.now() + (p.group === "gemini" ? 24 : 1) * 3600_000; writeJson(USAGE_FILE, u2);
      }
    }
  }
  throw new Error(`AI image generation failed: ${errors.join(" | ")}`);
}

/** Never decorate tragedies / sensitive news with art. */
const SENSITIVE = /\b(dead|death|dies|died|killed|kill|murder|rape|assault|suicide|crash|capsiz\w*|drown\w*|blast|bomb\w*|terror\w*|attack|war|shooting|stampede|disaster|tragedy|injured|victims?)\b/i;
const SOCIAL_THEMES: Record<string, string> = {
  journal: "ideas taking shape for small businesses and the web",
  news: "the flow of information around the world",
  product: "thoughtful shopping and weighing value",
};
const MOTIFS = ["layered rolling hills", "overlapping paper circles", "soft architectural steps", "flowing ribbon lines", "stacked geometric blocks", "scattered leaves and light"];

/**
 * For the social system: abstract 1080² background for a branded card (text is overlaid by the caller).
 * Never pass headlines to the model (it would try to render them as garbled text): only the card kind is used
 * for the theme; `title` is only screened for sensitive news. `variant` (e.g. the post id) picks one of 6 motifs,
 * so backgrounds are reused from cache and cost at most 18 generations ever.
 */
export async function socialCardBackground(kind: string, title = "", variant = ""): Promise<AiImage> {
  if (SENSITIVE.test(title)) throw new AiImagePolicyError("sensitive news: no decorative AI art");
  const theme = SOCIAL_THEMES[kind] || "calm abstract textures";
  const motif = MOTIFS[parseInt(crypto.createHash("md5").update(variant || title).digest("hex").slice(0, 6), 16) % MOTIFS.length];
  return generate(`${motif}, a wordless abstract metaphor for ${theme}`, { purpose: "social-card-background", width: 1080, height: 1080, style: "abstract", alt: `Abstract background (${motif})` });
}
