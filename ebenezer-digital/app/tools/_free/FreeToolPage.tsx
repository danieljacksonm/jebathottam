import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { netMetadata, netUrl } from "./net-meta";
import { ALL_FREE_TOOLS } from "./registry-net";
import { FREE_TOOLS, getFreeTool, DOC_TOOLS } from "./registry";
import { ToolCard, ToolIcon } from "./icons";
import { CATEGORY_META } from "./categories";
import { AFFILIATE_CTAS } from "./affiliate-ctas";
import { ThemeShell } from "./ThemeShell";
import { ToolClient } from "./ToolClient";
import { getNx } from "@/lib/network/i18n-server";
import "./free-tools.css";

export function freeToolMetadata(slug: string): Metadata {
  const t = getFreeTool(slug);
  if (!t) return {};
  return netMetadata({ title: t.title, description: t.description, path: `/tools/${slug}`, keywords: t.keywords });
}

export function AffiliateSlot({ slug }: { slug: string }) {
  const cta = AFFILIATE_CTAS[slug];
  const { t } = getNx();
  // Owner: slot is reserved here (data-affiliate-slot) and stays invisible until enabled + url are set in affiliate-ctas.ts.
  if (!cta || !cta.enabled || !cta.url) return <div data-affiliate-slot={slug} hidden />;
  return (
    <aside className="ft-aff" aria-label={t("Sponsored recommendation")}>
      <div>
        <small>{t("Ad · affiliate link")}</small>
        <p style={{ margin: ".2rem 0 0" }}>{t(cta.blurb)}</p>
      </div>
      <a className="ft-btn primary" href={cta.url} target="_blank" rel="sponsored nofollow noopener">
        {t(cta.label)}
        {cta.partner ? ` — ${cta.partner}` : ""} ↗
      </a>
    </aside>
  );
}

export function FreeToolPage({ slug }: { slug: string }) {
  const tool = getFreeTool(slug);
  if (!tool) notFound();
  const { t, locale } = getNx();
  const prefix = locale && locale !== "en" ? `/${locale}` : "";
  const name = t(tool.name);
  const description = t(tool.description);
  const steps = tool.steps.map((s) => t(s));
  const faqs = tool.faqs.map((f) => ({ q: t(f.q), a: t(f.a) }));
  const url = netUrl(`/tools/${tool.slug}`);
  const related = tool.related
    .map((s) => FREE_TOOLS.find((x) => x.slug === s) || DOC_TOOLS.find((x) => x.slug === s))
    .filter(Boolean) as { slug: string; name: string; description: string }[];
  const cm = CATEGORY_META.find((m) => m.category === tool.category);
  const sameCat = FREE_TOOLS.filter((x) => x.category === tool.category && x.slug !== tool.slug && !tool.related.includes(x.slug)).slice(0, 3);

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name,
      description: description,
      url,
      applicationCategory: tool.category === "Developer" ? "DeveloperApplication" : "UtilitiesApplication",
      operatingSystem: "Any (web browser)",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      publisher: { "@type": "Organization", name: "Ebenezer Digital", url: "https://ebenezerdigital.com" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: t("How to use the {name}", { name }),
      step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Free tools"), item: netUrl(prefix || "/") },
        { "@type": "ListItem", position: 2, name: cm ? t(cm.label) : t("All tools"), item: netUrl(cm ? `/${cm.slug}` : "/tools") },
        { "@type": "ListItem", position: 3, name, item: url },
      ],
    },
  ];

  return (
    <ThemeShell>
      {/* locale */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="ft-wrap" lang={locale}>
        <nav className="ft-crumbs" aria-label={t("Breadcrumb")}>
          <span>
            <Link href={prefix || "/"}>{t("Free tools")}</Link> / <Link href={`${prefix}/tools`}>{t("All tools")}</Link> /{" "}
            <Link href={cm ? `${prefix}/${cm.slug}` : `${prefix}/tools`}>{cm ? t(cm.label) : t(tool.category)}</Link>
          </span>
        </nav>
        <header className="ft-hero">
          <div className="ft-title">
            <span className="ft-hero-ic"><ToolIcon slug={tool.slug} category={tool.category} size={22} /></span>
            <h1>{name}</h1>
          </div>
          <p>{description}</p>
          <ul className="ft-badges">
            <li className="ft-badge">{t("Free, no limits")}</li>
            <li className="ft-badge">{t("Runs in your browser")}</li>
            <li className="ft-badge">{t("No sign-up")}</li>
          </ul>
        </header>

        <section className="ft-card" aria-label={`${name} tool`}>
          <ToolClient slug={tool.slug} />
        </section>

        <div className="ft-sec">
          <AffiliateSlot slug={tool.slug} />
        </div>

        <section className="ft-sec">
          <h2>{t("How to use")} — {name}</h2>
          <ol className="ft-steps">
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>

        <section className="ft-sec ft-faq">
          <h2>{t("Frequently asked questions")}</h2>
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        <section className="ft-sec">
          <h2>{t("Related tools")}</h2>
          <div className="ft-cards">
            {[...related, ...sameCat].map((r) => (
              <ToolCard key={r.slug} t={r} />
            ))}
          </div>
          <p style={{ marginTop: "1rem" }}>
            <Link href={`${prefix}/tools`} className="ft-btn">{t("All {n} free tools", { n: ALL_FREE_TOOLS.length })}</Link>{cm ? <> <Link href={`${prefix}/${cm.slug}`} className="ft-btn">{t("More {label}", { label: t(cm.label).toLowerCase() })}</Link></> : null}
          </p>
        </section>
      </main>
    </ThemeShell>
  );
}
