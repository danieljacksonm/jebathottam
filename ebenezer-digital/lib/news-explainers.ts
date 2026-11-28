/**
 * Original news explainers (news.ebenezerdigital.info only).
 * Written by scripts/news-explainer-writer.ts into data/news-explainers/explainers.json
 * (atomic writes). The app reads the file with an mtime cache — no build needed for new posts.
 *
 * Body format: one block per array item so the 21-locale translation chain can translate each
 * block on its own. Block prefixes: "## " heading, "- " bullet item, "1. " numbered item.
 * The first block is the lead ("quick answer"). No inline Markdown.
 */
import fs from "fs";

export const EXPLAINER_DESK = "Ebenezer News Explainer Desk";
export const EXPLAINER_ROLE = "Explainers are written from our published summary and its cited sources, then checked against them.";

export type NewsExplainer = {
  id: string;
  slug: string;
  title: string;
  dek: string;
  body: string[];
  region: string;
  topic: string;
  location: string;
  publishedAt: string;
  updatedAt: string;
  coverImage: string;
  imageCredit?: { provider: string; creator?: string; pageUrl: string; license: string };
  /** The source-based summary this explains (always kept published + indexed). */
  summarySlug: string;
  summaryRegion: string;
  summaryTitle: string;
  sourceUrl?: string;
  sourceLabel?: string;
  status: "published" | "draft";
  provider?: string;
};

/** Runtime-only path (kept out of the build file tracer, which otherwise walks data/). */
function explainerFile(): string {
  const root = process.env.EBEN_DATA_DIR || `${process.cwd()}/data`;
  return `${root}/news-explainers/explainers.json`;
}
export const explainerFilePath = explainerFile;

let memo: { mtime: number; items: NewsExplainer[] } | null = null;

export function loadExplainers(): NewsExplainer[] {
  try {
    const st = fs.statSync(explainerFile());
    if (memo && memo.mtime === st.mtimeMs) return memo.items;
    const raw = JSON.parse(fs.readFileSync(explainerFile(), "utf8")) as { items?: NewsExplainer[] };
    const items = Array.isArray(raw.items) ? raw.items : [];
    memo = { mtime: st.mtimeMs, items };
    return items;
  } catch {
    return memo?.items || [];
  }
}

export function listPublishedExplainers(): NewsExplainer[] {
  return loadExplainers().filter((e) => e.status === "published");
}

export function getExplainerBySlug(slug: string): NewsExplainer | undefined {
  return listPublishedExplainers().find((e) => e.slug === slug);
}

/** Published explainer for a source summary (for the "Read the explainer" link). */
export function explainerForSummary(summarySlug: string): NewsExplainer | undefined {
  return listPublishedExplainers().find((e) => e.summarySlug === summarySlug);
}

/** Block prefix kept out of machine translation and restored afterwards. */
export const EXPLAINER_BLOCK_PREFIX = /^(#{2,3}\s+|[-*]\s+|\d+\.\s+)/;
