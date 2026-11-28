/**
 * Site-blog covers: a literal, topic-specific illustration (lib/ai-image style "scene"), e.g. a prompt-writing article →
 * a person at a laptop with chat bubbles. Never abstract colour blocks, UI mockups or text. When no illustration can be
 * made the post simply has no coverImage and the blog renders its designed cover (title + category on brand colour).
 * No "AI illustration" badge is shown on the blog (alt text still says so).
 */
import type { SiteBlogKind } from "./site-blog";

/** Words that make image models draw interfaces / text, or trip lib/ai-image policy. */
const BAD_SCENE = /\b(ui|interface|website|web ?page|dashboard|screen showing|mockup|app screen|browser|header|menu|text|words?|letters?|logo|brand|label|chart|graph|abstract|blocks?|portrait|face|photo\w*|realistic)\b/i;

/** Fallback scenes by category keyword (used when the LLM scene is missing or unusable). */
const CATEGORY_SCENES: [RegExp, string][] = [
  [/prompt|ai assist|chatgpt|ai for|ai at/i, "a young professional at a desk typing on a laptop, large empty speech bubbles floating beside the laptop like a friendly conversation, a notebook and a cup of tea nearby"],
  [/gst|invoice|billing|account/i, "a shopkeeper at a small Indian retail counter working out prices on a desk calculator beside a neat stack of paper receipts and a cash drawer, shelves of goods behind"],
  [/pdf|document/i, "a person at a desk pressing a thick stack of paper documents into a slim folder, a laptop beside them and a paper plane flying off towards a cloud"],
  [/design|brand|canva|template/i, "a freelance designer at a tidy desk arranging colour swatch cards and paint chips beside a drawing tablet with a stylus, a mood board pinned on the wall with fabric samples and leaves"],
  [/phone|mobile|processor|gadget/i, "a person holding a smartphone in one hand and comparing it with a second smartphone on a table, a small magnifying glass and a charger beside them"],
  [/safety|security|verification|password/i, "a person at a laptop holding a smartphone showing a large padlock and a shield icon, a key resting on the desk"],
  [/software|apps|choos/i, "a small business owner standing beside a desk weighing a smartphone and a laptop on a big balance scale, a coffee mug and a plant nearby"],
];

export function fallbackScene(title: string, category: string): string {
  for (const [re, s] of CATEGORY_SCENES) if (re.test(`${category} ${title}`)) return s;
  return "a small business owner working calmly at a tidy desk with a laptop, a notebook and a cup of tea, a window with soft daylight behind";
}

export function usableScene(s?: string | null): string | null {
  const x = String(s || "").replace(/\s+/g, " ").replace(/^["']|["']$/g, "").trim();
  if (x.length < 30 || x.length > 320 || BAD_SCENE.test(x)) return null;
  return x;
}

/** Instruction for the writer's LLM: one concrete scene sentence. */
export const SCENE_PROMPT = `Describe ONE concrete, literal illustration scene (max 40 words) that a reader instantly connects with this article's topic, e.g. for a prompt-writing article: "a young professional typing on a laptop with large empty speech bubbles floating beside it".
Rules: show people doing the task and real everyday objects; no brand or product names, no screens with content, no text, no words, no logos, no charts, no abstract shapes or colour blocks, no faces in detail. Reply with the scene sentence only.`;

export type SiteBlogCover = { coverImage?: string; coverAlt?: string };

export async function makeSiteBlogCover(kind: SiteBlogKind, slug: string, title: string, category: string, scene?: string | null, opts: { force?: boolean } = {}): Promise<SiteBlogCover> {
  const mod = await import("./ai-image");
  const candidates = [usableScene(scene), fallbackScene(title, category)].filter(Boolean) as string[];
  for (const subject of candidates) {
    try { mod.checkAiImagePolicy("article-illustration", subject); } catch { continue; }
    try {
      const img = await mod.generate(subject, { purpose: "article-illustration", width: 1200, height: 675, style: "scene", alt: subject, key: `site-blog:${kind}:${slug}`, force: opts.force });
      if (img?.url) return { coverImage: img.url, coverAlt: `Illustration: ${subject}` };
    } catch (e) {
      if (/daily cap|paused|failed/i.test((e as Error).message)) break;
    }
  }
  return {};
}
