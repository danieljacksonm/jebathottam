/**
 * Per-host blogs (<host>/blog, /blog/<slug>) for the Ebenezer-owned sites.
 * Articles are written by scripts/site-blog-writer.ts (quality-gated, free AI chain) and stored as
 * data/site-blogs/<kind>/<slug>.json. Translations (ta/hi) live in LocalizedContent under
 * contentKey "site-blog:<kind>:<slug>". The journal (journal.ebenezerdigital.info) and the news desk
 * are separate and untouched; .com keeps /insights (its /blog 301s there).
 */
import fs from "fs";
import path from "path";

export type SiteBlogKind = "tools" | "network" | "discover" | "products" | "ai" | "saas" | "store" | "info";
export const SITE_BLOG_KINDS: SiteBlogKind[] = ["tools", "network", "discover", "products", "ai", "saas", "store", "info"];
export const SITE_BLOG_LOCALES = ["ta", "hi"] as const;
export type SiteBlogLocale = "en" | (typeof SITE_BLOG_LOCALES)[number];
export const JOURNAL_ORIGIN = "https://journal.ebenezerdigital.info";

export type SiteBlogCategory = { name: string; brief: string; seeds: string[] };
export type SiteBlogConfig = {
  kind: SiteBlogKind;
  origin: string;
  /** Internal App Router dir that owns the host's layout (host / → /<dir>). */
  dir: string;
  siteName: string;
  blogName: string;
  tagline: string;
  audience: string;
  /** ChannelLogo channel for the masthead (official Ebenezer marks). */
  channel: "tools" | "network" | "discover" | "catalog" | "ai" | "store" | "info" | "studio";
  accent: string;
  categories: SiteBlogCategory[];
  /** Extra writing rules for this site (link policy etc.). */
  rules: string[];
  /** Public paths (prefixes) on this host that make good internal link targets. */
  linkPrefixes: RegExp;
};

export const SITE_BLOGS: Record<SiteBlogKind, SiteBlogConfig> = {
  tools: {
    kind: "tools",
    origin: "https://tools.ebenezerdigital.com",
    dir: "tools",
    siteName: "Ebenezer Software Picks",
    blogName: "Software Picks Blog",
    tagline: "How-tos, honest reviews and side-by-side comparisons of ChatGPT, Canva and the AI and SaaS tools Indian teams actually use.",
    audience: "Indian freelancers, students, creators and small teams choosing and using AI and SaaS software",
    channel: "tools",
    accent: "#4f46e5",
    categories: [
      { name: "AI Assistants", brief: "using ChatGPT, Gemini, Claude, Copilot and similar assistants well: prompts, limits, privacy, everyday workflows", seeds: ["writing better ChatGPT prompts for work", "ChatGPT vs Gemini for everyday tasks", "keeping private data out of AI chats", "using ChatGPT to draft emails and proposals", "checking AI answers before you trust them"] },
      { name: "Design & Content", brief: "Canva, CapCut, Adobe Express and other design or video tools for social posts, flyers and presentations", seeds: ["making a brand kit in Canva", "Canva vs Adobe Express", "creating Instagram posts quickly", "presentation design for beginners", "short video editing on a phone"] },
      { name: "Productivity & SaaS", brief: "Notion, Google Workspace, Zoho, Trello, accounting and CRM SaaS for small teams", seeds: ["choosing a project management tool", "Notion vs Google Docs for a small team", "picking a CRM for a small business", "free vs paid plans: when to upgrade", "moving a team to a new SaaS tool"] },
    ],
    rules: [
      "Name only well-known, real products (ChatGPT, Canva, Notion, Gemini, Google Workspace, Zoho, Trello, Grammarly and similar). Never invent features, plan names or prices; describe features generally if unsure.",
      "Link 2-4 Ebenezer Software Picks review/compare pages from the allowed list so readers can see full reviews.",
    ],
    linkPrefixes: /^\/(?!blog|privacy|terms|sitemap|api)[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  },
  network: {
    kind: "network",
    origin: "https://ebenezerdigital.net",
    dir: "free",
    siteName: "Ebenezer Free Tools",
    blogName: "Free Tools Guides",
    tagline: "Step-by-step guides to the free GST, PDF, image and calculator tools on ebenezerdigital.net — what each one does and when to use it.",
    audience: "Indian shop owners, accountants, students and office staff who need quick free online tools",
    channel: "network",
    accent: "#0f766e",
    categories: [
      { name: "GST & Business", brief: "GST calculators, invoice and business calculators: how to use them and read the results", seeds: ["calculating GST inclusive and exclusive prices", "checking a GSTIN format", "working out profit margin and markup", "EMI and loan calculations for a shop", "making a quick invoice online"] },
      { name: "PDF & Documents", brief: "merging, compressing, converting and protecting PDFs and documents safely online", seeds: ["compressing a PDF for an upload limit", "merging scanned pages into one PDF", "converting images to PDF", "reducing file size for government portals", "keeping documents private when using online tools"] },
      { name: "Images & Everyday", brief: "image resize/compress/convert tools and everyday calculators (age, percentage, unit, date)", seeds: ["resizing a photo for an online application", "compressing images without losing quality", "making a passport-size photo", "percentage calculations made simple", "converting units for school and work"] },
    ],
    rules: [
      "This is a guide to OUR free tools: link 2-4 relevant tool pages from the allowed list and explain how to use them in steps (describe the general flow: open the tool, add your file or numbers, check the result). Do not claim features you are not told about.",
      "GST: explain concepts in general words; never state specific GST rates for goods unless it is a hypothetical 'Suppose the rate is 18%' example.",
    ],
    linkPrefixes: /^\/(?!blog|privacy|terms|sitemap|api)[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  },
  discover: {
    kind: "discover",
    origin: "https://discover.ebenezerdigital.com",
    dir: "discover",
    siteName: "Ebenezer Discover",
    blogName: "Discover Blog",
    tagline: "How to choose the right website, app, software or digital service for what you need — plain advice before you buy or sign up.",
    audience: "Indian individuals and small businesses deciding which site, app, software or service fits a need",
    channel: "discover",
    accent: "#ea580c",
    categories: [
      { name: "Choosing Software & Apps", brief: "deciding between apps, desktop software and online services for a task; free vs paid; what to check before signing up", seeds: ["app vs website vs desktop software", "checking an app before installing it", "free trial traps to avoid", "picking billing software for a shop", "choosing a password manager"] },
      { name: "Choosing Services", brief: "when to hire a web developer, use a template, or buy a SaaS plan; comparing digital service providers", seeds: ["template vs custom website", "how to compare website developers", "what to ask before buying SaaS", "choosing hosting for a small site", "deciding to automate WhatsApp enquiries"] },
      { name: "Buying Digital Products", brief: "how to evaluate digital products (templates, ebooks, courses, software licences) and spot low-quality ones", seeds: ["checking a digital template before you buy", "licence types explained simply", "refund and support questions to ask", "spotting fake reviews", "one-time vs subscription"] },
    ],
    rules: [
      "Link 2-4 Ebenezer pages from the allowed list (Discover, Store, Software Picks, Free Tools, SaaS, studio services) where they genuinely help the reader decide.",
    ],
    linkPrefixes: /^\/[a-z0-9-]*$/,
  },
  products: {
    kind: "products",
    origin: "https://products.ebenezerdigital.com",
    dir: "catalog",
    siteName: "Ebenezer Products",
    blogName: "Buying Guides",
    tagline: "Practical buying guides for phones, earbuds, laptops and gadgets — what specs matter, what to skip, and how to pick for your budget.",
    audience: "Indian shoppers buying phones, earbuds, laptops, smartwatches and accessories online",
    channel: "catalog",
    accent: "#b45309",
    categories: [
      { name: "Phones", brief: "choosing a smartphone: processor, camera, battery, software updates, 5G, charging", seeds: ["what phone specs actually matter", "how many years of updates to expect", "camera megapixels vs sensor size", "fast charging explained", "buying a phone for a parent"] },
      { name: "Audio", brief: "earbuds, headphones and speakers: ANC, codecs, fit, battery, calls", seeds: ["choosing true wireless earbuds", "is noise cancellation worth it", "earbuds for calls vs music", "neckband vs earbuds", "Bluetooth codecs simply explained"] },
      { name: "Laptops & Accessories", brief: "laptops for students, office and creators; RAM, SSD, display; smartwatches and chargers", seeds: ["laptop for college students", "how much RAM do you need", "SSD vs HDD", "choosing a smartwatch", "picking a safe charger and power bank"] },
    ],
    rules: [
      "Link 2-4 Ebenezer Products category, best-of or guide pages from the allowed list. Never invent product models, prices or Amazon links; talk about specs and how to choose. Do not write any Amazon URL yourself — the site adds tagged product links.",
    ],
    linkPrefixes: /^\/[a-z0-9-]+(\/[a-z0-9-]+){0,2}$/,
  },
  ai: {
    kind: "ai",
    origin: "https://ai.ebenezerdigital.com",
    dir: "ai",
    siteName: "Ebenezer AI",
    blogName: "AI at Work Blog",
    tagline: "Practical AI for Indian businesses and individuals — real tasks, safe habits and simple workflows you can use this week.",
    audience: "Indian small-business owners, employees, teachers and students starting to use AI for real work",
    channel: "ai",
    accent: "#7c3aed",
    categories: [
      { name: "AI for Business", brief: "using AI for customer replies, marketing copy, catalogues, bookkeeping help and staff training in Indian small businesses", seeds: ["AI replies for WhatsApp customer questions", "writing product descriptions with AI", "AI for a local shop's social posts", "training staff with AI checklists", "AI and customer data: what not to share"] },
      { name: "AI for Individuals", brief: "AI for study, job search, letters, translation into Tamil or Hindi, and everyday planning", seeds: ["using AI to prepare for an interview", "AI to translate a letter into Tamil", "study plans with AI", "writing a resume with AI help", "spotting AI scams and deepfakes"] },
      { name: "AI Workflows & Safety", brief: "simple repeatable AI workflows, checking accuracy, privacy and responsible use", seeds: ["checking AI answers for mistakes", "a simple AI workflow for weekly reports", "privacy settings in AI apps", "when not to use AI", "AI in regional Indian languages"] },
    ],
    rules: [
      "Link 1-3 Ebenezer AI pages (the free assistant / studio) from the allowed list, plus other Ebenezer pages only if relevant.",
    ],
    linkPrefixes: /^\/[a-z0-9-]*(\/[a-z0-9-]+)?$/,
  },
  saas: {
    kind: "saas",
    origin: "https://saas.ebenezerdigital.com",
    dir: "saas",
    siteName: "Ebenezer SaaS",
    blogName: "Billing & GST Blog",
    tagline: "Billing, GST invoicing, stock and everyday accounts for Indian small businesses — explained simply by the Ebenezer SaaS team.",
    audience: "Indian shop owners, traders and small businesses handling billing, GST invoices, stock and payments",
    channel: "studio",
    accent: "#2563eb",
    categories: [
      { name: "GST Invoicing", brief: "what a GST invoice must show, tax invoice vs bill of supply, credit notes, HSN codes in general terms", seeds: ["what a GST tax invoice must include", "bill of supply vs tax invoice", "issuing a credit note for a return", "B2B vs B2C invoices", "keeping invoice numbers in order"] },
      { name: "Billing & Stock", brief: "counter billing, thermal printing, stock tracking, party ledgers, payments and dues", seeds: ["moving from paper bills to billing software", "tracking stock for a small shop", "party ledger and pending dues", "thermal printer billing basics", "daily closing report for a shop"] },
      { name: "Small Business Accounts", brief: "simple accounts habits, GST return preparation basics, working with an accountant", seeds: ["preparing data for your GST accountant", "monthly sales and purchase records", "cash vs UPI reconciliation", "backing up billing data", "choosing free billing software"] },
    ],
    rules: [
      "Link 1-3 Ebenezer SaaS pages from the allowed list (register, GST billing, shop inventory). Explain GST rules only in general, well-established terms; never give rates, thresholds, due dates or penalty amounts; suggest confirming specifics with a tax professional or the GST portal (gst.gov.in).",
    ],
    linkPrefixes: /^\/[a-z0-9-]*$/,
  },
  store: {
    kind: "store",
    origin: "https://ebenezerdigital.store",
    dir: "products",
    siteName: "Ebenezer Store",
    blogName: "Store Blog",
    tagline: "Guides to getting the most from website templates, business kits, ebooks and digital downloads — choosing, customising and launching them.",
    audience: "Indian small businesses, freelancers and creators buying website templates, SaaS kits, ebooks and digital downloads",
    channel: "store",
    accent: "#be123c",
    categories: [
      { name: "Templates & Kits", brief: "choosing and customising website templates, UI kits and SaaS starter kits", seeds: ["customising a website template", "what to check in a template before launch", "UI kit vs full template", "launching a site from a template in a weekend", "SaaS starter kit basics"] },
      { name: "Digital Downloads", brief: "ebooks, graphics, bundles and freebies: using licences, files and formats correctly", seeds: ["understanding digital product licences", "file formats for graphics explained", "organising your digital downloads", "using freebies in client work", "printing digital planners"] },
      { name: "Selling & Business", brief: "using digital products to run or grow a small business online", seeds: ["using templates for a small business brand", "creating a simple online shop page", "digital products for a side income", "presentation templates for pitches", "ebooks as lead magnets"] },
    ],
    rules: ["Link 2-4 Ebenezer Store category or product pages from the allowed list. Never invent product features you were not told about."],
    linkPrefixes: /^\/[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  },
  info: {
    kind: "info",
    origin: "https://ebenezerdigital.info",
    dir: "info",
    siteName: "Ebenezer Info",
    blogName: "Info Blog",
    tagline: "Digital know-how for everyday India — online safety, verifying information, government portals and using technology with confidence.",
    audience: "Everyday Indian internet users, parents, students and seniors learning digital skills",
    channel: "info",
    accent: "#0369a1",
    categories: [
      { name: "Online Safety", brief: "avoiding scams, protecting accounts, safe UPI and OTP habits, reporting cyber fraud (1930, cybercrime.gov.in)", seeds: ["spotting a fake delivery message", "setting up two-step verification", "safe UPI habits for families", "what to do after sharing an OTP", "protecting elderly parents online"] },
      { name: "Verify & Learn", brief: "checking whether information online is true, finding reliable sources, using search well", seeds: ["checking a forwarded WhatsApp message", "finding reliable health information online", "reverse image search basics", "reading a website's about page", "searching Google more precisely"] },
      { name: "Digital Life", brief: "using government and utility portals, digital documents, phones and home internet with confidence", seeds: ["keeping digital documents safe", "speeding up home Wi-Fi", "clearing phone storage safely", "using DigiLocker style document apps", "teaching parents video calls"] },
    ],
    rules: ["Link 1-3 Ebenezer Info pages (guides, tech news hub, search) from the allowed list, and the Journal only if a relevant related article is provided."],
    linkPrefixes: /^\/[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  },
};

export type SiteBlogPost = {
  kind: SiteBlogKind;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  coverImage?: string;
  coverAlt?: string;
  /** e.g. "AI illustration" or "Photo: Pixabay / author" or "Screenshot: <site>" */
  coverCaption?: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  status: "published" | "draft";
  words: number;
  provider?: string;
  gate?: Record<string, unknown>;
  /** Related journal articles (slug + title) chosen by the writer. */
  journal?: { slug: string; title: string }[];
};

export const SITE_BLOG_DIR = path.join(process.cwd(), "data", "site-blogs");
export const siteBlogFile = (kind: SiteBlogKind, slug: string) => path.join(SITE_BLOG_DIR, kind, `${slug}.json`);
/** saas.ebenezerdigital.com is the separate billing app (yegova-web): its blog uses ?lang=, not a /ta prefix. */
export const siteBlogUrl = (kind: SiteBlogKind, slug?: string, locale: SiteBlogLocale = "en") =>
  kind === "saas"
    ? `${SITE_BLOGS.saas.origin}/blog${slug ? `/${slug}` : ""}${locale === "en" ? "" : `?lang=${locale}`}`
    : `${SITE_BLOGS[kind].origin}${locale === "en" ? "" : `/${locale}`}/blog${slug ? `/${slug}` : ""}`;
export const siteBlogContentKey = (kind: SiteBlogKind, slug: string) => `site-blog:${kind}:${slug}`;

let memo: { at: number; posts: SiteBlogPost[] } | null = null;
/** Every post on every host (drafts included), newest first. Cached for 60s. */
export function loadAllSiteBlogPosts(): SiteBlogPost[] {
  if (memo && Date.now() - memo.at < 60_000) return memo.posts;
  const posts: SiteBlogPost[] = [];
  for (const kind of SITE_BLOG_KINDS) {
    let files: string[] = [];
    try {
      files = fs.readdirSync(path.join(SITE_BLOG_DIR, kind)).filter((f) => f.endsWith(".json"));
    } catch {
      continue;
    }
    for (const f of files) {
      try {
        const p = JSON.parse(fs.readFileSync(path.join(SITE_BLOG_DIR, kind, f), "utf8")) as SiteBlogPost;
        if (p && p.slug && p.title && p.body) posts.push({ ...p, kind });
      } catch {
        /* skip broken file */
      }
    }
  }
  posts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  memo = { at: Date.now(), posts };
  return posts;
}

export function listSiteBlogPosts(kind: SiteBlogKind): SiteBlogPost[] {
  return loadAllSiteBlogPosts().filter((p) => p.kind === kind && p.status === "published");
}
export function getSiteBlogPost(kind: SiteBlogKind, slug: string): SiteBlogPost | undefined {
  return listSiteBlogPosts(kind).find((p) => p.slug === slug);
}

export function readingMinutes(words: number) {
  return Math.max(3, Math.round(words / 220));
}

export function slugifyHeading(s: string) {
  return s.toLowerCase().replace(/[`*_[\]()]/g, "").replace(/[^a-z0-9\u0900-\u0DFF]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
}

/** Published translations written by the writer: { "<kind>:<slug>": ["ta","hi"] } (no DB needed). */
export const SITE_BLOG_TRANSLATIONS_FILE = path.join(SITE_BLOG_DIR, "translations-published.json");
export function publishedSiteBlogLocales(kind: SiteBlogKind, slug: string): SiteBlogLocale[] {
  try {
    const m = JSON.parse(fs.readFileSync(SITE_BLOG_TRANSLATIONS_FILE, "utf8")) as Record<string, string[]>;
    return (m[`${kind}:${slug}`] || []).filter((l): l is SiteBlogLocale => (SITE_BLOG_LOCALES as readonly string[]).includes(l));
  } catch {
    return [];
  }
}


/** URL-safe slug for a blog category name. */
export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export function siteBlogTopicUrl(kind: SiteBlogKind, cat: string, locale: SiteBlogLocale = "en"): string {
  const slug = categorySlug(cat);
  return `${SITE_BLOGS[kind].origin}${locale === "en" ? "" : `/${locale}`}/blog/topic/${slug}`;
}

export function listSiteBlogTopics(kind: SiteBlogKind): { name: string; slug: string; posts: SiteBlogPost[] }[] {
  const map = new Map<string, SiteBlogPost[]>();
  for (const p of listSiteBlogPosts(kind)) {
    const list = map.get(p.category) || [];
    list.push(p);
    map.set(p.category, list);
  }
  return Array.from(map.entries()).map(([name, posts]) => ({ name, slug: categorySlug(name), posts }));
}

export function getSiteBlogTopic(kind: SiteBlogKind, slug: string) {
  return listSiteBlogTopics(kind).find((t) => t.slug === slug);
}

/** Related posts: same category first, then shared tags. */
export function relatedSiteBlogPosts(post: SiteBlogPost, limit = 4): SiteBlogPost[] {
  const tags = new Set(post.tags.map((t) => t.toLowerCase()));
  const scored = listSiteBlogPosts(post.kind)
    .filter((p) => p.slug !== post.slug)
    .map((p) => {
      let score = 0;
      if (p.category === post.category) score += 5;
      for (const t of p.tags) if (tags.has(t.toLowerCase())) score += 2;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || Date.parse(b.p.publishedAt) - Date.parse(a.p.publishedAt));
  const out = scored.map((x) => x.p);
  if (out.length < limit) {
    for (const p of listSiteBlogPosts(post.kind)) {
      if (p.slug === post.slug || out.some((x) => x.slug === p.slug)) continue;
      out.push(p);
      if (out.length >= limit) break;
    }
  }
  return out.slice(0, limit);
}

/** Prefer file mtime when newer than stored updatedAt (so sitemap lastmod moves after deploys). */
function postLastModified(kind: SiteBlogKind, p: SiteBlogPost): Date {
  let t = Date.parse(p.updatedAt || p.publishedAt) || Date.now();
  try {
    const m = fs.statSync(siteBlogFile(kind, p.slug)).mtimeMs;
    if (m > t) t = m;
  } catch {
    /* ignore */
  }
  return new Date(t);
}

/** Sitemap entries for a host's blog (index + every published post, with published ta/hi alternates). */
/** Skip thin/empty posts in the sitemap (page can still 404/noindex via metadata). */
export const SITE_BLOG_MIN_INDEX_WORDS = 400;

export function siteBlogSitemapEntries(kind: string) {
  if (!(SITE_BLOG_KINDS as string[]).includes(kind)) return [];
  const k = kind as SiteBlogKind;
  const posts = listSiteBlogPosts(k).filter((p) => (p.words || 0) >= SITE_BLOG_MIN_INDEX_WORDS);
  const out: { url: string; lastModified: Date; changeFrequency: "daily" | "weekly"; priority: number; alternates?: { languages: Record<string, string> } }[] = [];
  const newest = posts.reduce((m, p) => Math.max(m, postLastModified(k, p).getTime()), 0);
  out.push({ url: siteBlogUrl(k), lastModified: newest ? new Date(newest) : new Date(), changeFrequency: "daily", priority: 0.7 });
  for (const topic of listSiteBlogTopics(k)) {
    if (!topic.posts.some((p) => (p.words || 0) >= SITE_BLOG_MIN_INDEX_WORDS)) continue;
    const tLast = Math.max(...topic.posts.map((p) => postLastModified(k, p).getTime()));
    out.push({ url: siteBlogTopicUrl(k, topic.name), lastModified: new Date(tLast), changeFrequency: "weekly", priority: 0.65 });
  }
  for (const p of posts) {
    const langs: Record<string, string> = { en: siteBlogUrl(k, p.slug), "x-default": siteBlogUrl(k, p.slug) };
    for (const l of publishedSiteBlogLocales(k, p.slug)) langs[l] = siteBlogUrl(k, p.slug, l);
    const lm = postLastModified(k, p);
    out.push({ url: siteBlogUrl(k, p.slug), lastModified: lm, changeFrequency: "weekly", priority: 0.6, alternates: { languages: langs } });
    for (const l of publishedSiteBlogLocales(k, p.slug))
      out.push({ url: siteBlogUrl(k, p.slug, l), lastModified: lm, changeFrequency: "weekly", priority: 0.5, alternates: { languages: langs } });
  }
  return out;
}
