import { Suspense } from "react";
import { AiStudio } from "./studio/AiStudio";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { SITE_EMAIL, SITE_PHONE_DISPLAY } from "@/lib/site-contact";
import { listSiteBlogPosts, readingMinutes, siteBlogTopicUrl, siteBlogUrl } from "@/lib/site-blog";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { aiShellCopy } from "@/lib/i18n/ai-shell";
import { loadLocalized } from "@/components/site-blog/SiteBlogViews";

export default async function AiPage() {
  const locale = resolveRequestLocale();
  const copy = aiShellCopy(locale);
  const lang = locale === "ta" || locale === "hi" ? locale : "en";
  const raw = listSiteBlogPosts("ai").slice(0, 6);
  const posts = await Promise.all(
    raw.map(async (p) => {
      const tr = lang === "en" ? null : await loadLocalized("ai", p.slug, lang);
      return { ...p, title: tr?.title || p.title, href: siteBlogUrl("ai", p.slug, lang) };
    })
  );
  const topics = Array.from(new Set(raw.map((p) => p.category)));

  return (
    <>
      <Suspense
        fallback={
          <div className="ai-os is-land grid min-h-screen place-items-center">
            {copy.opening}
          </div>
        }
      >
        <AiStudio />
      </Suspense>

      <section className="ai-blog-strip" lang={locale} aria-labelledby="ai-blog-h">
        <div className="ai-blog-strip-inner">
          <p className="ai-blog-kicker">{copy.blogKicker}</p>
          <h2 id="ai-blog-h">{copy.blogH}</h2>
          <p className="ai-blog-dek">{copy.blogDek}</p>
          {topics.length ? (
            <ul className="ai-blog-topics">
              {topics.map((t) => (
                <li key={t}>
                  <a href={siteBlogTopicUrl("ai", t, lang)}>{t}</a>
                </li>
              ))}
            </ul>
          ) : null}
          {posts.length ? (
            <ul className="ai-blog-list">
              {posts.map((p) => (
                <li key={p.slug}>
                  <a href={p.href}>
                    <span className="ai-blog-cat">{p.category}</span>
                    <span className="ai-blog-title">{p.title}</span>
                    <span className="ai-blog-meta">{readingMinutes(p.words)} {(copy as { minRead?: string }).minRead || "min read"}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>{copy.blogEmpty}</p>
          )}
          <p className="ai-blog-more">
            <a href={siteBlogUrl("ai", undefined, lang)}>{copy.blogMore}</a>
          </p>
        </div>
      </section>

      <footer className="sr-only focus-within:not-sr-only focus-within:fixed focus-within:bottom-0 focus-within:left-0 focus-within:right-0 focus-within:z-50 focus-within:bg-black/90 focus-within:p-4">
        <SiteLegalLinks className="text-center text-xs text-white/70" linkClassName="hover:text-white" />
      </footer>

      <section className="sr-only">
        <p>{copy.ask}</p>
        <p>
          {copy.askLead}
        </p>
        <p>
          Contact Ebenezer Digital at {SITE_EMAIL} or {SITE_PHONE_DISPLAY}.
        </p>
        <h2>Ask</h2>
        <p>Write a question. Plan a trip. Draft a message. Think out loud.</p>
        <h2>Create</h2>
        <p>Shape outlines, websites, and writing without leaving the conversation.</p>
        <h2>Analyze</h2>
        <p>Drop a document or describe a problem. The assistant stays with the work.</p>
        <h2>Discover</h2>
        <p>Explore world news, store products, and billing help from the same calm space.</p>
        <h2>Blog</h2>
        <p>
          Read the <a href="https://ai.ebenezerdigital.com/blog">Eben AI blog</a> for practical AI guides.
        </p>
      </section>
    </>
  );
}
