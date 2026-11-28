import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getFreeTool } from "@/app/tools/_free/registry";
import type { Metadata } from "next";
import { ToolWorkspace } from "@/components/network/tools/ToolWorkspace";
import { ToolCard } from "@/components/network/ToolCard";
import { getLiveTools, getRelatedTools, getToolBySlug } from "@/lib/network/registry";
import { CATEGORY_LABELS } from "@/lib/network/types";
import { localizeTool } from "@/lib/network/i18n";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";
import { getGuidesForTool } from "@/lib/network/guides";
import { NETWORK_URL, AI_URL, TOOLS_URL } from "@/lib/site-url";
import { ToolViewTracker } from "./ToolViewTracker";
import { outboundAnchorProps } from "@/lib/outbound-link";

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return getLiveTools().map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const tool = getToolBySlug(params.slug);
  if (!tool) return { title: "Tool" };
  const { t } = getNx();
  return nxMetadata({
    internalPath: `/network/tools/${tool.slug}`,
    title: t(tool.seoTitle),
    description: t(tool.seoDescription),
  });
}

export default function NetworkToolPage({ params }: Props) {
  const base = getToolBySlug(params.slug);
  if (!base) {
    // The 80+ browser tools live on the tools host; send /tools/{slug} there instead of a 404.
    if (getFreeTool(params.slug)) permanentRedirect(`${TOOLS_URL}/${params.slug}`);
    notFound();
  }
  const { t, href, locale } = getNx();
  const tool = localizeTool(base, t);
  const catLabel = t(CATEGORY_LABELS[tool.category]);
  const pageUrl = `${NETWORK_URL}${href(`/network/tools/${tool.slug}`)}`;
  const related = getRelatedTools(tool.slug, 4);
  const guides = getGuidesForTool(tool.slug, 2);

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("Home"), item: `${NETWORK_URL}${locale === "en" ? "" : `/${locale}`}` },
      { "@type": "ListItem", position: 2, name: t("Tools"), item: `${NETWORK_URL}${href("/network/tools")}` },
      {
        "@type": "ListItem",
        position: 3,
        name: catLabel,
        item: `${NETWORK_URL}${href(`/network/tools/c/${tool.category}`)}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: tool.name,
        item: pageUrl,
      },
    ],
  };

  const faqLd =
    tool.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: tool.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }
      : null;

  const softLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    applicationCategory: "BrowserApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: tool.description,
    url: pageUrl,
    inLanguage: locale,
  };

  return (
    <div className="nx-page py-8">
      <ToolViewTracker slug={tool.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {faqLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      ) : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softLd) }} />

      <nav aria-label="Breadcrumb" className="text-sm text-[var(--nx-muted)]">
        <Link href={href("/network")} className="hover:text-[var(--nx-brand)]">
          {t("Home")}
        </Link>
        {" / "}
        <Link href={href("/network/tools")} className="hover:text-[var(--nx-brand)]">
          {t("Tools")}
        </Link>
        {" / "}
        <Link href={href(`/network/tools/c/${tool.category}`)} className="hover:text-[var(--nx-brand)]">
          {catLabel}
        </Link>
        {" / "}
        <span className="text-[var(--nx-ink)]">{tool.name}</span>
      </nav>

      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-[2rem]">{tool.name}</h1>
      <p className="mt-2 max-w-2xl text-base text-[var(--nx-muted)] sm:text-lg">{tool.description}</p>

      <div className="mt-6">
        <ToolWorkspace slug={tool.slug} />
      </div>

      <section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div className="nx-prose">
          <h2>{t("How to use it")}</h2>
          <ol>
            {tool.howItWorks.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <h3>{t("Features")}</h3>
          <ul>
            {tool.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        {tool.faqs.length > 0 ? (
          <div>
            <h2 className="text-xl font-bold">{t("Common questions")}</h2>
            <div className="mt-3 space-y-4">
              {tool.faqs.map((f) => (
                <div key={f.q}>
                  <p className="font-semibold">{f.q}</p>
                  <p className="mt-1 text-sm text-[var(--nx-muted)]">{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {related.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-xl font-bold">{t("Related tools")}</h2>
          <p className="mt-1 text-sm text-[var(--nx-muted)]">{t("Useful next steps for the same kind of work.")}</p>
          <div className="nx-grid-tools mt-4">
            {related.map((r) => (
              <ToolCard key={r.id} tool={r} />
            ))}
          </div>
        </section>
      ) : null}

      {guides.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-xl font-bold">{t("Related guides")}</h2>
          <ul className="mt-3 space-y-3">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={href(`/network/guides/${g.slug}`)} className="font-semibold text-[var(--nx-brand)] hover:underline">
                  {t(g.title)}
                </Link>
                <p className="text-sm text-[var(--nx-muted)]">{t(g.excerpt)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-12 mb-8 nx-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="font-semibold">{t("Need a smarter recommendation?")}</p>
          <p className="text-sm text-[var(--nx-muted)] mt-1">
            {t("Ask Ebenezer AI, or compare software on our tools directory.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`${AI_URL}?mode=general`} className="nx-btn nx-btn-primary" {...outboundAnchorProps(`${AI_URL}?mode=general`, "network")}>
            {t("Ask AI")}
          </a>
          <a href={TOOLS_URL} className="nx-btn nx-btn-ghost" {...outboundAnchorProps(TOOLS_URL, "network")}>
            {t("Compare software")}
          </a>
        </div>
      </section>
    </div>
  );
}
