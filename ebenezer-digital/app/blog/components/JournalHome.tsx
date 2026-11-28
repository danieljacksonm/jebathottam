import Image from "next/image";
import Link from "next/link";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { JournalHomeLanguage } from "./JournalHomeLanguage";
import { SITE_EMAIL } from "@/lib/site-contact";
import { JOURNAL_URL } from "@/lib/site-url";
import type { HomePost, JournalHomeData } from "../home-data";
import "./journal-home.css";
import { journalHomeCopy } from "@/lib/i18n/journal-home";

const serifClass = "font-[family-name:Georgia,Times_New_Roman,serif]";
const serifStyle = { fontFamily: 'Georgia, "Times New Roman", serif' } as const;

const IST = "Asia/Kolkata";

function shortDate(v?: string) {
  if (!v) return "";
  return new Date(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: IST });
}

function topic(category: string) {
  return category.replace(/^Learn · /, "");
}

function href(p: HomePost) {
  return `/blog/${p.slug}`;
}

function Meta({ p, showAuthor = true, minReadLabel = "min read" }: { p: HomePost; showAuthor?: boolean; minReadLabel?: string }) {
  return (
    <p className="jh-meta">
      {showAuthor && <span>{p.author}</span>}
      {p.publishedAt && <time dateTime={p.publishedAt}>{shortDate(p.publishedAt)}</time>}
      <span>{p.minutes} {minReadLabel}</span>
    </p>
  );
}

export function JournalHome({ data, locale = "en" }: { data: JournalHomeData; locale?: string }) {
  const { lead, secondary, sections, latest, authors, total } = data;
  const c = journalHomeCopy(locale);
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: IST,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Ebenezer Journal",
    url: JOURNAL_URL,
    isPartOf: { "@type": "WebSite", name: "Ebenezer Journal", url: JOURNAL_URL },
    publisher: { "@type": "Organization", name: "Ebenezer Digital Services", url: "https://ebenezerdigital.com" },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [lead, ...secondary, ...latest]
        .filter((p): p is HomePost => Boolean(p))
        .slice(0, 12)
        .map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${JOURNAL_URL}/blog/${p.slug}`, name: p.title })),
    },
  };

  return (
    <div className={`jh ${serifClass}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#jh-main" className="jh-skip">{c.skip}</a>

      <header className="jh-wrap jh-masthead">
        <div className="jh-topbar">
          <a href="https://ebenezerdigital.com">Ebenezer Digital</a>
          <div className="jh-topbar-right">
            <a href="/api/blog/rss">{c.rss}</a>
            <a href="#jh-subscribe">{c.newsletter}</a>
            <JournalHomeLanguage />
          </div>
        </div>
        <Link href="/" className="jh-wordmark">
          {c.wordmark}
        </Link>
        <div className="jh-dateline">
          <time dateTime={new Date().toISOString().slice(0, 10)}>{today}</time>
          <span className="jh-dateline-mid">{c.tagline}</span>
          <span>{c.publishedBy}</span>
        </div>
        <nav aria-label="Sections" className="jh-sections-nav">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
          <a href="#latest">{c.latest}</a>
          <a href="/blog/news">News</a>
        </nav>
      </header>

      <main id="jh-main" className="jh-wrap">
        {lead && (
          <section className="jh-front" aria-label="Top stories">
            <article className="jh-lead">
              <Link href={href(lead)} className="jh-lead-img" tabIndex={-1} aria-hidden>
                <Image
                  src={lead.coverImage!}
                  alt=""
                  fill
                  priority
                  fetchPriority="high"
                  quality={60}
                  sizes="(max-width: 900px) 92vw, 860px"
                  className="jh-cover"
                />
              </Link>
              <p className="jh-kicker">{topic(lead.category)}</p>
              <h1 className="jh-lead-title">
                <Link href={href(lead)}>{lead.title}</Link>
              </h1>
              <p className="jh-deck">{lead.excerpt}</p>
              <Meta minReadLabel={c.minRead} p={lead} />
            </article>

            <div className="jh-secondary">
              {secondary.map((p, i) => (
                <article key={p.slug} className="jh-second">
                  {i === 0 && p.coverImage && (
                    <Link href={href(p)} className="jh-second-img" tabIndex={-1} aria-hidden>
                      <Image src={p.coverImage} alt="" fill sizes="(max-width: 900px) 100vw, 380px" className="jh-cover" />
                    </Link>
                  )}
                  <p className="jh-kicker">{topic(p.category)}</p>
                  <h2 className="jh-h3">
                    <Link href={href(p)}>{p.title}</Link>
                  </h2>
                  {i < 2 && <p className="jh-dek-sm">{p.excerpt}</p>}
                  <Meta minReadLabel={c.minRead} p={p} showAuthor={false} />
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="jh-body">
          <div className="jh-topics">
            {sections.map((s) => {
              const [first, ...rest] = s.posts;
              return (
                <section key={s.id} id={s.id} className="jh-topic" aria-labelledby={`${s.id}-h`}>
                  <div className="jh-topic-head">
                    <h2 id={`${s.id}-h`} className="jh-section-title">{s.label}</h2>
                    <a href={`/?cat=${encodeURIComponent(s.cat)}`} className="jh-more">
                      More {s.label.toLowerCase()} <span aria-hidden>→</span>
                    </a>
                  </div>
                  <div className="jh-topic-grid">
                    <article className="jh-topic-main">
                      {first.coverImage && (
                        <Link href={href(first)} className="jh-topic-img" tabIndex={-1} aria-hidden>
                          <Image src={first.coverImage} alt="" fill sizes="(max-width: 900px) 100vw, 420px" className="jh-cover" />
                        </Link>
                      )}
                      <h3 className="jh-h3">
                        <Link href={href(first)}>{first.title}</Link>
                      </h3>
                      <p className="jh-dek-sm">{first.excerpt}</p>
                      <Meta minReadLabel={c.minRead} p={first} showAuthor={false} />
                    </article>
                    <ul className="jh-topic-list">
                      {rest.map((p) => (
                        <li key={p.slug}>
                          <h3 className="jh-h4">
                            <Link href={href(p)}>{p.title}</Link>
                          </h3>
                          <Meta minReadLabel={c.minRead} p={p} showAuthor={false} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>

          <aside id="latest" className="jh-latest" aria-labelledby="latest-h">
            <h2 id="latest-h" className="jh-section-title">{c.latest}</h2>
            <ol>
              {latest.map((p) => (
                <li key={p.slug}>
                  <time dateTime={p.publishedAt}>{shortDate(p.publishedAt)}</time>
                  <h3 className="jh-h5">
                    <Link href={href(p)}>{p.title}</Link>
                  </h3>
                  <p className="jh-meta">
                    <span>{topic(p.category)}</span>
                    <span>{p.minutes} {c.minRead}</span>
                  </p>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        <section className="jh-about" aria-labelledby="about-h">
          <div>
            <h2 id="about-h" className="jh-section-title">About the Journal</h2>
            <p className="jh-about-copy">
              The Ebenezer Journal is published by Ebenezer Digital, a small studio that builds websites, online shops
              and billing systems. We write down what we learn doing that work, plus plain-language explainers on the
              technology our clients ask about.
            </p>
          </div>
          <div>
            <h3 className="jh-label">Written by</h3>
            <ul className="jh-authors">
              {authors.map((a) => (
                <li key={a.name}>
                  <span className="jh-author-name">{a.name}</span>
                  <span className="jh-author-count">{a.count} {a.count === 1 ? "article" : "articles"}</span>
                </li>
              ))}
            </ul>
            <p className="jh-meta"><span>{total} articles published</span></p>
          </div>
          <div id="jh-subscribe">
            <h3 className="jh-label">The newsletter</h3>
            <p className="jh-dek-sm">New articles from the Journal, sent by email.</p>
            <NewsletterSignup variant="journal" source="journal-home" placeholder={c.emailPh} />
          </div>
        </section>
      </main>

      <footer className="jh-wrap jh-footer">
        <span className="jh-wordmark jh-wordmark-sm">The Ebenezer Journal</span>
        <p>
          © {new Date().getFullYear()} Ebenezer Digital Services ·{" "}
          <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a> · <a href="https://ebenezerdigital.com/contact">Contact</a>
        </p>
        <SiteLegalLinks className="jh-legal" linkClassName="" />
      </footer>
    </div>
  );
}
