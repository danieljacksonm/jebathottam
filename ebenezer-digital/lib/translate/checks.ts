/** Automatic quality gates applied to every machine translation before it is used or cached. */
import { isLatinScript, targetScriptRatio } from "./languages";
import { placeholdersOf, stripProtected, tagsOf } from "./protect";
import type { TextFormat } from "./types";

/** Provider/quota/error text that must never ship as a "translation". */
export const ERROR_TEXT_RE =
  /MYMEMORY|AVAILABLE FREE TRANSLATIONS|USAGELIMITS|QUERY LENGTH LIMIT|PLEASE USE POST|INVALID LANGUAGE PAIR|PLEASE SELECT TWO DISTINCT LANGUAGES|TOO MANY REQUESTS|QUOTA EXCEEDED|RATE LIMIT|TRANSLATED\.NET|\bAPI KEY\b|INTERNAL SERVER ERROR|\bERROR\s*[:\d]|AS AN AI (?:LANGUAGE )?MODEL|I(?:'M| AM) SORRY|I CANNOT TRANSLATE|HERE IS THE TRANSLATION/i;

export function containsErrorText(text: string): boolean {
  return ERROR_TEXT_RE.test(text);
}

const LETTER_G = new RegExp("\\p{L}", "gu");

function letters(text: string): number {
  return (text.match(LETTER_G) ?? []).length;
}

/** Letter/number runs — fallback when text has no whitespace (CJK etc.). */
const TOKEN_RE = new RegExp("[\\p{L}\\p{N}]+", "gu");

/**
 * Prefer whitespace-separated words (IndicTrans2 loops emit space-separated repeats).
 * Fall back to letter/number runs when there is no whitespace.
 */
function tokensOf(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (/\s/.test(trimmed)) return trimmed.split(/\s+/).filter(Boolean);
  return trimmed.match(TOKEN_RE) ?? [];
}

/**
 * Reject model loops: ≥5 identical tokens in a row, or one short token dominating
 * (≥8 tokens and one token is >40% of all tokens with count ≥5).
 */
export function hasRepetitionLoop(text: string): boolean {
  const tokens = tokensOf(text);
  if (tokens.length < 5) return false;
  let run = 1;
  for (let i = 1; i < tokens.length; i++) {
    if (tokens[i] === tokens[i - 1]) {
      run++;
      if (run >= 5) return true;
    } else run = 1;
  }
  if (tokens.length >= 8) {
    const counts = new Map<string, number>();
    for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
    for (const [tok, n] of Array.from(counts)) {
      if (n >= 5 && tok.length <= 40 && n / tokens.length > 0.4) return true;
    }
  }
  return false;
}

/** Returns a list of issues; empty means the translation passed. */
export function checkTranslation(
  source: string,
  output: string,
  tgt: string,
  format: TextFormat = "text"
): string[] {
  const issues: string[] = [];
  const src = source.trim();
  const out = output.trim();
  if (!out && src) issues.push("empty");
  if (containsErrorText(out) && !containsErrorText(src)) issues.push("error-text");

  const visibleSrc = stripProtected(format === "html" ? src.replace(/<[^>]+>/g, " ") : src);
  const visibleOut = stripProtected(format === "html" ? out.replace(/<[^>]+>/g, " ") : out);

  if (!isLatinScript(tgt)) {
    const ratio = targetScriptRatio(visibleOut, tgt);
    if (ratio !== null && letters(visibleSrc) >= 3 && ratio < 0.5) issues.push(`wrong-script(${ratio.toFixed(2)})`);
  } else {
    const ratio = targetScriptRatio(visibleOut, tgt);
    if (ratio !== null && ratio < 0.6) issues.push(`wrong-script(${ratio.toFixed(2)})`);
  }

  const ph = placeholdersOf(src).join("\u0000");
  if (ph !== placeholdersOf(out).join("\u0000")) issues.push("placeholders-changed");

  if ((format === "html" || tagsOf(src).length) && tagsOf(src).join("") !== tagsOf(out).join("")) {
    issues.push("html-changed");
  }

  const lenS = visibleSrc.length;
  const lenO = visibleOut.length;
  // Short headlines: reject absurd expansion (>3×). Longer text keeps a slightly looser 4.5× cap.
  const maxRatio = lenS <= 80 ? 3 : 4.5;
  if (lenS >= 12 && (lenO < lenS * 0.25 || lenO > lenS * maxRatio)) issues.push("length-ratio");

  if (hasRepetitionLoop(visibleOut)) issues.push("repetition-loop");

  if (letters(visibleSrc) >= 8 && visibleOut === visibleSrc) issues.push("untranslated");

  return issues;
}
