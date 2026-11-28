import fs from "fs";
import path from "path";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChannelLogo } from "@/components/ChannelLogo";
import { getPrisma, prismaEnabled } from "@/lib/prisma";
import {
  JOURNAL_ORIGIN,
  SITE_BLOGS,
  getSiteBlogPost,
  getSiteBlogTopic,
  listSiteBlogPosts,
  publishedSiteBlogLocales,
  relatedSiteBlogPosts,
  SITE_BLOG_MIN_INDEX_WORDS,
  readingMinutes,
  siteBlogContentKey,
  siteBlogTopicUrl,
  siteBlogUrl,
  slugifyHeading,
  type SiteBlogKind,
  type SiteBlogLocale,
  type SiteBlogPost,
} from "@/lib/site-blog";
import "./site-blog.css";

const LOCALE_LABEL: Record<SiteBlogLocale, string> = { en: "English", ta: "தமிழ்", hi: "हिन्दी" };
const UI: Record<SiteBlogLocale, { home: string; blog: string; read: string; min: string; contents: string; related: string; journal: string; updated: string; by: string; all: string; latest: string }> = {
  en: { home: "Home", blog: "Blog", read: "Read article", min: "min read", contents: "On this page", related: "More from this blog", journal: "Related in Ebenezer Journal", updated: "Updated", by: "By", all: "All articles", latest: "Latest" },
  ta: { home: "முகப்பு", blog: "வலைப்பதிவு", read: "கட்டுரையைப் படிக்க", min: "நிமிட வாசிப்பு", contents: "இந்தப் பக்கத்தில்", related: "இந்த வலைப்பதிவில் மேலும்", journal: "Ebenezer Journal-இல் தொடர்புடையவை", updated: "புதுப்பிக்கப்பட்டது", by: "எழுதியவர்", all: "அனைத்து கட்டுரைகள்", latest: "புதியவை" },
  hi: { home: "होम", blog: "ब्लॉग", read: "लेख पढ़ें", min: "मिनट पढ़ें", contents: "इस पेज पर", related: "इस ब्लॉग से और", journal: "Ebenezer Journal में संबंधित", updated: "अपडेट", by: "लेखक", all: "सभी लेख", latest: "नवीनतम" },
};

function fmtDate(iso: string, locale: SiteBlogLocale) {
  try {
    return new Date(iso).toLocaleDateString(locale === "en" ? "en-IN" : `${locale}-IN`, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  } catch {
    return iso.slice(0, 10);
  }
}

function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** Hosts whose page already renders the site's own header (ToolsHeader, FreeHeader, CatalogNav, StoreNav, InfoShell, SaaS). */
const OWN_LOGO_HEADER = new Set<SiteBlogKind>(["tools", "network", "products", "store", "info", "saas"]);

/** Only discover + ai have no reusable site header component: give them the same plain logo bar their home uses. */
function SiteHeader({ kind }: { kind: SiteBlogKind }) {
  if (OWN_LOGO_HEADER.has(kind)) return null;
  const c = SITE_BLOGS[kind];
  return (
    <header className="sb-siteheader">
      <div className="sb-wrap sb-siteheader-row">
        <ChannelLogo channel={c.channel} href={c.origin} variant="light" />
        <nav className="sb-siteheader-nav" aria-label={c.siteName}>
          <a href={c.origin}>Home</a>
          <a href={siteBlogUrl(kind)} aria-current="page">Blog</a>
        </nav>
      </div>
    </header>
  );
}

/** Designed cover (title + category on the site's brand colour) — used when no fitting illustration exists. */
function DesignedCover({ post, className = "" }: { post: SiteBlogPost; className?: string }) {
  return (
    <div className={`sb-cover sb-cover-designed ${className}`} role="img" aria-label={post.title}>
      <span className="sb-cover-designed-cat">{post.category}</span>
      <span className="sb-cover-designed-title">{post.title}</span>
    </div>
  );
}

function Cover({ post, priority = false, className = "" }: { post: SiteBlogPost; priority?: boolean; className?: string }) {
  // Only self-hosted covers under /api/ai-images/ (topic-matched Pixabay photos are mirrored there by
  // lib/site-blog-pixabay, AI scenes live there natively); anything else → designed cover. No badge.
  if (!post.coverImage || !post.coverImage.startsWith("/api/ai-images/")) return <DesignedCover post={post} className={className} />;
  return (
    <figure className={`sb-cover ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={post.coverImage} alt={post.coverAlt || post.title} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} width={1200} height={675} />
    </figure>
  );
}

/* ------------------------------------------------------------------ index */
export async function SiteBlogIndex({ kind, locale = "en" }: { kind: SiteBlogKind; locale?: SiteBlogLocale }) {
  const c = SITE_BLOGS[kind];
  const posts = listSiteBlogPosts(kind);
  const lang: SiteBlogLocale = locale === "ta" || locale === "hi" ? locale : "en";
  const t = UI[lang];
  const cards = await Promise.all(
    posts.map(async (post) => {
      const tr = lang === "en" ? null : await loadLocalized(kind, post.slug, lang);
      return {
        post,
        title: tr?.title || post.title,
        excerpt: tr?.excerpt || post.excerpt,
        href: siteBlogUrl(kind, post.slug, lang),
      };
    })
  );
  const lead = cards[0];
  const rest = cards.slice(1);
  const cats = Array.from(new Set(posts.map((x) => x.category)));
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: `${c.blogName} — ${c.siteName}`,
      description: c.tagline,
      url: siteBlogUrl(kind, undefined, lang),
      publisher: { "@type": "Organization", name: "Ebenezer Digital Services", url: "https://ebenezerdigital.com", logo: { "@type": "ImageObject", url: "https://ebenezerdigital.com/brand/eben-logo-512.png" } },
      blogPost: cards.slice(0, 20).map((x) => ({ "@type": "BlogPosting", headline: x.title, url: x.href, datePublished: x.post.publishedAt })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: c.siteName, item: c.origin },
        { "@type": "ListItem", position: 2, name: c.blogName, item: siteBlogUrl(kind, undefined, lang) },
      ],
    },
  ];
  return (
    <div className="sb-root" style={{ ["--sb-accent" as string]: c.accent }} lang={lang}>
      <JsonLd data={ld} />
      <SiteHeader kind={kind} />
      <header className="sb-wrap sb-hero">
        <nav className="sb-crumbs" aria-label="Breadcrumb">
          <a href={c.origin}>{c.siteName}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{c.blogName}</span>
        </nav>
        <h1>{c.blogName}</h1>
        <p className="sb-dek">{c.tagline}</p>
        {cats.length ? (
          <ul className="sb-chips" aria-label="Topics">
            {cats.map((x) => (
              <li key={x}>
                <a href={siteBlogTopicUrl(kind, x, lang)}>{x}</a>
              </li>
            ))}
          </ul>
        ) : null}
      </header>
      <main className="sb-wrap sb-index">
        {!lead ? (
          <p className="sb-empty">{lang === "ta" ? "புதிய கட்டுரைகள் எழுதப்பட்டு சரிபார்க்கப்படுகின்றன. விரைவில் மீண்டும் பாருங்கள்." : lang === "hi" ? "नए लेख लिखे और जाँचे जा रहे हैं। जल्द वापस आएँ।" : "New articles are being written and fact-checked. Please check back soon."}</p>
        ) : (
          <>
            <article className="sb-lead">
              <a href={lead.href} className="sb-lead-media" tabIndex={-1} aria-hidden="true">
                <Cover post={lead.post} priority />
              </a>
              <div className="sb-lead-text">
                <p className="sb-kicker">{lead.post.category}</p>
                <h2>
                  <a href={lead.href}>{lead.title}</a>
                </h2>
                <p className="sb-excerpt">{lead.excerpt}</p>
                <p className="sb-meta">
                  {fmtDate(lead.post.publishedAt, lang)} · {readingMinutes(lead.post.words)} {t.min}
                </p>
              </div>
            </article>
            {rest.length ? (
              <section aria-label="More articles">
                <h2 className="sb-section-title">{t.latest}</h2>
                <div className="sb-grid">
                  {rest.map((x) => (
                    <article key={x.post.slug} className="sb-card">
                      <a href={x.href} tabIndex={-1} aria-hidden="true">
                        <Cover post={x.post} />
                      </a>
                      <p className="sb-kicker">{x.post.category}</p>
                      <h3>
                        <a href={x.href}>{x.title}</a>
                      </h3>
                      <p className="sb-excerpt">{x.excerpt}</p>
                      <p className="sb-meta">
                        {fmtDate(x.post.publishedAt, lang)} · {readingMinutes(x.post.words)} {t.min}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
        <aside className="sb-journal-strip">
          <p>
            {lang === "ta" ? (
              <>நீண்ட வாசிப்புகள் Ebenezer Journal-இல் உள்ளன — <a href={JOURNAL_ORIGIN}>திறந்த Journal</a>.</>
            ) : lang === "hi" ? (
              <>लंबे लेख Ebenezer Journal में हैं — <a href={JOURNAL_ORIGIN}>Journal खोलें</a>.</>
            ) : (
              <>
                Longer reads on technology, business and everyday digital life live in the{" "}
                <a href={JOURNAL_ORIGIN}>Ebenezer Journal</a>.
              </>
            )}
          </p>
        </aside>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ article */
type Localized = { title: string; excerpt: string; body: string; metaTitle?: string | null; metaDescription?: string | null };

function loadLocalizedFromDisk(kind: SiteBlogKind, slug: string, locale: SiteBlogLocale): Localized | null {
  try {
    const file = path.join(process.cwd(), "data", "site-blogs", "_i18n", kind, `${slug}.${locale}.json`);
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Localized & { status?: string };
    if (raw.status && raw.status !== "published") return null;
    if (!raw.title || !raw.body) return null;
    return { title: raw.title, excerpt: raw.excerpt || "", body: raw.body, metaTitle: raw.metaTitle, metaDescription: raw.metaDescription };
  } catch {
    return null;
  }
}

export async function loadLocalized(kind: SiteBlogKind, slug: string, locale: SiteBlogLocale): Promise<Localized | null> {
  if (locale === "en") return null;
  if (prismaEnabled()) {
    try {
      const row = await getPrisma()?.localizedContent.findFirst({
        where: { contentKey: siteBlogContentKey(kind, slug), locale, status: "published" },
        select: { title: true, excerpt: true, body: true, metaTitle: true, metaDescription: true },
      });
      if (row?.title && row?.body) return row;
    } catch {
      /* fall through to disk */
    }
  }
  return loadLocalizedFromDisk(kind, slug, locale);
}

type JournalLink = { slug: string; title: string };
let journalMemo: { at: number; rows: { slug: string; title: string; excerpt: string; category: string }[] } | null = null;
async function journalCandidates() {
  if (journalMemo && Date.now() - journalMemo.at < 30 * 60_000) return journalMemo.rows;
  let rows: { slug: string; title: string; excerpt: string; category: string }[] = [];
  if (prismaEnabled()) {
    try {
      rows =
        (await getPrisma()?.journalPost.findMany({
          where: { status: "published", indexable: true },
          orderBy: { publishedAt: "desc" },
          take: 400,
          select: { slug: true, title: true, excerpt: true, category: true },
        })) || [];
    } catch {
      rows = [];
    }
  }
  journalMemo = { at: Date.now(), rows };
  return rows;
}
const STOP = new Set("a an the and or of to in on for with by at from is are be can do does how what why which when should your you it its this that vs into about as more most use using best way india indian small business".split(" "));
const keys = (s: string) => new Set((s.toLowerCase().match(/[a-z0-9]+/g) || []).filter((t) => t.length > 2 && !STOP.has(t)).map((t) => t.replace(/(ies|es|s)$/, "")));
async function relatedJournal(post: SiteBlogPost): Promise<JournalLink[]> {
  if (post.journal?.length) return post.journal.slice(0, 3);
  const mine = keys(`${post.title} ${post.tags.join(" ")} ${post.category}`);
  const scored = (await journalCandidates())
    .map((r) => {
      const k = keys(`${r.title} ${r.category}`);
      let i = 0;
      k.forEach((x) => mine.has(x) && i++);
      return { r, s: i };
    })
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  return scored.map((x) => ({ slug: x.r.slug, title: x.r.title }));
}

function headingsOf(md: string) {
  return Array.from(md.matchAll(/^##\s+(.+)$/gm)).map((m) => ({ text: m[1].replace(/[*_`]/g, "").trim(), id: slugifyHeading(m[1]) }));
}

function textOf(children: unknown): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(textOf).join("");
  if (children && typeof children === "object" && "props" in (children as Record<string, unknown>)) return textOf((children as { props: { children?: unknown } }).props.children);
  return "";
}

export async function SiteBlogArticle({ kind, slug, locale = "en" }: { kind: SiteBlogKind; slug: string; locale?: SiteBlogLocale }) {
  const c = SITE_BLOGS[kind];
  const post = getSiteBlogPost(kind, slug)!;
  const tr = await loadLocalized(kind, slug, locale);
  const lang: SiteBlogLocale = tr ? locale : "en";
  const t = UI[lang];
  const title = tr?.title || post.title;
  const excerpt = tr?.excerpt || post.excerpt;
  const body = tr?.body || post.body;
  const heads = headingsOf(body);
  const url = siteBlogUrl(kind, slug, lang);
  const more = relatedSiteBlogPosts(post, 4);
  const moreCards = await Promise.all(
    more.map(async (p) => {
      const trMore = lang === "en" ? null : await loadLocalized(kind, p.slug, lang);
      return { post: p, title: trMore?.title || p.title, href: siteBlogUrl(kind, p.slug, lang) };
    })
  );
  const journal = await relatedJournal(post);
  const locales = publishedSiteBlogLocales(kind, slug);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title.slice(0, 110),
      description: tr?.metaDescription || post.seoDescription,
      inLanguage: lang,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      url,
      image: post.coverImage ? [new URL(post.coverImage, c.origin).toString()] : undefined,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      wordCount: post.words,
      articleSection: post.category,
      keywords: post.tags.join(", "),
      author: { "@type": "Organization", name: post.author, url: c.origin },
      publisher: { "@type": "Organization", name: "Ebenezer Digital Services", url: "https://ebenezerdigital.com", logo: { "@type": "ImageObject", url: "https://ebenezerdigital.com/brand/eben-logo-512.png" } },
      isPartOf: { "@type": "Blog", name: c.blogName, url: siteBlogUrl(kind) },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: c.siteName, item: c.origin },
        { "@type": "ListItem", position: 2, name: c.blogName, item: siteBlogUrl(kind) },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ],
    },
  ];
  return (
    <div className="sb-root" style={{ ["--sb-accent" as string]: c.accent }} lang={lang}>
      <JsonLd data={ld} />
      <SiteHeader kind={kind} />
      <article className="sb-article">
        <header className="sb-wrap sb-article-head">
          <nav className="sb-crumbs" aria-label="Breadcrumb">
            <a href={c.origin}>{c.siteName}</a>
            <span aria-hidden="true">/</span>
            <a href={siteBlogUrl(kind)}>{c.blogName}</a>
            <span aria-hidden="true">/</span>
            <a href={siteBlogTopicUrl(kind, post.category)}>{post.category}</a>
          </nav>
          <p className="sb-kicker"><a href={siteBlogTopicUrl(kind, post.category)}>{post.category}</a></p>
          <h1>{title}</h1>
          <p className="sb-dek">{excerpt}</p>
          <p className="sb-meta sb-byline">
            {t.by} <strong>{post.author}</strong> · <time dateTime={post.publishedAt}>{fmtDate(post.publishedAt, lang)}</time> · {readingMinutes(post.words)} {t.min}
            {post.updatedAt.slice(0, 10) !== post.publishedAt.slice(0, 10) ? (
              <>
                {" "}
                · {t.updated} <time dateTime={post.updatedAt}>{fmtDate(post.updatedAt, lang)}</time>
              </>
            ) : null}
          </p>
          {locales.length ? (
            <p className="sb-langs" aria-label="Language">
              {(["en", ...locales] as SiteBlogLocale[]).map((l) =>
                l === lang ? (
                  <span key={l} aria-current="true">
                    {LOCALE_LABEL[l]}
                  </span>
                ) : (
                  <a key={l} href={siteBlogUrl(kind, slug, l)} hrefLang={l} lang={l}>
                    {LOCALE_LABEL[l]}
                  </a>
                )
              )}
            </p>
          ) : null}
        </header>
        <div className="sb-wrap">
          <Cover post={post} priority className="sb-hero-cover" />
        </div>
        <div className="sb-wrap sb-article-grid">
          <aside className="sb-toc" aria-label={t.contents}>
            {heads.length > 2 ? (
              <>
                <p className="sb-toc-title">{t.contents}</p>
                <ol>
                  {heads.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`}>{h.text}</a>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
          </aside>
          <div className="sb-prose">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => <h2>{children}</h2>,
                h2: ({ children }) => <h2 id={slugifyHeading(textOf(children))}>{children}</h2>,
                a: ({ href = "", children }) => {
                  const ext = !/^https?:\/\/([a-z0-9-]+\.)*ebenezerdigital\.(com|net|info|store)(\/|$)/i.test(href) && /^https?:/i.test(href);
                  const sponsored = /amazon\.in|amzn\.to/i.test(href);
                  return (
                    <a href={href} {...(ext || sponsored ? { target: "_blank", rel: sponsored ? "sponsored nofollow noopener" : "noopener" } : {})}>
                      {children}
                    </a>
                  );
                },
                img: () => null,
              }}
            >
              {body}
            </ReactMarkdown>
            {kind === "products" || kind === "tools" ? (
              <p className="sb-disclosure">
                Some links on Ebenezer {kind === "products" ? "Products" : "Software Picks"} are affiliate links; we may earn a commission at no extra cost to you. It never changes what we recommend.
              </p>
            ) : null}
            <p className="sb-editorial">
              Written by the {c.siteName} editorial team with AI assistance, then checked against our quality and fact-check rules. Spotted a mistake? <a href="https://ebenezerdigital.com/contact">Tell us</a>.
            </p>
          </div>
        </div>
        {journal.length || more.length ? (
          <footer className="sb-wrap sb-after">
            {more.length ? (
              <section>
            {kind === "ai" ? (
              <aside className="sb-cross" aria-label="Try Eben AI">
                <p>
                  Want to try this yourself? Open <a href={c.origin}>Eben AI</a> and ask in plain English, Tamil or Hindi —
                  free, no sign-up needed to start. More guides live on the{" "}
                  <a href={siteBlogUrl(kind)}>Eben AI blog</a>.
                </p>
              </aside>
            ) : (
              <aside className="sb-cross" aria-label="Eben AI">
                <p>
                  Writing, planning or research help: <a href="https://ai.ebenezerdigital.com">Eben AI</a>. Guides like this
                  one also sit under each product&apos;s own blog.
                </p>
              </aside>
            )}
                <h2 className="sb-section-title">{t.related}</h2>
                <div className="sb-grid sb-grid-3">
                  {moreCards.map((x) => (
                    <article key={x.post.slug} className="sb-card">
                      <a href={x.href} tabIndex={-1} aria-hidden="true">
                        <Cover post={x.post} />
                      </a>
                      <p className="sb-kicker">{x.post.category}</p>
                      <h3>
                        <a href={x.href}>{x.title}</a>
                      </h3>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
            {journal.length ? (
              <section className="sb-journal">
                <h2 className="sb-section-title">{t.journal}</h2>
                <ul>
                  {journal.map((j) => (
                    <li key={j.slug}>
                      <a href={`${JOURNAL_ORIGIN}/${j.slug}`}>{j.title}</a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <p>
              <a className="sb-btn" href={siteBlogUrl(kind)}>
                ← {t.all}
              </a>
            </p>
          </footer>
        ) : null}
      </article>
    </div>
  );
}

/* ------------------------------------------------------------------ topic hub */
export async function SiteBlogTopic({ kind, slug, locale = "en" }: { kind: SiteBlogKind; slug: string; locale?: SiteBlogLocale }) {
  const c = SITE_BLOGS[kind];
  const topic = getSiteBlogTopic(kind, slug);
  const lang: SiteBlogLocale = locale === "ta" || locale === "hi" ? locale : "en";
  const tui = UI[lang];
  if (!topic || !topic.posts.some((x) => (x.words || 0) >= SITE_BLOG_MIN_INDEX_WORDS)) {
    return (
      <div className="sb-root" style={{ ["--sb-accent" as string]: c.accent }} lang={lang}>
        <SiteHeader kind={kind} />
        <main className="sb-wrap sb-index">
          <p className="sb-empty">
            {lang === "ta" ? "இந்த தலைப்பில் இன்னும் கட்டுரைகள் இல்லை." : lang === "hi" ? "इस विषय में अभी लेख नहीं हैं।" : "This topic has no published articles yet."}
          </p>
          <p>
            <a className="sb-btn" href={siteBlogUrl(kind, undefined, lang)}>
              ← {tui.all}
            </a>
          </p>
        </main>
      </div>
    );
  }
  const filtered = topic.posts.filter((x) => (x.words || 0) >= SITE_BLOG_MIN_INDEX_WORDS);
  const cards = await Promise.all(
    filtered.map(async (post) => {
      const tr = lang === "en" ? null : await loadLocalized(kind, post.slug, lang);
      return {
        post,
        title: tr?.title || post.title,
        excerpt: tr?.excerpt || post.excerpt,
        href: siteBlogUrl(kind, post.slug, lang),
      };
    })
  );
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${topic.name} — ${c.blogName}`,
      description: `Practical ${topic.name.toLowerCase()} guides from ${c.siteName}.`,
      url: siteBlogTopicUrl(kind, topic.name, lang),
      isPartOf: { "@type": "Blog", name: c.blogName, url: siteBlogUrl(kind, undefined, lang) },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: c.siteName, item: c.origin },
        { "@type": "ListItem", position: 2, name: c.blogName, item: siteBlogUrl(kind, undefined, lang) },
        { "@type": "ListItem", position: 3, name: topic.name, item: siteBlogTopicUrl(kind, topic.name, lang) },
      ],
    },
  ];
  return (
    <div className="sb-root" style={{ ["--sb-accent" as string]: c.accent }} lang={lang}>
      <JsonLd data={ld} />
      <SiteHeader kind={kind} />
      <header className="sb-wrap sb-hero">
        <nav className="sb-crumbs" aria-label="Breadcrumb">
          <a href={c.origin}>{c.siteName}</a>
          <span aria-hidden="true">/</span>
          <a href={siteBlogUrl(kind, undefined, lang)}>{c.blogName}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{topic.name}</span>
        </nav>
        <h1>{topic.name}</h1>
        <p className="sb-dek">
          {lang === "ta"
            ? `${topic.name} பற்றிய குறுகிய, நடைமுறை குறிப்புகள் — இந்தியாவில் உண்மையான வேலைக்காக. இந்தத் தலைப்பில் ${cards.length} கட்டுரை${cards.length === 1 ? "" : "கள்"}.`
            : lang === "hi"
              ? `${topic.name} पर छोटे, व्यवहारिक नोट — भारत में असली काम के लिए। इस विषय में ${cards.length} लेख।`
              : `Short, practical notes on ${topic.name.toLowerCase()} — written for real work in India, not marketing fluff. ${cards.length} article${cards.length === 1 ? "" : "s"} in this topic.`}
        </p>
      </header>
      <main className="sb-wrap sb-index">
        <div className="sb-grid">
          {cards.map((x) => (
            <article key={x.post.slug} className="sb-card">
              <a href={x.href} tabIndex={-1} aria-hidden="true">
                <Cover post={x.post} />
              </a>
              <p className="sb-kicker">{x.post.category}</p>
              <h3>
                <a href={x.href}>{x.title}</a>
              </h3>
              <p className="sb-excerpt">{x.excerpt}</p>
              <p className="sb-meta">
                {fmtDate(x.post.publishedAt, lang)} · {readingMinutes(x.post.words)} {tui.min}
              </p>
            </article>
          ))}
        </div>
        <p className="sb-topic-back">
          <a className="sb-btn" href={siteBlogUrl(kind, undefined, lang)}>
            ← {tui.all}
          </a>
        </p>
      </main>
    </div>
  );
}
