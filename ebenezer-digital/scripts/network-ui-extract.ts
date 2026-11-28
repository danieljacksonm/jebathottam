/**
 * Build data/i18n/network-ui/en.json — every English string the .net (/network) UI can show.
 *   { client: string[], server: string[] }
 * client = strings rendered by "use client" components (sent to the browser per locale),
 * server = everything else (server components, metadata, guide bodies).
 *
 * Sources: t("…") / tx("…") calls, tool-ui props (label/hint/Btn children/ErrorMsg),
 * setError/fail("…") messages, the tool registry, guides and category labels.
 * Run: npx tsx scripts/network-ui-extract.ts
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "fs";
import path from "path";
import { NETWORK_TOOLS } from "../lib/network/registry";
import { NETWORK_GUIDES } from "../lib/network/guides";
import { CATEGORY_LABELS } from "../lib/network/types";
import { markdownSegments } from "../lib/network/i18n";

const ROOT = process.cwd();
const DIRS = ["app/network", "components/network", "lib/network"];

function walk(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  return readdirSync(abs).flatMap((name) => {
    const rel = path.join(dir, name);
    if (name === "vendor" || name === "node_modules") return [];
    if (statSync(path.join(ROOT, rel)).isDirectory()) return walk(rel);
    return /\.(tsx?|jsx?)$/.test(name) && !name.endsWith(".d.ts") ? [rel] : [];
  });
}

const STR = String.raw`"((?:[^"\\\n]|\\.)*)"`;
const unq = (s: string) => {
  try {
    return JSON.parse(`"${s}"`) as string;
  } catch {
    return s;
  }
};

/** Looks like human-readable English (not a CSS value, class, path, code token…). */
function human(s: string): boolean {
  const v = s.trim();
  if (v.length < 2 || !/[A-Za-z]{2}/.test(v)) return false;
  if (/^(https?:|\/|\.|#|var\(|nx-|image\/|application\/|text\/)/.test(v)) return false;
  if (/^[a-z0-9_-]+$/.test(v) && !/^(lower case|kebab-case)$/.test(v)) return false; // identifiers
  if (/^[\d.]+(px|rem|em|%)(\s|$)|^[\d.\s]+$|^[a-z-]+:\s|\dpx solid\b|^\d+px\b/.test(v)) return false; // CSS values
  if (/[<>=]{1}/.test(v) && !/\{[a-z]+\}/i.test(v) && !/<p>/.test(v)) return false;
  if (/^[A-Z0-9/ .+_-]+$/.test(v) && !/ /.test(v.trim())) return false; // JSON, HEX, WPA… stay as-is
  if (/^(robots\.txt|og:|twitter:)/.test(v)) return false;
  return true;
}

function extract(src: string, isToolFile: boolean): string[] {
  const out: string[] = [];
  const add = (s: string) => {
    const u = unq(s);
    if (human(u)) out.push(u);
  };
  const pats = [
    new RegExp(String.raw`\b(?:t|tx|tr)\(\s*${STR}`, "g"),
    new RegExp(String.raw`\b(?:label|hint|title|aria-label)\s*=\s*${STR}`, "g"),
    new RegExp(String.raw`\b(?:setError|setErr|setRunError|fail)\(\s*${STR}`, "g"),
  ];
  if (isToolFile) {
    pats.push(new RegExp(String.raw`\blabel:\s*${STR}`, "g"));
    pats.push(/<(?:PrimaryBtn|GhostBtn|ErrorMsg|Result)\b(?:=>|[^>])*>\s*([^<{}][^<{}]*?)\s*<\//g);
  }
  // Strings anywhere inside setError(…)/fail(…)/label={…} single-line expressions (ternaries)
  for (const m of Array.from(src.matchAll(/\b(?:setError|setErr|fail|label=\{)\(?([^;\n]*)/g))) {
    for (const s of Array.from(m[1].matchAll(new RegExp(STR, "g")))) add(s[1]);
  }
  for (const re of pats) for (const m of Array.from(src.matchAll(re))) add(m[1]);
  if (isToolFile) {
    // Strings inside <ErrorMsg>{ … }</ErrorMsg> expressions
    for (const m of Array.from(src.matchAll(/<ErrorMsg>\{([\s\S]*?)\}<\/ErrorMsg>/g))) {
      for (const s of Array.from(m[1].matchAll(new RegExp(STR, "g")))) add(s[1]);
    }
    // Options items={[ "…" ]} (plain string arrays)
    for (const m of Array.from(src.matchAll(/<Options items=\{\[([^\]]*)\]\}/g))) {
      for (const s of Array.from(m[1].matchAll(new RegExp(STR, "g")))) add(s[1]);
    }
  }
  return out;
}

const client = new Set<string>();
const server = new Set<string>();

for (const file of DIRS.flatMap(walk)) {
  const src = readFileSync(path.join(ROOT, file), "utf8");
  const isClient = /^\s*["']use client["']/.test(src);
  const isTool = file.includes("components/network/tools/");
  for (const s of extract(src, isTool)) (isClient ? client : server).add(s);
}

for (const label of Object.values(CATEGORY_LABELS)) client.add(label);
for (const tool of NETWORK_TOOLS) {
  client.add(tool.name);
  client.add(tool.description);
  [tool.seoTitle, tool.seoDescription, ...tool.howItWorks, ...tool.features, ...tool.faqs.flatMap((f) => [f.q, f.a])].forEach((s) =>
    server.add(s)
  );
}
for (const g of NETWORK_GUIDES) {
  [g.title, g.excerpt, g.category, g.seoTitle, g.seoDescription, ...markdownSegments(g.content)].forEach((s) => server.add(s));
}

Array.from(client).forEach((s) => server.delete(s));
const sort = (s: Set<string>) => Array.from(s).filter((x) => x.trim()).sort((a, b) => a.localeCompare(b));
const en = { client: sort(client), server: sort(server) };
mkdirSync(path.join(ROOT, "data/i18n/network-ui"), { recursive: true });
writeFileSync(path.join(ROOT, "data/i18n/network-ui/en.json"), JSON.stringify(en, null, 1) + "\n");
console.log(`[network-ui-extract] client=${en.client.length} server=${en.server.length}`);
