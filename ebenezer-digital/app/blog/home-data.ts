import { contentKeyFor, resolveLocalizedContent } from "@/lib/i18n/resolve-content";
import { db } from "@/lib/db";
import { getPrisma, prismaEnabled } from "@/lib/prisma";
import { JOURNAL_WRITER_AUTHOR } from "@/lib/journal-writer-posts";

export type HomePost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  coverImage?: string;
  publishedAt?: string;
  minutes: number;
};

export type HomeSection = { id: string; label: string; cat: string; posts: HomePost[] };

export type JournalHomeData = {
  lead?: HomePost;
  secondary: HomePost[];
  sections: HomeSection[];
  latest: HomePost[];
  authors: { name: string; count: number }[];
  total: number;
};

const FALLBACK_IMG = "/images/journal/hero.jpg";

function minutesFor(content?: string, excerpt?: string): number {
  const words = `${content || excerpt || ""}`.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function iso(v: unknown): string | undefined {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") return v;
  return undefined;
}

/** "How UPI payments works (explained simply)" → "upi payments": used so a section never repeats a subject. */
function subjectKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/\(explained simply\)/, "")
    .replace(
      /^(curious questions about|myths and truth about|how to stay safe with|a simple history of|the tiny parts that make|where you see|how)\s+/,
      ""
    )
    .replace(/\s+(work|works|in everyday life)$/, "")
    .replace(/^(a|an|the)\s+/, "")
    .trim();
}

function pickDistinct(list: HomePost[], n: number, used: Set<string>, usedSubjects: Set<string>): HomePost[] {
  const out: HomePost[] = [];
  for (const p of list) {
    if (out.length >= n) break;
    const s = subjectKey(p.title);
    if (used.has(p.slug) || usedSubjects.has(s)) continue;
    out.push(p);
    used.add(p.slug);
    usedSubjects.add(s);
  }
  return out;
}

async function localizeHomePosts(posts: HomePost[], locale: string): Promise<HomePost[]> {
  if (!locale || locale === "en" || !posts.length) return posts;
  return Promise.all(
    posts.map(async (p) => {
      try {
        const loc = await resolveLocalizedContent(contentKeyFor("journal", p.slug), locale);
        if (!loc) return p;
        return { ...p, title: loc.title || p.title, excerpt: loc.excerpt || p.excerpt };
      } catch {
        return p;
      }
    })
  );
}

export async function getJournalHomeData(locale: string = "en"): Promise<JournalHomeData> {
  const files = await db.getBlogPosts(true);
  let editorial: HomePost[] = [];
  if (prismaEnabled()) {
    try {
      const rows = await getPrisma()?.journalPost.findMany({
        where: { status: "published", author: JOURNAL_WRITER_AUTHOR },
        orderBy: { publishedAt: "desc" },
        take: 60,
      });
      editorial = (rows || []).map((p) => ({
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        category: p.category,
        author: p.author,
        coverImage: p.coverImage || undefined,
        publishedAt: p.publishedAt.toISOString(),
        minutes: minutesFor(p.content, p.excerpt),
      }));
    } catch {
      editorial = [];
    }
  }
  const seen = new Set(editorial.map((p) => p.slug));
  const all: HomePost[] = [
    ...editorial,
    ...files
      .filter((p) => !seen.has(p.slug))
      .map((p) => ({
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        category: p.category,
        author: p.author,
        coverImage: p.coverImage || undefined,
        publishedAt: iso(p.publishedAt),
        minutes: minutesFor((p as { content?: string }).content, p.excerpt),
      })),
  ].sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));

  const used = new Set<string>();
  const subj = new Set<string>();
  const withImage = all.filter((p) => p.coverImage && p.coverImage !== FALLBACK_IMG);
  const leadPool = withImage.filter((p) => !p.category.startsWith("Learn")).length
    ? withImage.filter((p) => !p.category.startsWith("Learn"))
    : withImage;
  const lead = pickDistinct(leadPool, 1, used, subj)[0];
  const secondary = pickDistinct(
    [...all.filter((p) => !p.category.startsWith("Learn")), ...all],
    4,
    used,
    subj
  );

  const isMoney = (p: HomePost) => /\b(upi|payment|payments|bank|banking|money|wallet|billing|invoice|gst)\b/i.test(p.title);
  const defs: { id: string; label: string; cat: string; match: (p: HomePost) => boolean }[] = [
    { id: "security", label: "Security", cat: "Learn · Safety Online", match: (p) => p.category === "Learn · Safety Online" },
    { id: "money", label: "Money", cat: "Learn · Business Digital", match: isMoney },
    { id: "ai", label: "AI", cat: "Learn · AI & Smart Tools", match: (p) => p.category === "Learn · AI & Smart Tools" },
    {
      id: "business-tools",
      label: "Business tools",
      cat: "Learn · Business Digital",
      match: (p) =>
        !isMoney(p) && ["Websites", "Shop Systems", "Digital Tips", "Learn · Business Digital", "Learn · Web & Design"].includes(p.category),
    },
  ];
  const sections = defs
    .map((d) => ({ id: d.id, label: d.label, cat: d.cat, posts: pickDistinct(all.filter(d.match), 4, used, subj) }))
    .filter((s) => s.posts.length > 0);

  const latest = all.filter((p) => p.slug !== lead?.slug).slice(0, 8);

  const counts = new Map<string, number>();
  for (const p of all) counts.set(p.author, (counts.get(p.author) || 0) + 1);
  const authors = Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const localized = await Promise.all([
    lead ? localizeHomePosts([lead], locale).then((x) => x[0]) : Promise.resolve(undefined),
    localizeHomePosts(secondary, locale),
    localizeHomePosts(latest, locale),
    ...sections.map((s) => localizeHomePosts(s.posts, locale)),
  ]);
  const leadL = localized[0] as HomePost | undefined;
  const secondaryL = localized[1] as HomePost[];
  const latestL = localized[2] as HomePost[];
  const sectionsL = sections.map((s, i) => ({ ...s, posts: (localized[3 + i] as HomePost[]) || s.posts }));
  return { lead: leadL, secondary: secondaryL, sections: sectionsL, latest: latestL, authors, total: all.length };
}

