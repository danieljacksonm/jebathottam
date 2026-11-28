import { unstable_cache } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { newsPublicUrl } from "@/lib/news-url";
import { journalArticleHref } from "@/lib/site-nav";
import { storyFingerprint, upgradeImageUrl } from "@/lib/news-photos";

/** Tech stories for the .info showcase. Source: News DB (Tech desk + tech-keyword India/World), then Journal tech posts. */
export type TechStory = {
  id: string;
  title: string;
  href: string;
  image: string | null;
  tag: string;
  publishedAt: string;
  source: "news" | "journal";
};

export const TECH_NEWS_REVALIDATE = 900;

const TAGS: { tag: string; re: RegExp }[] = [
  { tag: "Cybersecurity", re: /\b(cyber|hack(ed|er|ers|ing)?|malware|ransomware|phishing|breach|scam|fraud online|data leak|spyware|cert-in)\b/i },
  { tag: "AI", re: /\b(ai|a\.i\.|artificial intelligence|chatgpt|openai|gemini|llm|chatbots?|machine learning|deepfakes?|nvidia|anthropic|copilot)\b/i },
  { tag: "Telecom", re: /\b(telecom|5g|6g|jio|airtel|vodafone|vi|bsnl|trai|spectrum|broadband|satellite internet|starlink)\b/i },
  { tag: "Digital India", re: /\b(upi|aadhaar|digilocker|digital india|meity|npci|ondc|e-?governance|digital payments?)\b/i },
  { tag: "Startups", re: /\b(startups?|funding round|unicorn|venture capital|series [a-d]|ipo|acquir(es|ed|ition)|bought for)\b/i },
  { tag: "Gadgets", re: /\b(iphone|smartphones?|phones?|gadgets?|laptops?|tablets?|wearables?|smartwatch|pixel|galaxy|apple|samsung|chips?|semiconductors?|devices?|consoles?)\b/i },
  { tag: "Apps", re: /\b(apps?|whatsapp|instagram|facebook|meta|youtube|tiktok|x\.com|twitter|google|microsoft|software|social media|platform)\b/i },
];

const INDIA_TECH = /\b(ai|artificial intelligence|cyber|hack|malware|phishing|scam call|5g|telecom|jio|airtel|bsnl|trai|upi|aadhaar|digilocker|digital india|meity|npci|ondc|startups?|unicorn|smartphones?|iphone|semiconductors?|chip|apps?|whatsapp|isro|satellite|data centre|data center|tech)\b/i;

const JOURNAL_TECH_CATS = ["AI", "AI Tools", "Cloud", "Cyber Safety", "Security", "Messaging", "Email", "Phones & Internet", "Digital Payments", "Small Business Digital"];

export function techTag(text: string, fallback = "Technology"): string {
  for (const t of TAGS) if (t.re.test(text)) return t.tag;
  return fallback;
}

function cleanImage(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  let u = raw.trim().replace(/&amp;/g, "&");
  if (u.startsWith("/")) return u;
  if (!/^https:\/\//i.test(u)) return null;
  // Signed CDN URLs (e.g. Guardian ?s=) break if their params change; only upgrade unsigned ones.
  u = /[?&]s=[0-9a-f]{16,}/i.test(u) ? u : upgradeImageUrl(u);
  return u;
}

/** Generic desk placeholder photos are not the article image — rank them after real ones. */
function isGenericImage(u: string | null): boolean {
  return !u || /images\.unsplash\.com/.test(u);
}

async function load(limit: number): Promise<TechStory[]> {
  const prisma = getPrisma();
  if (!prisma) return [];
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 21);
  const [tech, other] = await Promise.all([
    prisma.newsArticle.findMany({
      where: { region: "Tech", publishedAt: { gte: since } },
      orderBy: { publishedAt: "desc" },
      take: 80,
      select: { id: true, slug: true, title: true, region: true, coverImage: true, publishedAt: true },
    }),
    prisma.newsArticle.findMany({
      where: { region: { in: ["India", "World"] }, publishedAt: { gte: since } },
      orderBy: { publishedAt: "desc" },
      take: 400,
      select: { id: true, slug: true, title: true, region: true, coverImage: true, publishedAt: true },
    }),
  ]);
  const seen: Set<string>[] = [];
  const STOP = new Set(["the","and","for","with","after","over","from","into","says","say","said","report","reports","will","its","new","how","what","why","who","are","was","has","have","this","that","watch"]);
  const words = (t: string) =>
    new Set(storyFingerprint(t).split(" ").filter((w) => w.length >= 3 && !STOP.has(w)));
  // Same story from several wires: drop when word overlap (Jaccard) is high.
  const isDup = (w: Set<string>) =>
    seen.some((o) => {
      let inter = 0;
      w.forEach((x) => { if (o.has(x)) inter++; });
      return inter / (w.size + o.size - inter || 1) >= 0.4;
    });
  const news: (TechStory & { generic: boolean })[] = [];
  const push = (r: (typeof tech)[number], isTechDesk: boolean) => {
    if (!isTechDesk && !INDIA_TECH.test(r.title)) return;
    const w = words(r.title);
    if (!w.size || isDup(w)) return;
    seen.push(w);
    const image = cleanImage(r.coverImage);
    news.push({
      id: r.id,
      title: r.title.trim(),
      href: newsPublicUrl(r.region, r.slug),
      image,
      generic: isGenericImage(image),
      tag: techTag(r.title, r.region === "India" ? "Digital India" : "Technology"),
      publishedAt: r.publishedAt.toISOString(),
      source: "news",
    });
  };
  for (const r of tech) push(r, true);
  for (const r of other) push(r, false);
  news.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  // Real article photos first (within the recent window), generic desk photos only to fill.
  const real = news.filter((n) => !n.generic);
  const generic = news.filter((n) => n.generic);
  let out: TechStory[] = [...real, ...generic].slice(0, limit).map(({ generic: _g, ...s }) => s);

  if (out.length < limit) {
    const journal = await prisma.journalPost.findMany({
      where: { status: "published", category: { in: JOURNAL_TECH_CATS } },
      orderBy: { publishedAt: "desc" },
      take: limit - out.length,
      select: { id: true, slug: true, title: true, category: true, coverImage: true, publishedAt: true },
    });
    out = out.concat(
      journal.map((j) => {
        const img = cleanImage(j.coverImage);
        return {
          id: j.id,
          title: j.title.trim(),
          href: journalArticleHref(j.slug),
          image: img,
          tag: techTag(`${j.category} ${j.title}`, j.category),
          publishedAt: j.publishedAt.toISOString(),
          source: "journal" as const,
        };
      })
    );
  }
  // Show newest first; real-photo preference already decided membership.
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export const getTechStories = unstable_cache(
  async (limit: number) => load(limit).catch(() => []),
  ["info-tech-news-v3"],
  { revalidate: TECH_NEWS_REVALIDATE, tags: ["info-tech-news"] }
);
