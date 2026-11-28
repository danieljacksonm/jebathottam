/**
 * Mask things MT must not touch (placeholders, URLs, emails, brand names, inline code) and
 * split HTML so only text nodes are translated. Restoration is exact or the check fails.
 */

const BRANDS = ["Ebenezer Digital", "Eben AI", "Nzer 1.0", "Nzer", "Ebenezer", "Canaan", "Yegova", "WhatsApp", "Next.js"];

const PROTECT_RE = new RegExp(
  [
    String.raw`\{\{[^{}]+\}\}`, // {{var}}
    String.raw`\{[A-Za-z0-9_.,\s]+\}`, // {var} / ICU-ish {count, plural}
    String.raw`%(?:\([A-Za-z0-9_]+\))?[sdif]`, // %s, %(name)s
    String.raw`\$\{[^}]+\}`, // ${var}
    String.raw`https?:\/\/[^\s<>"']+`, // URLs
    String.raw`[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}`, // emails
    String.raw`\x60[^\x60]+\x60`, // `code`
    ...BRANDS.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  ].join("|"),
  "g"
);

/** Token shape that NMT models tend to copy verbatim. */
const token = (i: number) => `[${i}]`;
const TOKEN_RE = /\[\s*(\d+)\s*\]/g;

export type Masked = { text: string; values: string[] };

/** Inline HTML kept inside a sentence (masked as tokens so the sentence is translated whole). */
const INLINE_TAG = String.raw`<\/?(?:a|abbr|b|bdi|br|cite|code|em|i|kbd|mark|q|s|small|span|strong|sub|sup|time|u|wbr)\b[^<>]*>|&[A-Za-z0-9#]+;`;
const INLINE_RE = new RegExp(`${INLINE_TAG}|${PROTECT_RE.source}`, "g");
const INLINE_ONLY_RE = new RegExp(INLINE_TAG, "g");

export function stripInline(text: string): string {
  return text.replace(INLINE_ONLY_RE, " ");
}

export function mask(text: string, opts: { inlineHtml?: boolean } = {}): Masked {
  const values: string[] = [];
  const out = text.replace(opts.inlineHtml ? INLINE_RE : PROTECT_RE, (m) => {
    values.push(m);
    return token(values.length - 1);
  });
  return { text: out, values };
}

/** Restore masked values. Returns null when tokens were lost, duplicated or invented. */
export function unmask(translated: string, values: string[]): string | null {
  const seen = new Array(values.length).fill(0);
  let bad = false;
  const out = translated.replace(TOKEN_RE, (_m, n: string) => {
    const i = Number(n);
    if (i >= values.length) {
      bad = true;
      return _m;
    }
    seen[i] += 1;
    return values[i];
  });
  if (bad || seen.some((c) => c !== 1)) return null;
  return out;
}

/** Remove protected spans (brands, URLs, placeholders) — used for script-ratio checks. */
export function stripProtected(text: string): string {
  return text.replace(PROTECT_RE, " ");
}

/** Placeholders a check should find unchanged in output (subset of masked values). */
export function placeholdersOf(text: string): string[] {
  const re = /\{\{[^{}]+\}\}|\{[A-Za-z0-9_.,\s]+\}|%(?:\([A-Za-z0-9_]+\))?[sdif]|\$\{[^}]+\}/g;
  return (text.match(re) ?? []).sort();
}

export type HtmlPart = { kind: "tag" | "text"; value: string };

/** Block-level split points: comments and any tag that is not inline (see INLINE_TAG). */
const HTML_SPLIT =
  /(<!--[\s\S]*?-->|<\/?(?!(?:a|abbr|b|bdi|br|cite|code|em|i|kbd|mark|q|s|small|span|strong|sub|sup|time|u|wbr)\b)[A-Za-z][^<>]*>)/g;
const SKIP_TEXT_IN = /^<(script|style|pre|textarea)\b/i;

/**
 * Split HTML into block-level tags and text runs (runs may contain inline tags/entities, which are
 * masked later). Content of script/style/pre/textarea is kept verbatim as a tag.
 */
export function splitHtml(html: string): HtmlPart[] {
  const parts: HtmlPart[] = [];
  const raw = html.split(HTML_SPLIT);
  let skipUntil: string | null = null;
  for (const piece of raw) {
    if (!piece) continue;
    const isTag = HTML_SPLIT.test(piece);
    HTML_SPLIT.lastIndex = 0;
    if (skipUntil) {
      parts.push({ kind: "tag", value: piece });
      if (isTag && piece.toLowerCase().startsWith(`</${skipUntil}`)) skipUntil = null;
      continue;
    }
    if (isTag) {
      const m = SKIP_TEXT_IN.exec(piece);
      if (m && !piece.endsWith("/>")) skipUntil = m[1].toLowerCase();
      parts.push({ kind: "tag", value: piece });
    } else {
      parts.push({ kind: "text", value: piece });
    }
  }
  return parts;
}

export function tagsOf(html: string): string[] {
  return html.match(/<\/?[A-Za-z][^<>]*>/g) ?? [];
}
