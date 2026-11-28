"use client";

import { useMemo, useState } from "react";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { CANONICAL_URLS } from "@/lib/ecosystem-urls";
import { tx } from "@/lib/network/i18n";
import {
  CopyButton,
  ErrorMsg,
  Field,
  GhostBtn,
  Options,
  Panel,
  PrimaryBtn,
  Result,
  Stats,
  Toolbar,
  downloadText,
  parseNum,
  useNxT,
} from "./tool-ui";

const AI_URL = `${CANONICAL_URLS.ai.replace(/\/+$/, "")}/`;
/** Keep the link well under URL limits; longer prompts are copied instead. */
const MAX_PREFILL = 1800;

/** Opens Ebenezer AI with the prompt pre-filled (and copies it, in case it is too long for a link). */
function OpenInAi({ prompt, slug }: { prompt: string; slug: string }) {
  const t = useNxT();
  const [note, setNote] = useState("");
  if (!prompt) return null;
  const tooLong = prompt.length > MAX_PREFILL;
  const href = `${AI_URL}?mode=general&prefill=${encodeURIComponent(tooLong ? prompt.slice(0, MAX_PREFILL) : prompt)}`;
  return (
    <>
      <a
        className="nx-btn nx-btn-primary"
        href={href}
        target="_blank"
        rel="noopener"
        onClick={async () => {
          trackNetworkEvent("tool_complete", { tool: slug, action: "open_ai" });
          if (tooLong) {
            try {
              await navigator.clipboard.writeText(prompt);
              setNote(t("The full prompt was copied — paste it into the chat."));
            } catch {
              setNote(t("This prompt is long — copy it and paste it into the chat."));
            }
          }
        }}
      >
        {t("Open in Ebenezer AI")} ↗
      </a>
      {note ? <span className="nx-hint">{note}</span> : null}
    </>
  );
}

const ROLES = [tx("Expert copywriter"), tx("Senior developer"), tx("SEO strategist"), tx("Product marketer"), tx("Technical writer"), tx("Teacher / tutor"), tx("Business consultant")];
const TONES = [tx("Professional"), tx("Friendly"), tx("Persuasive"), tx("Concise"), tx("Educational")];
const FORMATS = [tx("Bullet list"), tx("Step-by-step"), tx("Blog outline"), tx("Email"), tx("Social post"), tx("Table"), tx("Short paragraph")];
const LANGS = ["English", "Hindi", "Tamil", "Telugu", "Malayalam", "Kannada", "Bengali", "Marathi", "Gujarati", "Punjabi", "Urdu", "Spanish", "French", "Arabic", "German", "Portuguese", "Russian", "Japanese", "Korean", "Chinese", "Turkish", "Indonesian"];

export function AiPromptGenerator({ slug }: { slug: string }) {
  const [goal, setGoal] = useState("");
  const [role, setRole] = useState(ROLES[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [lang, setLang] = useState("English");
  const [audience, setAudience] = useState("");
  const [context, setContext] = useState("");
  const [constraints, setConstraints] = useState("");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  const generate = () => {
    if (!goal.trim()) {
      setOut("");
      return setError("Describe what you want the AI to do first.");
    }
    setError("");
    const prompt = [
      `You are a ${role.toLowerCase()}.`,
      "",
      `## Task`,
      goal.trim(),
      context.trim() ? `\n## Context\n${context.trim()}` : "",
      "",
      `## Requirements`,
      audience.trim() ? `- Audience: ${audience.trim()}` : "",
      `- Tone: ${tone.toLowerCase()}`,
      `- Format: ${format.toLowerCase()}`,
      `- Write in ${lang}`,
      ...constraints
        .split(/\n|;/)
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => `- ${c}`),
      "- Be specific and actionable; avoid filler",
      "- If key information is missing, ask up to 3 short questions before answering",
    ]
      .filter((l, i, a) => l !== "" || a[i - 1] !== "")
      .join("\n")
      .trim();
    setOut(prompt);
    trackNetworkEvent("tool_complete", { tool: slug, action: "generate" });
  };

  return (
    <Panel>
      <Field label="What should the AI do?">
        <textarea
          className="nx-textarea"
          style={{ minHeight: 90 }}
          value={goal}
          placeholder="Write a launch email for our new billing app for small shops"
          onChange={(e) => setGoal(e.target.value)}
        />
      </Field>
      <Field label="Background / context (optional)">
        <textarea className="nx-textarea" style={{ minHeight: 70 }} value={context} onChange={(e) => setContext(e.target.value)} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.75rem" }}>
        <Field label="Role">
          <select className="nx-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <Options items={ROLES} />
          </select>
        </Field>
        <Field label="Tone">
          <select className="nx-select" value={tone} onChange={(e) => setTone(e.target.value)}>
            <Options items={TONES} />
          </select>
        </Field>
        <Field label="Format">
          <select className="nx-select" value={format} onChange={(e) => setFormat(e.target.value)}>
            <Options items={FORMATS} />
          </select>
        </Field>
        <Field label="Answer language">
          <select className="nx-select" value={lang} onChange={(e) => setLang(e.target.value)}>
            {LANGS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Audience (optional)">
        <input className="nx-input" value={audience} onChange={(e) => setAudience(e.target.value)} />
      </Field>
      <Field label="Rules (optional, one per line)">
        <textarea className="nx-textarea" style={{ minHeight: 60 }} value={constraints} placeholder="Under 150 words" onChange={(e) => setConstraints(e.target.value)} />
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={generate}>Generate</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
        <OpenInAi prompt={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      <Field label="Prompt">
        <textarea className="nx-textarea" style={{ minHeight: 200 }} value={out} readOnly />
      </Field>
    </Panel>
  );
}

/* ─── Prompt formatter ─── */

function structurePrompt(raw: string): string {
  const lines = raw
    .split(/\n+/)
    .flatMap((l) => (l.length > 220 ? l.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [l] : [l]))
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  const role: string[] = [];
  const task: string[] = [];
  const format: string[] = [];
  const rules: string[] = [];
  const context: string[] = [];
  for (const l of lines) {
    if (/^(you are|act as|as an?|pretend)/i.test(l)) role.push(l);
    else if (/\b(format|table|bullet|json|markdown|words?|characters?|paragraphs?|headings?|output)\b/i.test(l) && l.length < 160) format.push(l);
    else if (/^(don'?t|do not|never|always|avoid|must|only|make sure|keep)\b/i.test(l)) rules.push(l);
    else if (/^(write|create|make|generate|explain|summari[sz]e|list|draft|give|help|tell|translate|rewrite|analy[sz]e|compare|plan|suggest|build|design|find|review)\b/i.test(l) || /\?$/.test(l)) task.push(l);
    else context.push(l);
  }
  if (!task.length && context.length) task.push(context.shift() as string);
  const sec = (title: string, items: string[], bullet = true) =>
    items.length ? [`## ${title}`, ...items.map((i) => (bullet ? `- ${i}` : i)), ""] : [];
  return [
    ...(role.length ? [`## Role`, role.join(" "), ""] : []),
    ...sec("Task", task, task.length > 1),
    ...sec("Context", context),
    ...sec("Output format", format),
    ...sec("Rules", rules),
    "## Before you answer",
    "- If anything important is unclear, ask first",
    "- List any assumptions you made at the end",
  ]
    .join("\n")
    .trim();
}

export function PromptFormatter({ slug }: { slug: string }) {
  const [raw, setRaw] = useState("");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  return (
    <Panel>
      <Field label="Raw prompt / notes" hint="Paste messy notes — lines are sorted into Role, Task, Context, Output format and Rules.">
        <textarea
          className="nx-textarea"
          value={raw}
          placeholder={"act as a travel planner\nwe are 2 adults going to Kerala in December, budget 40k\nmake a 5 day itinerary\nformat as a table\ndon't include flights"}
          onChange={(e) => setRaw(e.target.value)}
        />
      </Field>
      <Toolbar>
        <PrimaryBtn
          onClick={() => {
            if (!raw.trim()) {
              setOut("");
              return setError("Paste your prompt or notes first.");
            }
            setError("");
            setOut(structurePrompt(raw));
            trackNetworkEvent("tool_complete", { tool: slug, action: "format" });
          }}
        >
          Format
        </PrimaryBtn>
        <CopyButton text={out} slug={slug} />
        <OpenInAi prompt={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      <Field label="Formatted prompt">
        <textarea className="nx-textarea" style={{ minHeight: 200 }} value={out} readOnly />
      </Field>
    </Panel>
  );
}

/* ─── Text helper ─── */

const WORDY: [RegExp, string][] = [
  [/\bin order to\b/gi, "to"],
  [/\bdue to the fact that\b/gi, "because"],
  [/\bowing to the fact that\b/gi, "because"],
  [/\bin spite of the fact that\b/gi, "although"],
  [/\bat this point in time\b/gi, "now"],
  [/\bat the present time\b/gi, "now"],
  [/\bin the event that\b/gi, "if"],
  [/\bfor the purpose of\b/gi, "for"],
  [/\bwith regard to\b/gi, "about"],
  [/\bwith reference to\b/gi, "about"],
  [/\bin regard to\b/gi, "about"],
  [/\bin the near future\b/gi, "soon"],
  [/\ba large number of\b/gi, "many"],
  [/\ba majority of\b/gi, "most"],
  [/\bprior to\b/gi, "before"],
  [/\bsubsequent to\b/gi, "after"],
  [/\bin close proximity to\b/gi, "near"],
  [/\bhas the ability to\b/gi, "can"],
  [/\bis able to\b/gi, "can"],
  [/\bmake a decision\b/gi, "decide"],
  [/\bgive consideration to\b/gi, "consider"],
  [/\butili[sz]e\b/gi, "use"],
  [/\butili[sz]ation\b/gi, "use"],
  [/\bapproximately\b/gi, "about"],
  [/\bdemonstrate\b/gi, "show"],
  [/\bcommence\b/gi, "start"],
  [/\bterminate\b/gi, "end"],
  [/\bfacilitate\b/gi, "help"],
  [/\bendeavou?r\b/gi, "try"],
  [/\bascertain\b/gi, "find out"],
  [/\bpurchase\b/gi, "buy"],
  [/\bsufficient\b/gi, "enough"],
  [/\bassistance\b/gi, "help"],
  [/\bnumerous\b/gi, "many"],
  [/\bindividuals\b/gi, "people"],
  [/\bobtain\b/gi, "get"],
  [/\brequire\b/gi, "need"],
  [/\bkindly\b/gi, "please"],
  [/\bdo the needful\b/gi, "take the necessary action"],
  [/\bplease revert\b/gi, "please reply"],
  [/\brevert back\b/gi, "reply"],
];
const FILLER = /\b(very|really|basically|actually|just|quite|literally|totally|simply|in fact|of course|needless to say|it is important to note that|it should be noted that|as a matter of fact)\b[,]?\s*/gi;

function keepCase(orig: string, rep: string): string {
  return orig.charAt(0) === orig.charAt(0).toUpperCase() && orig.charAt(0) !== orig.charAt(0).toLowerCase()
    ? rep.charAt(0).toUpperCase() + rep.slice(1)
    : rep;
}

function tidy(s: string): string {
  return s
    .replace(/[ \t]+/g, " ")
    .replace(/ +([,.!?;:])/g, "$1")
    .replace(/([,;:])(?=[^\s\d])/g, "$1 ")
    .replace(/([!?.]){2,}/g, (m) => (m.startsWith(".") && m.length === 3 ? m : m[0]))
    .replace(/\bi\b/g, "I")
    .replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (_m, p: string, c: string) => p + c.toUpperCase())
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .replace(/([^.!?:\n"')\]])$/, "$1.")
    .trim();
}

type HelperMode = "tidy" | "simplify" | "shorten" | "expand" | "formal" | "friendly";
const AI_MODES: HelperMode[] = ["expand", "formal", "friendly"];
const AI_INSTRUCTION: Record<string, string> = {
  expand: "Expand the text below with more detail, examples and explanation. Keep the meaning and my voice; do not invent facts.",
  formal: "Rewrite the text below in a polite, professional tone. Keep it the same length and keep all facts.",
  friendly: "Rewrite the text below in a warm, friendly, conversational tone. Keep all facts.",
};

export function AiTextHelper({ slug }: { slug: string }) {
  const t = useNxT();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<HelperMode>("tidy");
  const [out, setOut] = useState("");
  const [info, setInfo] = useState<{ before: number; after: number; changes: number } | null>(null);
  const [error, setError] = useState("");

  const isAi = AI_MODES.includes(mode);
  const aiPrompt = text.trim() && isAi ? `${AI_INSTRUCTION[mode]}\n\n"""\n${text.trim()}\n"""` : "";

  const run = () => {
    const src = text.trim();
    if (!src) {
      setOut("");
      setInfo(null);
      return setError("Type or paste some text first.");
    }
    setError("");
    if (isAi) {
      setOut(aiPrompt);
      setInfo(null);
      trackNetworkEvent("tool_complete", { tool: slug, action: mode });
      return;
    }
    let changes = 0;
    let r = src;
    if (mode === "simplify" || mode === "shorten") {
      for (const [re, rep] of WORDY) {
        r = r.replace(re, (m) => {
          changes++;
          return keepCase(m, rep);
        });
      }
    }
    if (mode === "shorten") {
      r = r.replace(FILLER, () => {
        changes++;
        return "";
      });
      r = r.replace(/\b(\w+)\s+\1\b/gi, (_m, w: string) => {
        changes++;
        return w;
      });
    }
    const tidied = tidy(r);
    if (mode === "tidy" && tidied !== r) changes += 1;
    r = tidied;
    setOut(r);
    const wc = (s: string) => (s.match(new RegExp(String.raw`[\p{L}\p{N}]+`, "gu")) || []).length;
    setInfo({ before: wc(src), after: wc(r), changes });
    trackNetworkEvent("tool_complete", { tool: slug, action: mode });
  };

  return (
    <Panel>
      <Field label="Text">
        <textarea className="nx-textarea" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <Field label="What to do">
        <select
          className="nx-select"
          value={mode}
          onChange={(e) => {
            setMode(e.target.value as HelperMode);
            setOut("");
            setInfo(null);
          }}
        >
          <Options
            items={[
              { value: "tidy", label: tx("Tidy up (spacing, capitals, punctuation)") },
              { value: "simplify", label: tx("Simplify wordy phrases") },
              { value: "shorten", label: tx("Shorten (remove filler words)") },
              { value: "expand", label: tx("Expand with more detail (uses Ebenezer AI)") },
              { value: "formal", label: tx("Make it formal (uses Ebenezer AI)") },
              { value: "friendly", label: tx("Make it friendly (uses Ebenezer AI)") },
            ]}
          />
        </select>
      </Field>
      <p className="nx-hint">
        {isAi
          ? t("This needs a language model. We prepare the prompt — open it in Ebenezer AI to get the result.")
          : t("Runs instantly in your browser. Works best for English text.")}
      </p>
      <Toolbar>
        <PrimaryBtn onClick={run}>{isAi ? t("Prepare prompt") : t("Improve text")}</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
        {isAi ? <OpenInAi prompt={aiPrompt} slug={slug} /> : null}
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {info ? (
        <Stats
          items={[
            { label: "Words before", value: info.before },
            { label: "Words after", value: info.after },
            { label: "Changes", value: info.changes },
          ]}
        />
      ) : null}
      {info && info.changes === 0 && out === text.trim() ? <Result>{t("Your text already looks clean — no changes needed.")}</Result> : null}
      <Field label={isAi ? "Prompt for Ebenezer AI" : "Result"}>
        <textarea className="nx-textarea" value={out} readOnly />
      </Field>
    </Panel>
  );
}

/* ─── Content outline ─── */

const OUTLINE_TYPES: Record<string, (t: string, a: string) => string[]> = {
  guide: (t, a) => [
    `What is ${t}? (a plain-language definition)`,
    `Why ${t} matters for ${a}`,
    `What you need before you start`,
    `Step-by-step: how to get started with ${t}`,
    `Real examples of ${t}`,
    `Common mistakes with ${t} and how to avoid them`,
    `Tools and resources for ${t}`,
    `Advanced tips once you have the basics`,
    `Checklist: ${t} at a glance`,
    `FAQs about ${t}`,
    `Costs, time and effort to expect`,
    `Conclusion and next step`,
  ],
  listicle: (t, a) => [
    `Why ${a} should care about ${t}`,
    `How we chose these`,
    `#1 — the top pick (who it suits, pros, cons)`,
    `#2 — the best budget option`,
    `#3 — the best for beginners`,
    `#4 — the best for advanced users`,
    `#5 — a lesser-known option worth trying`,
    `Comparison table`,
    `How to pick the right one for you`,
    `FAQs about ${t}`,
    `Final verdict`,
    `Related reading`,
  ],
  comparison: (t, a) => [
    `Quick verdict (for readers in a hurry)`,
    `What ${t} compares and who it is for (${a})`,
    `Feature-by-feature comparison table`,
    `Pricing and value`,
    `Ease of use`,
    `Performance and reliability`,
    `Support, security and privacy`,
    `Pros and cons of each`,
    `Which one should you choose? (by use case)`,
    `Alternatives to consider`,
    `FAQs`,
    `Conclusion`,
  ],
  howto: (t, a) => [
    `What you will achieve (and how long it takes)`,
    `What you need`,
    `Step 1 — prepare`,
    `Step 2 — set up`,
    `Step 3 — do the main task: ${t}`,
    `Step 4 — check the result`,
    `Step 5 — fix common problems`,
    `Tips from experience for ${a}`,
    `What to do next`,
    `FAQs`,
    `Summary`,
    `Printable checklist`,
  ],
};

export function AiContentOutline({ slug }: { slug: string }) {
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("");
  const [kind, setKind] = useState("guide");
  const [sections, setSections] = useState("8");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  const generate = () => {
    const tp = topic.trim();
    if (!tp) {
      setOut("");
      return setError("Enter a topic first.");
    }
    const n = parseNum(sections);
    if (n == null || n < 3 || n > 12) return setError("Choose between 3 and 12 sections.");
    setError("");
    const aud = audience.trim() || "beginners";
    const heads = OUTLINE_TYPES[kind](tp, aud).slice(0, Math.round(n));
    const outline = [
      `# ${tp}`,
      `Audience: ${aud}`,
      `Suggested length: ${Math.round(n) * 180}–${Math.round(n) * 250} words`,
      "",
      "## Intro",
      `- Hook: a problem ${aud} recognise`,
      `- Promise: what they will know or be able to do after reading`,
      "",
      ...heads.flatMap((h, i) => [`## ${i + 1}. ${h}`, "- Key point:", "- Example or data:", "- Takeaway:", ""]),
      "## Call to action",
      "- One clear next step for the reader",
    ].join("\n");
    setOut(outline);
    trackNetworkEvent("tool_complete", { tool: slug, action: "generate" });
  };

  const draftPrompt = out ? `Write the full article for this outline. Fill every key point with specific, accurate detail and examples.\n\n${out}` : "";

  return (
    <Panel>
      <Field label="Topic">
        <input className="nx-input" value={topic} placeholder="GST billing for small shops" onChange={(e) => setTopic(e.target.value)} />
      </Field>
      <Field label="Audience">
        <input className="nx-input" value={audience} placeholder="shop owners in India" onChange={(e) => setAudience(e.target.value)} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <Field label="Article type">
          <select className="nx-select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <Options
              items={[
                { value: "guide", label: tx("Complete guide") },
                { value: "howto", label: tx("How-to tutorial") },
                { value: "listicle", label: tx("Best-of list") },
                { value: "comparison", label: tx("Comparison / review") },
              ]}
            />
          </select>
        </Field>
        <Field label="Sections (3–12)">
          <input className="nx-input" type="number" min={3} max={12} value={sections} onChange={(e) => setSections(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={generate}>Generate</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
        <GhostBtn
          disabled={!out}
          onClick={() => {
            downloadText("outline.md", out, "text/markdown");
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
        <OpenInAi prompt={draftPrompt} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      <Field label="Outline">
        <textarea className="nx-textarea" style={{ minHeight: 240 }} value={out} readOnly />
      </Field>
    </Panel>
  );
}

/* ─── SEO brief ─── */

const INTENTS = [tx("Informational"), tx("Commercial"), tx("Transactional"), tx("Navigational")];

function titleCase(s: string) {
  return s.replace(new RegExp(String.raw`\p{L}[\p{L}\p{M}']*`, "gu"), (w) => w.charAt(0).toUpperCase() + w.slice(1));
}

export function AiSeoBrief({ slug }: { slug: string }) {
  const t = useNxT();
  const [keyword, setKeyword] = useState("");
  const [secondary, setSecondary] = useState("");
  const [intent, setIntent] = useState(INTENTS[0]);
  const [year] = useState(() => new Date().getFullYear());

  const brief = useMemo(() => {
    const raw = keyword.trim();
    if (!raw) return "";
    const kw = raw.toLowerCase();
    const K = titleCase(raw);
    const sec = secondary
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const titles =
      intent === "Commercial"
        ? [`Best ${K} in ${year}: Tested and Compared`, `${K}: Top Picks, Prices and Pros & Cons`, `How to Choose the Right ${K} (Buyer's Guide)`]
        : intent === "Transactional"
          ? [`${K} — Compare Prices and Buy Online`, `Get ${K} Today: Plans, Pricing and Offers`, `${K}: Fast, Simple and Affordable`]
          : intent === "Navigational"
            ? [`${K}: Official Links, Login and Help`, `${K} — Everything in One Place`, `${K}: Quick Guide and Support`]
            : [`${K}: A Practical Guide for ${year}`, `What Is ${K}? Explained With Examples`, `How to Use ${K}: Step-by-Step`];
    const desc =
      intent === "Commercial" || intent === "Transactional"
        ? `Compare ${kw} options, prices and features. See our top picks and choose the right one for you in minutes.`
        : `Learn ${kw} with clear steps, real examples and expert tips. Everything you need to get started, in one guide.`;
    const outline =
      intent === "Commercial"
        ? ["Quick picks", "How we evaluated", "Detailed reviews", "Comparison table", "Buying guide", "FAQ"]
        : intent === "Transactional"
          ? ["Product / offer summary", "Pricing and plans", "What is included", "How to buy / sign up", "Guarantees and support", "FAQ"]
          : intent === "Navigational"
            ? ["Quick links", "How to log in / get access", "Common problems", "Contact and support", "FAQ"]
            : [`What ${kw} means`, "Why it matters", "Step-by-step process", "Examples and templates", "Mistakes and fixes", "FAQ"];
    return [
      `# SEO content brief: ${raw}`,
      "",
      `Primary keyword: ${raw}`,
      `Secondary keywords: ${sec.length ? sec.join(", ") : "(add 3–6 related terms)"}`,
      `Search intent: ${intent}`,
      "",
      "## Title ideas",
      ...titles.map((x, i) => `${i + 1}. ${x} (${Array.from(x).length} chars)`),
      "",
      "## Meta description draft",
      `${desc} (${Array.from(desc).length} chars)`,
      "",
      "## Suggested URL",
      `/${kw.replace(new RegExp(String.raw`[^\p{L}\p{M}\p{N}]+`, "gu"), "-").replace(/^-|-$/g, "")}`,
      "",
      "## H2 outline",
      ...outline.map((h, i) => `${i + 1}. ${h}`),
      "",
      "## On-page checklist",
      `- Use "${raw}" in the H1, the first 100 words and one H2`,
      ...(sec.length ? [`- Work in: ${sec.join(", ")} (naturally, once or twice each)`] : []),
      "- Link to 2–4 related pages on your site",
      "- Add descriptive alt text to every image",
      "- Answer 3–5 real questions in the FAQ section",
      "- Title ≈ 50–60 characters, description ≈ 120–160 characters",
    ].join("\n");
  }, [keyword, secondary, intent, year]);

  const aiPrompt = brief ? `Using this SEO brief, write the full article. Make it accurate, specific and genuinely helpful.\n\n${brief}` : "";

  return (
    <Panel>
      <Field label="Primary keyword">
        <input className="nx-input" value={keyword} placeholder="gst billing software" onChange={(e) => setKeyword(e.target.value)} />
      </Field>
      <Field label="Secondary keywords (comma-separated)">
        <input className="nx-input" value={secondary} onChange={(e) => setSecondary(e.target.value)} />
      </Field>
      <Field label="Search intent">
        <select className="nx-select" value={intent} onChange={(e) => setIntent(e.target.value)}>
          <Options items={INTENTS} />
        </select>
      </Field>
      <Toolbar>
        <CopyButton text={brief} slug={slug} />
        <GhostBtn
          disabled={!brief}
          onClick={() => {
            downloadText("seo-brief.md", brief, "text/markdown");
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
        <OpenInAi prompt={aiPrompt} slug={slug} />
      </Toolbar>
      {brief ? (
        <Field label="Brief">
          <textarea className="nx-textarea" style={{ minHeight: 260 }} value={brief} readOnly />
        </Field>
      ) : (
        <Result>{t("Type a keyword — the brief builds as you type.")}</Result>
      )}
    </Panel>
  );
}
