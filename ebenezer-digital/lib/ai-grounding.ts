/**
 * Eben AI grounding: tiny in-memory BM25 index over our own content
 * (services, insights, store, tools, .net tools, journal, news titles).
 * Built lazily, refreshed every 20 minutes, no external calls.
 */
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

export type GroundDoc = { title: string; url: string; text: string; kind: string; date?: number };
type Indexed = GroundDoc & { tf: Map<string, number>; len: number };
type Index = { docs: Indexed[]; df: Map<string, number>; avgLen: number; at: number };

const TTL_MS = 20 * 60_000;
let index: Index | null = null;
let building: Promise<Index> | null = null;

const STOP = new Set(
  "a an the and or of to in on for with at by from is are was were be been it this that these those what which who how why when where do does did can could should would will i you we my our your me us about into over under than then so as if not no yes please tell explain give show any some more most best get use using".split(
    " "
  )
);

const WORD_SPLIT = new RegExp("[^\\p{L}\\p{M}\\p{N}]+", "u");

export function tokenize(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .normalize("NFKC")
    .split(WORD_SPLIT)
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map((t) => (t.length > 4 && /^[a-z]+$/.test(t) ? t.replace(/(ing|ers|es|s)$/, "") : t));
}

function clip(s: string | undefined, n: number): string {
  const t = (s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

async function collect(): Promise<GroundDoc[]> {
  const out: GroundDoc[] = [];
  const safe = async (label: string, fn: () => Promise<void> | void) => {
    try {
      await fn();
    } catch (err) {
      console.warn(`[eben-ground] ${label} skipped:`, err instanceof Error ? err.message : err);
    }
  };
  const { SITE_NAV, journalArticleHref, newsArticleHref } = await import("@/lib/site-nav");

  await safe("services", async () => {
    const { SERVICE_LANDINGS } = await import("@/lib/services-catalog");
    for (const s of SERVICE_LANDINGS) {
      out.push({
        kind: "service",
        title: `${s.title} — Ebenezer Digital service`,
        url: `${SITE_NAV.home}/services/${s.slug}`,
        text: [s.forWho, s.value, s.capabilities.join("; "), s.tech.join(", "), s.faq.map((f) => `${f.q} ${f.a}`).join(" ")].join(" "),
      });
    }
  });

  await safe("insights", () => {
    const dir = join(process.cwd(), "data", "content");
    for (const f of readdirSync(dir)) {
      if (!/^studio-insights-.*\.article\.json$/.test(f)) continue;
      const d = JSON.parse(readFileSync(join(dir, f), "utf8")) as {
        slug?: string; title?: string; excerpt?: string; status?: string; indexable?: boolean; publishedAt?: string;
      };
      if (!d.slug || !d.title || (d.status && d.status !== "published")) continue;
      out.push({
        kind: "insight",
        title: d.title,
        url: `${SITE_NAV.home}/insights/${d.slug}`,
        text: d.excerpt || "",
        date: d.publishedAt ? Date.parse(d.publishedAt) : undefined,
      });
    }
  });

  await safe("store", async () => {
    const { STORE_PRODUCTS } = await import("@/app/products/data");
    for (const p of STORE_PRODUCTS) {
      if (p.status !== "published") continue;
      out.push({
        kind: "store",
        title: `${p.name} (Ebenezer Digital Store)`,
        url: `${SITE_NAV.store}/${p.slug}`,
        text: `${p.tagline} ${p.category} ${p.isFree ? "Free" : ""}`,
      });
    }
  });

  await safe("tools", async () => {
    const { TOOLS } = await import("@/app/tools/data");
    for (const t of TOOLS) {
      out.push({
        kind: "tool-review",
        title: `${t.name} — ${t.category} (Ebenezer Tools)`,
        url: `${SITE_NAV.tools}/${t.id}`,
        text: `${t.tagline} Best for: ${t.bestFor}. ${t.pricing.free ? t.pricing.freeLabel || "Free plan" : "No free plan"}${t.pricing.paid ? `; paid ${t.pricing.paid}` : ""}.`,
      });
    }
  });

  await safe("net-tools", async () => {
    const { getLiveTools } = await import("@/lib/network/registry");
    for (const t of getLiveTools()) {
      out.push({
        kind: "free-tool",
        title: `${t.name} — free online tool`,
        url: `${SITE_NAV.network}/tools/${t.slug}`,
        text: `${t.description} ${(t.keywords || []).join(" ")} ${((t as { synonyms?: string[] }).synonyms || []).join(" ")}`,
      });
    }
  });

  await safe("journal", async () => {
    const seen = new Set<string>();
    const { getPrisma, prismaEnabled } = await import("@/lib/prisma");
    if (prismaEnabled()) {
      const rows =
        (await getPrisma()?.journalPost.findMany({
          where: { status: "published" },
          orderBy: { publishedAt: "desc" },
          select: { slug: true, title: true, excerpt: true, category: true, publishedAt: true },
          take: 3000,
        })) || [];
      for (const r of rows) {
        seen.add(r.slug);
        out.push({
          kind: "journal",
          title: r.title,
          url: journalArticleHref(r.slug),
          text: `${r.category}. ${clip(r.excerpt, 400)}`,
          date: r.publishedAt.getTime(),
        });
      }
    }
    const { db } = await import("@/lib/db");
    for (const p of await db.getBlogPosts(true)) {
      if (seen.has(p.slug)) continue;
      out.push({
        kind: "journal",
        title: p.title,
        url: journalArticleHref(p.slug),
        text: `${p.category}. ${clip(p.excerpt, 400)}`,
        date: p.publishedAt ? new Date(p.publishedAt).getTime() : undefined,
      });
    }
  });

  await safe("news", async () => {
    const { listPublicNews } = await import("@/lib/news-service");
    for (const n of (await listPublicNews()).slice(0, 2500)) {
      out.push({
        kind: "news",
        title: n.title,
        url: newsArticleHref(n.slug, n.region),
        text: `${n.region} ${n.topic}. ${clip(n.dek, 300)}`,
        date: Date.parse(n.publishedAt),
      });
    }
  });

  return out;
}

async function build(): Promise<Index> {
  const docs: Indexed[] = [];
  const df = new Map<string, number>();
  let total = 0;
  for (const d of await collect()) {
    const toks = [...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.text)];
    if (!toks.length) continue;
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    tf.forEach((_v, t) => df.set(t, (df.get(t) || 0) + 1));
    total += toks.length;
    docs.push({ ...d, text: clip(d.text, 320), tf, len: toks.length });
  }
  return { docs, df, avgLen: docs.length ? total / docs.length : 1, at: Date.now() };
}

async function getIndex(): Promise<Index> {
  if (index && Date.now() - index.at < TTL_MS) return index;
  if (!building) {
    building = build()
      .then((i) => {
        index = i;
        return i;
      })
      .finally(() => {
        building = null;
      });
  }
  // Serve a stale index while rebuilding, so a refresh never slows a reply.
  if (index) return index;
  return building;
}

/** BM25 (k1=1.2, b=0.75) with a small freshness boost for news. */
export async function searchOwnContent(query: string, limit = 6): Promise<GroundDoc[]> {
  const terms = Array.from(new Set(tokenize(query))).slice(0, 24);
  if (!terms.length) return [];
  const idx = await getIndex();
  const N = idx.docs.length || 1;
  const k1 = 1.2;
  const b = 0.75;
  const now = Date.now();
  const scored: { d: Indexed; s: number; hits: number }[] = [];
  for (const d of idx.docs) {
    let s = 0;
    let hits = 0;
    for (const t of terms) {
      const f = d.tf.get(t);
      if (!f) continue;
      hits++;
      const n = idx.df.get(t) || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      s += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.len) / idx.avgLen)));
    }
    if (!s) continue;
    if (d.kind === "news" && d.date) {
      const ageDays = Math.max(0, (now - d.date) / 86_400_000);
      s *= 1 + 0.3 / (1 + ageDays / 3);
    }
    scored.push({ d, s, hits });
  }
  scored.sort((a, b2) => b2.s - a.s);
  const best = scored[0]?.s || 0;
  const minHits = terms.length >= 3 ? 2 : 1;
  const picked: GroundDoc[] = [];
  const kinds = new Map<string, number>();
  for (const x of scored) {
    if (picked.length >= limit) break;
    if (x.s < best * 0.35 || x.hits < Math.min(minHits, terms.length)) continue;
    const k = kinds.get(x.d.kind) || 0;
    if (k >= 4) continue; // keep a mix (not six near-identical news items)
    kinds.set(x.d.kind, k + 1);
    picked.push({ title: x.d.title, url: x.d.url, text: x.d.text, kind: x.d.kind, date: x.d.date });
  }
  return picked;
}

export function formatSources(docs: GroundDoc[]): string {
  if (!docs.length) return "";
  return docs
    .map((d, i) => {
      const date = d.date && d.kind === "news" ? ` (${new Date(d.date).toISOString().slice(0, 10)})` : "";
      return `[${i + 1}] ${d.title}${date}\nURL: ${d.url}\n${d.text}`;
    })
    .join("\n\n");
}

/** Warm the index in the background (called on first chat request). */
export function warmGroundingIndex(): void {
  void getIndex().catch(() => undefined);
}
