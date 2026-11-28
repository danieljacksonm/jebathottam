/**
 * Ebenezer Digital Network (.net) UI translation helpers — shared by server and client.
 *
 * Strings are keyed by their English text. Locale packs live in data/i18n/network-ui/{locale}.json
 * (built by scripts/translate-network-ui.ts with the shared cache → IndicTrans2 → NLLB/Mozhi → Ollama
 * chain). A missing key always falls back to English, so a partly translated pack never breaks a page.
 */
import type { SeoLocale } from "@/lib/site-url";
import type { NetworkToolMeta, NetworkToolCategory } from "./types";
import { CATEGORY_LABELS } from "./types";

export type NxDict = Record<string, string>;
export type NxVars = Record<string, string | number>;
export type NxT = (english: string, vars?: NxVars) => string;

/** All languages the .net switcher offers (same list as journal/news/info chrome). */
export const NX_LOCALES = [
  "en", "hi", "ta", "te", "ml", "kn", "bn", "mr", "gu", "pa", "ur",
  "es", "fr", "ar", "de", "pt", "ru", "ja", "ko", "zh", "tr", "id",
] as const satisfies readonly SeoLocale[];

/** Marks a string for extraction without translating it (module-level constants). */
export function tx(english: string): string {
  return english;
}

export function fmtVars(s: string, vars?: NxVars): string {
  if (!vars) return s;
  return s.replace(/\{([A-Za-z0-9_]+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function makeT(dict: NxDict | null | undefined): NxT {
  return (english, vars) => fmtVars((dict && dict[english]) || english, vars);
}

/** Internal `/network/...` route → public .net path (`/network/tools/c/seo` → `/tools/seo`). */
export function nxPublicPath(internal: string): string {
  const m = /^([^?#]*)(.*)$/.exec(internal) || ["", internal, ""];
  let p = m[1];
  const rest = m[2] || "";
  if (p === "/network" || p === "/network/") p = "/";
  else if (p.startsWith("/network/tools/c/")) p = `/tools/${p.slice("/network/tools/c/".length)}`;
  else if (p.startsWith("/network/")) p = p.slice("/network".length);
  return p + rest;
}

/** Locale-aware public href for a .net page. Non-network hrefs pass through untouched. */
export function nxHref(internal: string, locale: string): string {
  if (!internal.startsWith("/network")) return internal;
  const pub = nxPublicPath(internal);
  if (!locale || locale === "en") return pub;
  if (pub === "/") return `/${locale}`;
  if (pub.startsWith("/?") || pub.startsWith("/#")) return `/${locale}${pub.slice(1)}`;
  return `/${locale}${pub}`;
}

export function isNxLocale(code: string): code is SeoLocale {
  return (NX_LOCALES as readonly string[]).includes(code);
}

export function categoryLabelT(category: NetworkToolCategory, t: NxT): string {
  return t(CATEGORY_LABELS[category]);
}

/** Tool metadata with display strings translated (slug/keywords stay English for search + URLs). */
export function localizeTool(tool: NetworkToolMeta, t: NxT): NetworkToolMeta {
  return {
    ...tool,
    name: t(tool.name),
    description: t(tool.description),
    seoTitle: t(tool.seoTitle),
    seoDescription: t(tool.seoDescription),
    howItWorks: tool.howItWorks.map((s) => t(s)),
    features: tool.features.map((s) => t(s)),
    faqs: tool.faqs.map((f) => ({ q: t(f.q), a: t(f.a) })),
  };
}

/**
 * Markdown guide bodies are translated line by line with their structural prefix kept
 * (`## `, `- `, `1. `), so headings and lists survive machine translation intact.
 */
const MD_PREFIX = /^(\s*(?:#{1,6}\s+|[-*]\s+|\d+\.\s+|>\s+)?)(.*)$/;
export function markdownSegments(md: string): string[] {
  const out: string[] = [];
  for (const line of md.split("\n")) {
    const m = MD_PREFIX.exec(line);
    const body = (m?.[2] || "").trim();
    if (body && new RegExp(String.raw`\p{L}`, "u").test(body)) out.push(body);
  }
  return out;
}
export function translateMarkdown(md: string, t: NxT): string {
  return md
    .split("\n")
    .map((line) => {
      const m = MD_PREFIX.exec(line);
      if (!m) return line;
      const body = m[2].trim();
      if (!body || !new RegExp(String.raw`\p{L}`, "u").test(body)) return line;
      return `${m[1]}${t(body)}`;
    })
    .join("\n");
}
