/**
 * Shared readability/structure rules for every auto-written long-form article
 * (.com insights, journal, and future tools/.net/store writers).
 *
 * Goal: posts read like a good, detailed chat answer — direct answer first, short paragraphs,
 * 4-7 headed sections, lists for steps/comparisons/checklists — never a wall of text.
 */

import { AI_CLICHES } from "../ai-editorial";

/** Phrases that make text read as generic AI copy; any hit fails the gate (writers then rewrite). */
export const BANNED_PHRASES = AI_CLICHES;
const INVENTED_RE = /\b(I|we) (tested|tried|used it|reviewed|spent \d+)|in (my|our) (testing|experience|tests)|hands-on|our (tests|benchmarks)|\b\d(\.\d)? ?(\/|out of) ?(5|10)\b|\brated \d|\b\d(\.\d)? stars?\b/i;

export const ARTICLE_WORDS = { min: 1200, max: 2100, target: "1,400-1,800" };

/** Prompt text: structure + tone rules. Writers add their own audience, fact and link rules. */
export const STRUCTURE_RULES = `- Voice: write the way a friendly expert explains things over tea — warm, direct, simple English, talking to the reader as "you". Short sentences (aim for 12-18 words); explain any technical word the first time in plain words. Make it genuinely interesting: relatable situations, small "what this means for you" moments and practical tips the reader can act on today.
- Length: ${ARTICLE_WORDS.target} words of body text (count carefully; under ${ARTICLE_WORDS.min.toLocaleString("en-US")} words will be rejected). Depth comes from explanation, examples and steps — never from filler or repetition.
- Structure of "body" (Markdown):
  * Start with a quick-answer paragraph that begins exactly with "**Quick answer:**" and gives the direct answer or main takeaway in 2-3 plain sentences. Follow it with 1-2 short paragraphs (no heading) that set the scene and say what the reader will learn.
  * Right after that, a section "## Simple details" with a 3-6 item bullet list of the key facts (specific numbers, prices as a band, who it suits).
  * Use specific numbers from the facts given (mAh, GB, ₹ bands, steps, minutes); never vague claims like "great battery".
  * Include "## Reality check" (honest downsides, limits and what people get wrong), "## Who should buy and who should skip" (or "Who this is for and who should skip" for non-product topics) with two short bullet lists, and "## Verdict" (a clear, direct recommendation in 2-4 sentences) just before the FAQ.
  * Paragraphs are SHORT: 2-4 sentences each and never more than 70 words. Never write a wall of text; break long explanations into several paragraphs or a list.
  * Then 4-7 main sections with "## " headings that are specific and inviting (not "Introduction"/"Conclusion", and never a bare one-word heading); use "### " sub-headings inside longer sections. Every section opens with a short paragraph before any list.
  * Use lists wherever they help the reader scan: at least one numbered step-by-step list ("1. ", one item per line) and at least two bullet lists ("- ") for comparisons, warning signs, pros/cons or checklists. List items are full, useful phrases (not single words); each list has 3-7 items.
  * Include 3 or more concrete, practical examples from Indian daily life. Vary the people, towns and jobs; keep them clearly illustrative ("For instance, a tailor who…"), never presented as real cases or named customers.
  * Near the end, a short practical checklist section (a heading like "## Quick checklist before you …") as a bullet list the reader can copy.
  * A section "## Frequently asked questions" with 4-5 questions as "### …?" headings, each followed by a 1-3 sentence answer paragraph.
  * Finish with "## Summary": 3-5 short bullet points.
- Human voice: vary sentence length (some 5-8 words, some 20+), use contractions (it's, don't, you'll) and plain words. Never use these phrases: ${BANNED_PHRASES.join(", ")}.
- Never invent tests, benchmarks, quotes, personal experiences ("I tried", "we tested") or ratings/scores; only use facts given in the prompt.
- Separate every block (paragraph, heading, list) with a blank line.`;

/** One-line version for repair prompts (kept short for free-tier token limits). */
export const STRUCTURE_BRIEF = `${ARTICLE_WORDS.target} words of Markdown in a warm, friendly, "you"-focused voice; starts with a "**Quick answer:**" paragraph, then "## Simple details" bullets; includes "## Reality check", "## Who should buy and who should skip" and "## Verdict" before the FAQ; specific numbers, contractions, varied sentence length, no invented tests/quotes/ratings, none of: ${BANNED_PHRASES.slice(0, 12).join(", ")}; 4-7 main "## " sections with specific, inviting headings (plus FAQ and Summary), "### " sub-headings where useful; short paragraphs of 2-4 sentences (max 70 words) and short sentences (aim for 12-18 words); a numbered list of steps and at least two bullet lists; 3+ concrete illustrative examples; a short practical checklist section near the end`;

export const STRUCTURE_REPAIR_HINT = `If the text is under ${(ARTICLE_WORDS.min + 100).toLocaleString("en-US")} words, add more practical how-to detail, examples and explanation (in new short paragraphs or lists). Never merge paragraphs: keep every paragraph to 2-4 sentences.`;

function plain(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*>`_]/g, " ")
    .replace(/^\s*(\d+\.|-)\s+/gm, "");
}
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((s) => s.trim())
    .filter((s) => /[a-z]/i.test(s));
}
const words = (s: string) => (plain(s).match(/\S+/g) || []).length;
const isItem = (l: string) => /^\s*(\d+\.|[-*])\s/.test(l);

/**
 * Markdown joins lines separated by a single newline into ONE paragraph. Make every heading,
 * prose line and list its own block, and undo double-escaped "\\n" bodies.
 */
export function normalizeArticleMarkdown(input: string): string {
  let body = String(input || "").replace(/\r/g, "").trim();
  if (!/\n/.test(body) && /\\n/.test(body)) body = body.replace(/\\n/g, "\n");
  body = body.replace(/^#\s+.+\n+/, ""); // drop a leading H1
  // Some models put a redundant "## Quick answer" heading above the "**Quick answer:**" paragraph; drop the heading.
  body = body.replace(/^##\s+\**quick answer\**:?\s*\n+(?=\*\*Quick answer)/i, "");
  // ...or use the heading instead of the bold lead-in: turn it into the expected lead-in.
  body = body.replace(/^##\s+\**quick answer\**:?\s*\n+(?!\*\*Quick answer)/i, "**Quick answer:** ");
  body = body.replace(/\n{3,}/g, "\n\n");
  body = body.replace(/([^\n])\n(#{2,3}\s)/g, "$1\n\n$2").replace(/^(#{2,3}\s[^\n]+)\n(?!\n)/gm, "$1\n\n");
  return body
    .split(/\n\n+/)
    .map((blk) => {
      const lines = blk.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
      if (lines.length < 2) return blk;
      const out: string[] = [];
      for (const l of lines) {
        const prev = out[out.length - 1];
        const prevLast = prev?.split("\n").slice(-1)[0] ?? "";
        if (prev !== undefined && (isItem(l) || /^\s+\S/.test(l)) && isItem(prevLast)) out[out.length - 1] = `${prev}\n${l}`;
        else out.push(l);
      }
      return out.join("\n\n");
    })
    .join("\n\n");
}

export type StructureOpts = { requiredH2?: string[]; minWords?: number; maxWords?: number };
export type StructureResult = { problems: string[]; stats: Record<string, number> };

/** Readability/structure gate shared by all writers. Returns problems phrased as fix instructions. */
export function checkArticleStructure(bodyIn: string, opts: StructureOpts = {}): StructureResult {
  const problems: string[] = [];
  const body = bodyIn.replace(/\r/g, "").trim();
  const min = opts.minWords ?? ARTICLE_WORDS.min;
  const max = opts.maxWords ?? ARTICLE_WORDS.max;
  const total = (plain(body).match(/\S+/g) || []).length;
  const blocks = body.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);
  const h2 = blocks.filter((b) => /^##\s/.test(b)).map((b) => b.replace(/^##\s+/, "").trim());
  const paras = blocks.filter((b) => !/^#/.test(b));
  const prose = paras.filter((p) => !isItem(p) && !/^\*\*Related on Ebenezer/.test(p));
  const faqQs = (() => {
    const start = body.search(/^##\s+.*(frequently asked|faq)/im);
    if (start < 0) return 0;
    return (body.slice(start).split(/\n(?=## )/)[0].match(/^###\s+.+\?\s*$/gm) || []).length;
  })();
  const main = h2.filter((h) => !/frequently asked|faq|summary|key takeaways|in short|^sources?$|simple details|reality check|who should|who this is for|verdict/i.test(h));
  const bulletLists = blocks.filter((b) => /^[-*]\s/.test(b)).length;
  const numberedLists = blocks.filter((b) => /^\d+\.\s/.test(b)).length;
  const longParas = prose.filter((p) => words(p) > 80).length;
  const heavyParas = prose.filter((p) => sentences(plain(p)).length > 5).length;

  if (total < min) problems.push(`too short: ${total} words (min ${min}) — add depth: explanation, examples, steps`);
  if (total > max) problems.push(`too long: ${total} words (max ${max})`);
  if (!/^\*\*Quick answer:\*\*/.test(blocks[0] || "")) problems.push('first paragraph must start with "**Quick answer:**" and give the direct answer');
  if (main.length < 4) problems.push(`only ${main.length} main "## " sections besides FAQ/Summary (need 4-7)`);
  if (main.length > 8) problems.push(`${main.length} main sections — merge into 4-7 clear sections`);
  const bare = main.filter((h) => h.split(/\s+/).length < 2);
  if (bare.length) problems.push(`one-word heading(s) ${bare.map((h) => `"${h}"`).join(", ")} — make each heading specific and inviting (e.g. "When ${bare[0]} is the right choice")`);
  if (prose.length < 14) problems.push(`only ${prose.length} paragraphs — it reads like a wall of text; use more, shorter paragraphs`);
  if (longParas) problems.push(`${longParas} paragraph(s) over 80 words — split into short paragraphs of 2-4 sentences`);
  if (heavyParas) problems.push(`${heavyParas} paragraph(s) with more than 5 sentences — split into paragraphs of 2-4 sentences`);
  if (numberedLists < 1) problems.push("no numbered step list");
  if (bulletLists < 2) problems.push(`only ${bulletLists} bullet list(s) (need >= 2: comparisons, signs, checklist)`);
  if (faqQs > 6) problems.push(`FAQ has ${faqQs} questions (keep 4-5)`);
  for (const pat of opts.requiredH2 || []) {
    if (!h2.some((h) => new RegExp(pat, "i").test(h)))
      problems.push(`add a "## " section whose heading naturally mentions "${pat.replace(/[\\^$|()[\]{}.*+?]/g, "")}" (a descriptive heading, not just the word)`);
  }
  // Human-voice gate: required editorial sections, banned AI phrases, invented tests/ratings, rhythm.
  const need: [RegExp, string][] = [
    [/simple details/i, '"## Simple details" (3-6 key-fact bullets right after the quick answer)'],
    [/reality check/i, '"## Reality check" (honest downsides and limits)'],
    [/who should|who this is for/i, '"## Who should buy and who should skip" (two short bullet lists)'],
    [/verdict/i, '"## Verdict" (clear 2-4 sentence recommendation before the FAQ)'],
  ];
  for (const [re, label] of need) if (!h2.some((h) => re.test(h))) problems.push(`add the section ${label}`);
  const lower = plain(body).toLowerCase().replace(/[’]/g, "'");
  const banned = BANNED_PHRASES.filter((b) => new RegExp(`\\b${b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower));
  if (banned.length) problems.push(`remove AI-sounding phrases: ${banned.map((b) => `"${b}"`).join(", ")} — say it in plain words`);
  const inv = plain(body).match(INVENTED_RE);
  if (inv) problems.push(`remove invented testing/rating claim ("${inv[0]}") — use only the facts given`);
  const contractions = (lower.match(/\b\w+'(s|t|re|ll|ve|d|m)\b/g) || []).length;
  if (contractions < 5) problems.push(`only ${contractions} contractions — write naturally (it's, don't, you'll, isn't)`);
  const lens = sentences(plain(body)).map((x) => words(x));
  const mean = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length);
  const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, lens.length));
  if (lens.length > 20 && sd < 4) problems.push(`sentences are all a similar length (sd ${sd.toFixed(1)} words) — mix short punchy lines with longer ones`);
  return { problems, stats: { words: total, mainSections: main.length, contractions, sentenceSd: Math.round(sd * 10) / 10, banned: banned.length, paragraphs: prose.length, bulletLists, numberedLists, longParas, heavyParas } };
}
