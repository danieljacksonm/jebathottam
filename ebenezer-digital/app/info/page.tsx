import Link from "next/link";
import { SafeImage } from "@/components/info/SafeImage";
import { NewsletterForm } from "./NewsletterForm";
import { DESK_PHOTOS } from "@/lib/news-photos";
import { db } from "@/lib/db";
import { loadArticles } from "@/lib/content-engine";
import { SITE_NAV, journalArticleHref, journalCategoryHref } from "@/lib/site-nav";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { getHostPages } from "@/lib/i18n/host-pages";
import { applyBlogLocaleList } from "@/lib/blog-localize";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { getTechStories } from "@/lib/info-tech-news";
import { TechNewsGrid, TechNewsItemListJsonLd } from "@/components/info/TechNewsGrid";

export const revalidate = 300;

function readingMins(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

const TOPICS = [
  { key: "topicTechnology", label: "Technology", href: journalCategoryHref("Technology"), img: DESK_PHOTOS.tech },
  { key: "topicAI", label: "AI", href: `${SITE_NAV.journal}?q=AI`, img: DESK_PHOTOS.tech },
  { key: "topicBusiness", label: "Business", href: journalCategoryHref("Business"), img: DESK_PHOTOS.business },
  { key: "topicWebsites", label: "Websites", href: `${SITE_NAV.journal}?q=website`, img: DESK_PHOTOS.world },
  { key: "topicTools", label: "Digital Tools", href: SITE_NAV.network, img: DESK_PHOTOS.tech },
  { key: "topicLife", label: "Digital Life", href: `${SITE_NAV.journal}?q=digital`, img: DESK_PHOTOS.asia },
  { key: "topicTravel", label: "Travel", href: `${SITE_NAV.journal}?q=travel`, img: DESK_PHOTOS.europe },
  { key: "topicHowTo", label: "How-To Guides", href: "/guides", img: DESK_PHOTOS.science },
] as const;

export default async function InfoHomePage() {
  const locale = resolveRequestLocale();
  const copy = getHostPages(locale).info;
  const posts = await db.getBlogPosts(true).catch(() => []);
  const blog = applyBlogLocaleList(
    posts
      .slice()
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt || 0).getTime() -
          new Date(a.publishedAt || a.createdAt || 0).getTime()
      )
      .slice(0, 6),
    locale
  );
  const picks = blog.slice(0, 3);
  const tech = await getTechStories(6);
  const guides = loadArticles("info-guides").filter((g) => g.indexable !== false).slice(0, 4);

  return (
    <>
      <section className="info-hero" aria-label={copy.h1}>
        <div className="info-hero-media" aria-hidden>
          <SafeImage src={DESK_PHOTOS.default} alt="" priority />
          <div className="info-hero-shade" />
        </div>
        <div className="info-hero-content">
          <p className="info-kicker" style={{ color: "#9fe0c8" }}>
            {copy.brand}
          </p>
          <h1>{copy.h1}</h1>
          <p className="info-hero-sub">
            {copy.heroSub}
          </p>
          <div className="info-cta-row">
            <a className="info-btn info-btn-primary" href="https://journal.ebenezerdigital.info/">
              {copy.readBlog}
            </a>
            <a className="info-btn info-btn-secondary" href={SITE_NAV.news} {...outboundAnchorProps(SITE_NAV.news, "info")}>
              {copy.openNews}
            </a>
            <a className="info-btn info-btn-secondary" href="/guides">
              {copy.guides}
            </a>
            <a className="info-btn info-btn-secondary" href="/search">
              {copy.search}
            </a>
          </div>
        </div>
      </section>

      {/* News lives only on news.ebenezerdigital.info — this host links out, it does not list stories. */}
      <section className="info-section info-section-featured" aria-labelledby="news-heading">
        <p className="info-kicker">{copy.newsKicker}</p>
        <h2 className="info-h2" id="news-heading">
          Ebenezer News
        </h2>
        <p className="info-lead">{copy.newsLead}.</p>
        <div className="info-cta-row" style={{ marginTop: "1.5rem" }}>
          <a className="info-btn info-btn-solid" href={SITE_NAV.news} {...outboundAnchorProps(SITE_NAV.news, "info")}>
            {copy.openNews}
          </a>
        </div>
      </section>

      {tech.length > 0 ? (
        <section className="info-section" aria-labelledby="tech-heading">
          <TechNewsItemListJsonLd stories={tech} name="Tech news from Ebenezer News" />
          <p className="info-kicker">Technology</p>
          <h2 className="info-h2" id="tech-heading">
            Tech news
          </h2>
          <p className="info-lead">Recent stories on AI, phones, apps, security, telecom and startups from Ebenezer News.</p>
          <TechNewsGrid stories={tech} />
          <div className="info-cta-row" style={{ marginTop: "1.5rem" }}>
            <a className="info-btn info-btn-outline" href="/tech-news">
              More tech news
            </a>
          </div>
        </section>
      ) : null}

      <section className="info-section" aria-labelledby="blog-heading">
        <p className="info-kicker">{copy.journalKicker}</p>
        <h2 className="info-h2" id="blog-heading">
          {copy.journalH2}
        </h2>
        <p className="info-lead">
          {copy.journalLead}
        </p>
        <div className="info-card-grid cols-3">
          {blog.map((post) => {
            const mins = readingMins(`${post.title} ${post.excerpt || ""}`);
            const published = post.publishedAt || post.createdAt;
            return (
              <a key={post.id} className="info-story-card" href={journalArticleHref(post.slug)}>
                <div className="info-story-media">
                  <SafeImage src={post.coverImage || DESK_PHOTOS.world} alt={post.title || ""} fill />
                </div>
                <div className="info-story-body">
                  <p className="info-meta">
                    {post.category || "Article"} · {mins} {copy.minRead}
                    {published
                      ? ` · ${new Date(published).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}`
                      : ""}
                  </p>
                  <h3 className="info-story-title">{post.title}</h3>
                  <p className="info-story-dek">{post.excerpt}</p>
                  <span className="info-badge">{copy.readOnJournal}</span>
                </div>
              </a>
            );
          })}
        </div>
        <div className="info-cta-row" style={{ marginTop: "1.5rem" }}>
          <a className="info-btn info-btn-outline" href={SITE_NAV.journal} {...outboundAnchorProps(SITE_NAV.journal, "info")}>
            {copy.allJournal}
          </a>
        </div>
      </section>

      {picks.length > 0 ? (
        <section className="info-section" aria-labelledby="picks-heading">
          <p className="info-kicker">{copy.picksKicker}</p>
          <h2 className="info-h2" id="picks-heading">
            {copy.picksH2}
          </h2>
          <div className="info-card-grid cols-3">
            {picks.map((post) => (
              <a key={post.id} className="info-story-card" href={journalArticleHref(post.slug)}>
                <div className="info-story-body">
                  <p className="info-meta">{post.category || "Pick"}</p>
                  <h3 className="info-story-title">{post.title}</h3>
                  <p className="info-story-dek">{post.excerpt}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      <section className="info-section" aria-labelledby="guides-heading">
        <p className="info-kicker">{copy.guidesKicker}</p>
        <h2 className="info-h2" id="guides-heading">
          {copy.guidesH2}
        </h2>
        <p className="info-lead">{copy.guidesLead}</p>
        <div className="info-card-grid cols-3">
          {guides.length ? (
            guides.map((g) => (
              <Link key={g.slug} className="info-story-card" href={`/guides/${g.slug}`}>
                <div className="info-story-body">
                  <p className="info-meta">{copy.guideMeta}</p>
                  <h3 className="info-story-title">{g.title}</h3>
                  <p className="info-story-dek">{g.excerpt}</p>
                </div>
              </Link>
            ))
          ) : (
            <p className="info-lead">{copy.guidesSoon}</p>
          )}
        </div>
        <div className="info-cta-row" style={{ marginTop: "1.5rem" }}>
          <a className="info-btn info-btn-outline" href="/guides">
            {copy.browseGuides}
          </a>
        </div>
      </section>

      <section className="info-section" aria-labelledby="cats-heading">
        <p className="info-kicker">{copy.topicsKicker}</p>
        <h2 className="info-h2" id="cats-heading">
          {copy.topicsH2}
        </h2>
        <div className="info-cat-grid">
          {TOPICS.map((c) => (
            <a key={c.label} className="info-cat" href={c.href}>
              <SafeImage src={c.img} alt="" />
              <span>{copy[c.key]}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="info-section" aria-labelledby="mail-heading">
        <p className="info-kicker">{copy.newsletterKicker}</p>
        <h2 className="info-h2" id="mail-heading">
          {copy.newsletterH2}
        </h2>
        <NewsletterForm />
      </section>
    </>
  );
}
