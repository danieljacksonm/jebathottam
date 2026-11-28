/**
 * Write ONE detailed English shopper guide for products.ebenezerdigital.com.
 * Uses local Ollama qwen2.5:1.5b. Does not translate. Does not call Groq.
 * Skips a link when a guide for it already exists.
 */
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const ROOT = process.cwd();
const LINKS_FILE = path.join(ROOT, "data", "amazon-shopper-links.json");
const CATALOG_FILE = path.join(ROOT, "data", "catalog.json");
const QUEUE_FILE = path.join(ROOT, "data", "catalog-guide-translate-queue.json");
const MODEL = process.env.OLLAMA_GUIDE_MODEL || "qwen2.5:1.5b";
const OLLAMA = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");

const LOCALES = [
  "hi", "ta", "te", "ml", "kn", "bn", "mr", "gu", "pa", "ur",
  "es", "fr", "ar", "de", "pt", "ru", "ja", "ko", "zh", "tr", "id",
];

const BANNED = [
  /₹/,
  /\bRs\.?\s*\d/i,
  /\bINR\b/i,
  /\brupees?\b/i,
  /\bASIN\b/i,
  /\/dp\//i,
  /\bB0[A-Z0-9]{8,}\b/,
  /★|⭐/,
  /\b\d(?:\.\d)?\s*\/\s*5\b/,
  /star ratings?/i,
  /rank(?:s|ed)?\s+(?:first|#\s*1|number one)/i,
  /we (?:are|rank) (?:the )?best/i,
  /#\s*1\b/,
  /number[- ]one (?:site|guide|store)/i,
];

function newsBusy() {
  try {
    const out = execSync("ps -eo args", { encoding: "utf8" });
    return /translate-news-missing|translate-catalog-guides/.test(out);
  } catch {
    return false;
  }
}

function availableMb() {
  try {
    const out = execSync("free -m", { encoding: "utf8" });
    const line = out.split("\n").find((l) => l.startsWith("Mem:"));
    if (!line) return 0;
    const parts = line.trim().split(/\s+/);
    return Number(parts[6] || 0);
  } catch {
    return 0;
  }
}

function readJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function mostlyEnglish(text) {
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  const other = (text.match(/[^\x00-\x7F]/g) || []).length;
  return letters > 120 && other < Math.max(8, letters * 0.04);
}

function dirty(text) {
  return BANNED.some((re) => re.test(text));
}

function stripBanned(text) {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence && !dirty(sentence))
    .join(" ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanModel(text) {
  let t = String(text || "").replace(/```[\s\S]*?```/g, " ").trim();
  t = t.replace(/^#\s+/gm, "");
  t = t.replace(/\n{3,}/g, "\n\n").trim();
  return t;
}

async function ollama(prompt) {
  const res = await fetch(`${OLLAMA}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      prompt,
      stream: false,
      options: { temperature: 0.3, num_predict: 480 },
    }),
    signal: AbortSignal.timeout(180000),
  });
  if (!res.ok) throw new Error(`ollama http ${res.status}`);
  const data = await res.json();
  return cleanModel(data.response || "");
}

async function writeSection(link, heading, instruction) {
  const prompt = `You write honest shopping guides for readers in India.
Topic: ${link.topic}
Audience: ${link.audience}
Section heading to write about: ${heading}
Task: ${instruction}

Rules:
- English only.
- 130 to 180 words.
- Plain prose paragraphs. No title line. No markdown heading. No bullet list unless asked.
- Do not invent prices, discounts, star ratings, ASINs, or specific product model names.
- Do not claim this website ranks first or is the best.
- Do not include any URL.
- Do not mention brands of laptops, books, or software by model number.
- Teach the shopper what to look for. If a fact is not given, say to read the Amazon.in listing.

Write the section now.`;

  let text = await ollama(prompt);
  if (dirty(text) || !mostlyEnglish(text) || text.split(/\s+/).length < 80) {
    text = await ollama(
      prompt +
        "\n\nThe previous attempt was rejected. Write again with no prices, no ratings, no model names, and at least 130 English words."
    );
  }
  text = stripBanned(text);
  if (dirty(text) || !mostlyEnglish(text) || text.split(/\s+/).length < 70) {
    throw new Error(`section rejected: ${heading}`);
  }
  return text;
}

function specsBlock(link) {
  const lines = link.checklist.map((item) => `- ${item}`).join("\n");
  return `## Key specs\nWe have not verified a single product listing for this guide, so this page does not state RAM sizes, storage sizes, prices, or star ratings. On Amazon.in, read these fields on the listing you open:\n${lines}\nIf a listing does not show one of those fields, treat it as unknown rather than guessing.`;
}

function shopBlock(link) {
  return `## Shop on Amazon.in\nThis is an affiliate roundup, not a hands-on review. Ebenezer Products may earn a commission if you buy through the link below, at no extra cost to you. We do not set the price, the review score, or the stock.\n\n[Browse “${link.searchLabel}” on Amazon.in](${link.url})`;
}

function queue(slug) {
  const q = readJson(QUEUE_FILE, { slugs: [], locales: LOCALES });
  if (!Array.isArray(q.slugs)) q.slugs = [];
  if (!q.slugs.includes(slug)) q.slugs.push(slug);
  q.locales = LOCALES;
  q.updatedAt = new Date().toISOString();
  fs.writeFileSync(QUEUE_FILE, JSON.stringify(q, null, 2));
}

async function main() {
  if (newsBusy()) {
    console.log("[amazon-guide] skip: news or catalog translate is running");
    return;
  }
  const ram = availableMb();
  if (ram > 0 && ram < 1400) {
    console.log(`[amazon-guide] skip: available RAM ${ram}MB`);
    return;
  }
  const pack = readJson(LINKS_FILE, null);
  if (!pack?.links?.length) throw new Error("missing links file");
  for (const link of pack.links) {
    if (!String(link.url).includes("tag=ebenezerdigit-21")) {
      throw new Error(`missing tag on ${link.id}`);
    }
    if (!String(link.url).startsWith("https://www.amazon.in/s?")) {
      throw new Error(`not a search URL: ${link.id}`);
    }
    if (!fs.existsSync(path.join(ROOT, "public", link.image.replace(/^\//, "")))) {
      throw new Error(`missing image ${link.image}`);
    }
  }

  const catalog = readJson(CATALOG_FILE, null);
  if (!catalog || !Array.isArray(catalog.guides)) throw new Error("catalog.json has no guides");
  const have = new Set(catalog.guides.map((g) => g.slug));
  const link = pack.links.find((l) => !have.has(l.slug));
  if (!link) {
    console.log("[amazon-guide] every link already has a guide");
    return;
  }

  console.log(`[amazon-guide] writing ${link.slug}`);
  const what = await writeSection(
    link,
    "What it is",
    "Explain what this kind of product or search is, and what the Amazon.in search is for. Make clear the reader still has to compare live listings."
  );
  const who = await writeSection(
    link,
    "Who it is for",
    "Describe who should use this search and who should skip it. Stay general."
  );
  const choose = await writeSection(
    link,
    "How to choose",
    "Give a practical sequence a shopper can follow on Amazon.in. No invented specifications."
  );
  const check = await writeSection(
    link,
    "What to check on the listing",
    "Explain how to read a listing: title, edition or format, seller, delivery type, and return text. Do not invent what a listing currently says."
  );
  const mistakes = await writeSection(
    link,
    "Common mistakes",
    "Warn about mixing up digital and physical versions, trusting a badge without reading details, and assuming a search result is a recommendation from us."
  );

  let content = [
    `## What it is\n${what}`,
    `## Who it is for\n${who}`,
    `## How to choose\n${choose}`,
    specsBlock(link),
    `## What to check on the listing\n${check}`,
    `## Common mistakes\n${mistakes}`,
    shopBlock(link),
  ].join("\n\n");

  content = content
    .split("\n")
    .filter((line) => !dirty(line))
    .join("\n");
  if (dirty(content)) {
    const hit = BANNED.find((re) => re.test(content));
    throw new Error("assembled guide failed honesty checks: " + (hit ? hit.toString() : "unknown"));
  }
  const words = content.split(/\s+/).length;
  if (words < 500) throw new Error(`guide too short: ${words} words`);

  const title = `How to choose: ${link.searchLabel}`;
  const excerpt = `A detailed affiliate guide for “${link.searchLabel}” on Amazon.in. It explains who it is for and how to choose. It does not invent prices, star ratings, or model specs.`;
  const guide = {
    id: `eben-${link.id}`,
    slug: link.slug,
    title,
    excerpt,
    content,
    categoryId: link.id.includes("laptop") ? "laptops" : undefined,
    relatedProductIds: [],
    seoTitle: `${title} (Amazon.in)`,
    seoDescription: excerpt.slice(0, 160),
    status: "published",
    updatedAt: new Date().toISOString(),
    image: link.image,
    imageAlt: link.imageAlt,
    affiliateUrl: link.url,
    source: "eben-ai",
  };

  catalog.guides.push(guide);
  catalog.updatedAt = new Date().toISOString();
  const tmp = `${CATALOG_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(catalog, null, 2));
  fs.renameSync(tmp, CATALOG_FILE);
  queue(link.slug);
  console.log(`[amazon-guide] saved ${link.slug} words=${words} title=${JSON.stringify(title)}`);
}

main().catch((err) => {
  console.error("[amazon-guide] failed:", err.message);
  process.exit(1);
});
