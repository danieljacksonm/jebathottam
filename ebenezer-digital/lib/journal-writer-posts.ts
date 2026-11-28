/**
 * Journal articles written by scripts/journal-writer.ts (Prisma JournalPost).
 *
 * Only rows with author === JOURNAL_WRITER_AUTHOR are served on article pages and listed in the
 * journal sitemap. Older templated JournalPost rows (author "Ebenezer Digital", e.g.
 * "Canonical Urls This Week") are deliberately NOT picked up here.
 */
import type { BlogPost } from "@/lib/db";
import { getPrisma, prismaEnabled } from "@/lib/prisma";
import { CROSS_SITE_BLOGS } from "@/lib/cross-site-blogs";

export const JOURNAL_WRITER_AUTHOR = "Ebenezer Digital Editorial";

const JOURNAL_LINK_RE = /https:\/\/journal\.ebenezerdigital\.info\/([a-z0-9-]+)/g;

type Row = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: unknown;
  author: string;
  coverImage: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: Date;
  status: string;
  indexable: boolean;
  createdAt: Date;
  updatedAt: Date;
};

function relatedFromContent(content: string, self: string): string[] {
  const out = new Set<string>();
  for (const m of Array.from(content.matchAll(JOURNAL_LINK_RE))) {
    if (m[1] && m[1] !== self) out.add(m[1]);
  }
  return Array.from(out).slice(0, 3);
}

function toBlogPost(row: Row): BlogPost & { indexable: boolean } {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    coverImage: row.coverImage || undefined,
    gallery: [],
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    author: row.author,
    status: "published",
    publishedAt: row.publishedAt,
    seoTitle: row.seoTitle || undefined,
    seoDescription: row.seoDescription || undefined,
    ogImage: row.coverImage || undefined,
    relatedSlugs: relatedFromContent(row.content, row.slug),
    aiPrompt: `Explain "${row.title}" with one more practical example for India.`,
    promoteProducts: [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    indexable: row.indexable,
  };
}

/** Published writer article by slug (drafts are never served). */
export async function getWriterJournalPost(
  slug: string
): Promise<(BlogPost & { indexable: boolean }) | undefined> {
  if (!prismaEnabled()) return undefined;
  try {
    const row = (await getPrisma()?.journalPost.findUnique({ where: { slug } })) as Row | null;
    if (!row || row.status !== "published" || row.author !== JOURNAL_WRITER_AUTHOR) return undefined;
    return toBlogPost(row);
  } catch {
    return undefined;
  }
}

/** Published + indexable writer articles for the sitemap (no bodies). */
export async function listWriterJournalPosts(): Promise<
  { slug: string; title: string; publishedAt: Date; updatedAt: Date }[]
> {
  if (!prismaEnabled()) return [];
  try {
    const rows = await getPrisma()?.journalPost.findMany({
      where: { status: "published", indexable: true, author: JOURNAL_WRITER_AUTHOR },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, title: true, publishedAt: true, updatedAt: true },
      take: 45000,
    });
    return rows || [];
  } catch {
    return [];
  }
}

/** slug → (locale → updatedAt) for published journal translations in LocalizedContent. */
export async function journalTranslationIndex(
  locales: readonly string[]
): Promise<Map<string, Map<string, Date>>> {
  const out = new Map<string, Map<string, Date>>();
  if (!prismaEnabled() || !locales.length) return out;
  try {
    const rows = await getPrisma()?.localizedContent.findMany({
      where: { contentKey: { startsWith: "journal:" }, status: "published", locale: { in: [...locales] } },
      select: { contentKey: true, locale: true, updatedAt: true },
    });
    for (const r of rows || []) {
      const slug = r.contentKey.replace(/^journal:/, "");
      if (!out.has(slug)) out.set(slug, new Map());
      out.get(slug)!.set(r.locale, r.updatedAt);
    }
  } catch {
    /* sitemap must still render */
  }
  return out;
}

/**
 * Short cross-property explainers from lib/cross-site-blogs.ts. Store/tools pages link to
 * journal/<slug> for these, so they are rendered (no broken links) — but they are thin, so they
 * are served noindex and are not listed in any sitemap.
 */
export function getCrossSiteJournalPost(slug: string): (BlogPost & { indexable: boolean }) | undefined {
  const b = CROSS_SITE_BLOGS.find((x) => x.slug === slug);
  if (!b) return undefined;
  const at = new Date("2026-08-01T00:00:00Z");
  return {
    id: `cross-site:${b.slug}`,
    title: b.title,
    slug: b.slug,
    excerpt: b.excerpt,
    content: b.content,
    coverImage: undefined,
    gallery: [],
    category: b.category,
    tags: b.tags,
    author: "Ebenezer Editorial",
    status: "published",
    publishedAt: at,
    seoTitle: undefined,
    seoDescription: b.excerpt,
    ogImage: undefined,
    relatedSlugs: (b.relatedSlugs || []).filter((s) => CROSS_SITE_BLOGS.some((x) => x.slug === s)),
    aiPrompt: `Explain "${b.title}" with one more practical example for India.`,
    promoteProducts: [],
    createdAt: at,
    updatedAt: at,
    indexable: false,
  };
}
