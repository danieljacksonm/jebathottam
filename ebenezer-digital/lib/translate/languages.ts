/** Language metadata used for routing and script checks. */

/** Languages IndicTrans2 (en<->indic) handles well; paired with English only. */
export const INDICTRANS2_LANGS = new Set([
  "ta", "hi", "ml", "te", "kn", "bn", "mr", "gu", "pa", "or", "as", "ur", "ne", "sa",
]);

/** Unicode script ranges per target language (letters only). */
const SCRIPT_RANGES: Record<string, [number, number][]> = {
  Devanagari: [[0x0900, 0x097f], [0xa8e0, 0xa8ff]],
  Tamil: [[0x0b80, 0x0bff]],
  Malayalam: [[0x0d00, 0x0d7f]],
  Telugu: [[0x0c00, 0x0c7f]],
  Kannada: [[0x0c80, 0x0cff]],
  Bengali: [[0x0980, 0x09ff]],
  Gujarati: [[0x0a80, 0x0aff]],
  Gurmukhi: [[0x0a00, 0x0a7f]],
  Oriya: [[0x0b00, 0x0b7f]],
  Arabic: [[0x0600, 0x06ff], [0x0750, 0x077f], [0xfb50, 0xfdff], [0xfe70, 0xfeff]],
  Hebrew: [[0x0590, 0x05ff]],
  Cyrillic: [[0x0400, 0x04ff]],
  Greek: [[0x0370, 0x03ff]],
  Armenian: [[0x0530, 0x058f]],
  Georgian: [[0x10a0, 0x10ff]],
  Thai: [[0x0e00, 0x0e7f]],
  Lao: [[0x0e80, 0x0eff]],
  Khmer: [[0x1780, 0x17ff]],
  Myanmar: [[0x1000, 0x109f]],
  Ethiopic: [[0x1200, 0x139f]],
  Hangul: [[0xac00, 0xd7af], [0x1100, 0x11ff], [0x3130, 0x318f]],
  CJK: [[0x3040, 0x30ff], [0x4e00, 0x9fff], [0x3400, 0x4dbf]],
  Latin: [[0x0041, 0x005a], [0x0061, 0x007a], [0x00c0, 0x024f], [0x1e00, 0x1eff]],
};

const LANG_SCRIPT: Record<string, keyof typeof SCRIPT_RANGES> = {
  hi: "Devanagari", mr: "Devanagari", ne: "Devanagari", sa: "Devanagari",
  ta: "Tamil", ml: "Malayalam", te: "Telugu", kn: "Kannada", bn: "Bengali", as: "Bengali",
  gu: "Gujarati", pa: "Gurmukhi", or: "Oriya",
  ur: "Arabic", ar: "Arabic", fa: "Arabic", he: "Hebrew",
  ru: "Cyrillic", uk: "Cyrillic", bg: "Cyrillic", be: "Cyrillic", mk: "Cyrillic", sr: "Cyrillic",
  kk: "Cyrillic", mn: "Cyrillic",
  el: "Greek", hy: "Armenian", ka: "Georgian", th: "Thai", lo: "Lao", km: "Khmer", my: "Myanmar",
  am: "Ethiopic", ko: "Hangul", ja: "CJK", zh: "CJK",
};

export function scriptFor(lang: string): string {
  return LANG_SCRIPT[lang] ?? "Latin";
}

const LETTER_OR_MARK = new RegExp("\\p{L}|\\p{M}", "u");

function inRanges(cp: number, ranges: [number, number][]): boolean {
  for (const [a, b] of ranges) if (cp >= a && cp <= b) return true;
  return false;
}

/**
 * Share of letters (excluding ASCII Latin when target is non-Latin, since brand names/URLs stay
 * Latin) that belong to the target script. Returns null when there are too few letters to judge.
 */
export function targetScriptRatio(text: string, lang: string): number | null {
  const script = scriptFor(lang);
  const ranges = SCRIPT_RANGES[script];
  let total = 0;
  let hit = 0;
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0)!;
    if (!LETTER_OR_MARK.test(ch)) continue;
    total += 1;
    if (inRanges(cp, ranges)) hit += 1;
  }
  if (total < 3) return null;
  return hit / total;
}

export function isLatinScript(lang: string): boolean {
  return scriptFor(lang) === "Latin";
}
