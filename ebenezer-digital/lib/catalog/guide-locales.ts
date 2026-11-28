/**
 * Full-page locale overlays for products host guides.
 * Same chrome locales as news. English stays in catalog.json.
 * Render uses the overlay when present; missing locales stay English until the queue fills them.
 */
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import { join } from "path";
import { CHROME_LOCALES } from "@/lib/i18n/site-chrome";

export type CatalogGuideLocaleFields = {
  title: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  content: string;
};

export type CatalogGuideOverlay = CatalogGuideLocaleFields & {
  slug: string;
  locale: string;
  sourceLocale: "en";
  provider: string;
  at: number;
  sourceHash: string;
};

const ROOT =
  process.env.CATALOG_GUIDE_LOCALE_DIR ||
  join(process.cwd(), "data", "translate-cache", "catalog-guides");

export function catalogGuideLocales(): string[] {
  return (CHROME_LOCALES as readonly string[]).filter((c) => c !== "en");
}

export function catalogGuideSourceHash(fields: CatalogGuideLocaleFields): string {
  const payload = [
    fields.title,
    fields.excerpt,
    fields.seoTitle,
    fields.seoDescription,
    fields.content,
  ].join("\u0000");
  return createHash("sha256").update(payload).digest("hex").slice(0, 16);
}

function dirFor(locale: string) {
  return join(ROOT, locale.toLowerCase());
}

function fileFor(locale: string, slug: string) {
  const safe = slug.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
  return join(dirFor(locale), `${safe}.json`);
}

export function getCatalogGuideOverlay(slug: string, locale: string): CatalogGuideOverlay | null {
  const loc = locale.toLowerCase();
  if (!loc || loc === "en") return null;
  try {
    const path = fileFor(loc, slug);
    if (!existsSync(path)) return null;
    const raw = JSON.parse(readFileSync(path, "utf8")) as CatalogGuideOverlay;
    if (!raw?.title || !raw?.content) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveCatalogGuideOverlay(overlay: CatalogGuideOverlay): string {
  const loc = overlay.locale.toLowerCase();
  mkdirSync(dirFor(loc), { recursive: true });
  const path = fileFor(loc, overlay.slug);
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(overlay, null, 2));
  renameSync(tmp, path);
  return path;
}

export function overlayMatches(
  slug: string,
  locale: string,
  fields: CatalogGuideLocaleFields
): boolean {
  const overlay = getCatalogGuideOverlay(slug, locale);
  if (!overlay?.content || !overlay.title || !overlay.excerpt) return false;
  return overlay.sourceHash === catalogGuideSourceHash(fields);
}

/** Split markdown into stable segments. Heading markers stay out of the translated text. */
export function segmentGuideContent(content: string): Array<{ kind: "text" | "blank" | "mark"; text: string; mark?: string }> {
  const lines = content.split("\n");
  const out: Array<{ kind: "text" | "blank" | "mark"; text: string; mark?: string }> = [];
  for (const line of lines) {
    if (!line.trim()) {
      out.push({ kind: "blank", text: "" });
      continue;
    }
    const heading = line.match(/^(#{2,6})\s+(.*)$/);
    if (heading) {
      // Keep the space after # marks so ## Title still renders as an h2.
      out.push({ kind: "mark", mark: `${heading[1]} `, text: heading[2] });
      continue;
    }
    const bullet = line.match(/^([-*]|\d+\.)\s+(.*)$/);
    if (bullet) {
      out.push({ kind: "mark", mark: `${bullet[1]} `, text: bullet[2] });
      continue;
    }
    out.push({ kind: "text", text: line });
  }
  return out;
}

export function joinGuideContent(
  segments: Array<{ kind: "text" | "blank" | "mark"; text: string; mark?: string }>
): string {
  return segments
    .map((seg) => {
      if (seg.kind === "blank") return "";
      if (seg.kind === "mark") return `${seg.mark}${seg.text}`;
      return seg.text;
    })
    .join("\n");
}
