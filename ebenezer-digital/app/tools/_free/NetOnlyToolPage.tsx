import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getToolBySlug } from "@/lib/network/registry";
import { ToolWorkspace } from "@/components/network/tools/ToolWorkspace";
import { NET_TOOL_ALIASES } from "@/lib/free-tools-routing";
import { ALL_FREE_TOOLS, NET_EXTRA_TOOLS } from "./registry-net";
import { ToolCard, ToolIcon } from "./icons";
import { CATEGORY_META } from "./categories";
import { ThemeShell } from "./ThemeShell";
import { netMetadata, netUrl } from "./net-meta";
import "./free-tools.css";

/** .net's own tools (not among the 82) rendered in the same free-tools shell. */
export function netOnlyToolMetadata(slug: string): Metadata {
  const t = getToolBySlug(slug);
  if (!t) return {};
  return netMetadata({ title: t.seoTitle, description: t.seoDescription, path: `/tools/${slug}`, keywords: t.keywords });
}

export function NetOnlyToolPage({ slug }: { slug: string }) {
  const t = getToolBySlug(slug);
  const card = NET_EXTRA_TOOLS.find((x) => x.slug === slug);
  if (!t || !card) notFound();
  const url = netUrl(`/tools/${slug}`);
  const cm = CATEGORY_META.find((m) => m.category === card.category);
  const related = Array.from(new Set((t.related || []).map((s) => NET_TOOL_ALIASES[s] || s)))
    .map((s) => ALL_FREE_TOOLS.find((x) => x.slug === s))
    .filter((x): x is (typeof ALL_FREE_TOOLS)[number] => Boolean(x) && x!.slug !== slug);
  const more = ALL_FREE_TOOLS.filter((x) => x.category === card.category && x.slug !== slug && !related.some((r) => r.slug === x.slug)).slice(0, 6 - Math.min(related.length, 3));
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: t.name,
      description: t.seoDescription || t.description,
      url,
      applicationCategory: card.category === "Developer" ? "DeveloperApplication" : "UtilitiesApplication",
      operatingSystem: "Any (web browser)",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      publisher: { "@type": "Organization", name: "Ebenezer Digital", url: "https://ebenezerdigital.com" },
    },
    ...(t.faqs.length
      ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: t.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]
      : []),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Free tools", item: netUrl("/") },
        { "@type": "ListItem", position: 2, name: cm?.label || "All tools", item: netUrl(cm ? `/${cm.slug}` : "/tools") },
        { "@type": "ListItem", position: 3, name: t.name, item: url },
      ],
    },
  ];
  return (
    <ThemeShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="ft-wrap">
        <nav className="ft-crumbs" aria-label="Breadcrumb">
          <span>
            <Link href="/">Free tools</Link> / <Link href="/tools">All tools</Link> /{" "}
            <Link href={cm ? `/${cm.slug}` : "/tools"}>{cm?.label || card.category}</Link>
          </span>
        </nav>
        <header className="ft-hero">
          <div className="ft-title">
            <span className="ft-hero-ic"><ToolIcon slug={slug} category={card.category} size={22} /></span>
            <h1>{t.name}</h1>
          </div>
          <p>{t.description}</p>
          <ul className="ft-badges">
            {t.features.slice(0, 3).map((f) => <li key={f} className="ft-badge">{f}</li>)}
          </ul>
        </header>
        <section className="ft-card" aria-label={`${t.name} tool`}>
          <ToolWorkspace slug={slug} />
        </section>
        {t.howItWorks.length > 0 && (
          <section className="ft-sec">
            <h2>How to use the {t.name}</h2>
            <ol className="ft-steps">{t.howItWorks.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>
        )}
        {t.faqs.length > 0 && (
          <section className="ft-sec ft-faq">
            <h2>Frequently asked questions</h2>
            {t.faqs.map((f) => (
              <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
            ))}
          </section>
        )}
        <section className="ft-sec">
          <h2>Related tools</h2>
          <div className="ft-cards">{[...related.slice(0, 3), ...more].map((r) => <ToolCard key={r.slug} t={r} />)}</div>
          <p style={{ marginTop: "1rem" }}>
            <Link href="/tools" className="ft-btn">All {ALL_FREE_TOOLS.length} free tools</Link>{cm ? <> <Link href={`/${cm.slug}`} className="ft-btn">More {cm.label.toLowerCase()}</Link></> : null}
          </p>
        </section>
      </main>
    </ThemeShell>
  );
}
