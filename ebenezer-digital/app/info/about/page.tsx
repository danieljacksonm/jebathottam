import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, canonicalFor } from "@/lib/site-url";
import { SITE_NAV } from "@/lib/site-nav";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { getHostPages } from "@/lib/i18n/host-pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveRequestLocale();
  const a = (getHostPages(locale).info as { about?: Record<string, string> }).about || {};
  const path = "/info/about";
  const en = canonicalFor(path, "en");
  const title = a.metaTitle || "About | Ebenezer Digital Information";
  const description = a.metaDescription || "What Ebenezer Digital Information is — a calm place for news, stories and useful ideas, explained simply.";
  const canonical = locale === "en" ? en : canonicalFor(path, locale);
  return {
    ...pageMetadata({ title, description, path }),
    title: { absolute: title },
    description,
    alternates: {
      canonical,
      languages: {
        en,
        ta: canonicalFor(path, "ta"),
        hi: canonicalFor(path, "hi"),
        "x-default": en,
      },
    },
  };
}

export default function InfoAboutPage() {
  const locale = resolveRequestLocale();
  const a = (getHostPages(locale).info as { about?: Record<string, string> }).about || {};
  return (
    <section className="info-section" style={{ paddingTop: "4rem" }} lang={locale}>
      <p className="info-kicker">{a.kicker || "About"}</p>
      <h1 className="info-h2">{a.h1 || "You are welcome here."}</h1>
      <p className="info-lead">
        {a.lead ||
          "Ebenezer Digital Information is a peaceful place to discover useful information about technology, AI and digital life — without feeling confused or overwhelmed."}
      </p>
      <div className="info-split">
        <div className="info-guide">
          <h2>{a.newsH || "News"}</h2>
          <p>{a.newsP || "What is happening now — technology, AI, business and the digital world — written clearly."}</p>
          <a className="info-btn info-btn-solid" href={SITE_NAV.news} {...outboundAnchorProps(SITE_NAV.news, "info")}>
            {a.newsCta || "Go to News"}
          </a>
        </div>
        <div className="info-guide">
          <h2>{a.journalH || "Journal"}</h2>
          <p>{a.journalP || "Stories, explanations and guides that help you understand ideas at your own pace."}</p>
          <a className="info-btn info-btn-outline" href={SITE_NAV.journal} {...outboundAnchorProps(SITE_NAV.journal, "info")}>
            {a.journalCta || "Go to Journal"}
          </a>
        </div>
      </div>
      <p style={{ marginTop: "2rem", color: "var(--info-muted)" }}>
        {a.questions || "Questions?"}{" "}
        <Link href={locale === "en" ? "/contact" : `/${locale}/contact`} style={{ color: "var(--info-accent)", fontWeight: 600 }}>
          {a.contact || "Contact us"}
        </Link>
        .
      </p>
    </section>
  );
}
