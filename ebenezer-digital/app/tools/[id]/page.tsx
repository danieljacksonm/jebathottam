import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle, ExternalLink, XCircle } from "lucide-react";
import { TOOLS } from "../data";
import { resolveToolImage, freshnessLabel } from "@/lib/affiliate/images";
import { AffiliateMedia } from "@/components/AffiliateMedia";
import { ToolsHeader } from "../ToolsHeader";
import { pageMetadata, AI_URL, TOOLS_URL, JOURNAL_URL } from "@/lib/site-url";
import { CROSS_SITE_BLOGS } from "@/lib/cross-site-blogs";
import { TOOLS_GUIDES } from "../guides/data";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { VISIT_REL, visitUrl } from "../affiliate-links";
import { groupForCategory } from "../taxonomy";
import { SOFTWARE_GROUP_META } from "../software-groups";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  const tool = TOOLS.find((t) => t.id === params.id);
  if (!tool) return { title: "Tool | Ebenezer Tools", robots: { index: false, follow: false } };
  const title = `${tool.name} — Review, Pricing & Alternatives`;
  const description = `${tool.tagline} Honest review with pros, cons, pricing notes and alternatives for ${tool.bestFor}.`;
  return pageMetadata({
    title,
    description,
    path: `/tools/${params.id}`,
  });
}

export default function ToolDetailPage({ params }: Props) {
  const tool = TOOLS.find((t) => t.id === params.id);
  if (!tool) notFound();

  const image = resolveToolImage({
    name: tool.name,
    logoImg: tool.logoImg,
    domain: tool.domain,
  });
  const alternatives = TOOLS.filter((t) => t.category === tool.category && t.id !== tool.id).slice(0, 4);
  const features = tool.features?.length ? tool.features : tool.pros.slice(0, 5);

  const group = groupForCategory(tool.category);
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Software picks", item: `${TOOLS_URL}/` },
      ...(group ? [{ "@type": "ListItem", position: 2, name: SOFTWARE_GROUP_META[group].h1, item: `${TOOLS_URL}/category/${group}` }] : []),
      { "@type": "ListItem", position: group ? 3 : 2, name: tool.name, item: `${TOOLS_URL}/${tool.id}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <ToolsHeader />
    <div className="aff-page py-8">
      <p className="text-sm text-[var(--aff-muted)]">
        <Link href="/" className="hover:text-[var(--aff-brand)]">
          Software picks
        </Link>{" "}
        /{" "}
        {group ? (
          <Link href={`/category/${group}`} className="hover:text-[var(--aff-brand)]">
            {SOFTWARE_GROUP_META[group].h1}
          </Link>
        ) : (
          tool.category
        )}{" "}
        / {tool.name}
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[200px_1fr]">
        <div className="aff-card p-6 flex items-center justify-center">
          <AffiliateMedia image={image} showSource />
        </div>
        <div>
          {tool.badge ? <span className="aff-badge">{tool.badge}</span> : null}
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{tool.name}</h1>
          <p className="mt-2 text-lg text-[var(--aff-muted)]">{tool.tagline}</p>
          <p className="mt-3 text-sm text-[var(--aff-ink-2)]">
            <span className="font-semibold">Category:</span> {tool.category}
          </p>
          <p className="mt-1 text-sm text-[var(--aff-ink-2)]">
            <span className="font-semibold">Best for:</span> {tool.bestFor}
          </p>
          <p className="mt-1 text-sm text-[var(--aff-ink-2)]">
            <span className="font-semibold">Pricing:</span>{" "}
            {tool.pricing.free
              ? tool.pricing.freeLabel || "Free plan available"
              : "No free plan"}
            {tool.pricing.paid ? ` · Paid from ${tool.pricing.paid}` : ""}
          </p>
          <p className="mt-1 text-sm text-[var(--aff-ink-2)]">
            <span className="font-semibold">Assessment:</span>{" "}
            {tool.ratingKind === "tested"
              ? "Hands-on tested"
              : tool.ratingKind === "verified"
                ? "Verified from official docs"
                : "Editorial assessment"}
            {typeof tool.rating === "number" ? ` · score ${tool.rating}/5` : ""}
          </p>
          <p className="aff-fresh mt-2">
            {tool.pricingVerifiedAt
              ? `Pricing last verified: ${new Date(tool.pricingVerifiedAt).toLocaleString("en", { month: "long", year: "numeric" })}`
              : tool.lastUpdated
                ? freshnessLabel(tool.lastUpdated)
                : "Pricing not independently re-verified — confirm on the official site"}
          </p>
          <p className="mt-2 text-xs text-[var(--aff-muted)]">
            <Link href="/methodology" className="underline hover:text-[var(--aff-brand)]">
              How we review tools
            </Link>
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={visitUrl(tool)}
              target={visitUrl(tool).startsWith("http") ? "_blank" : undefined}
              rel={visitUrl(tool).startsWith("http") ? VISIT_REL : undefined}
              className="aff-btn aff-btn-primary"
            >
              Visit official website <ExternalLink className="h-4 w-4" />
            </a>
            <Link href={`/compare?ids=${tool.id},${alternatives[0]?.id || ""}`} className="aff-btn aff-btn-ghost">
              Compare alternatives
            </Link>
            <Link href={`${AI_URL}?mode=tools&prompt=${encodeURIComponent(`Is ${tool.name} right for me?`)}`} className="aff-btn aff-btn-ghost">
              Ask AI
            </Link>
          </div>
          <p className="aff-disclosure mt-3">Affiliate link where applicable.</p>
        </div>
      </div>

      <section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">Overview</h2>
          <p className="mt-3 text-[var(--aff-ink-2)] leading-relaxed">{tool.description}</p>
          <h3 className="mt-6 font-semibold">Why consider it?</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {features.map((f) => (
              <li key={f} className="flex gap-2">
                <CheckCircle className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold">Pros</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {tool.pros.map((p) => (
                <li key={p} className="flex gap-2">
                  <CheckCircle className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-bold">Cons</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {tool.cons.map((c) => (
                <li key={c} className="flex gap-2">
                  <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-bold">Who should use it</h2>
            <p className="mt-2 text-sm text-[var(--aff-ink-2)]">{tool.bestFor}</p>
            <h3 className="mt-4 font-semibold">Who should avoid it</h3>
            <p className="mt-1 text-sm text-[var(--aff-muted)]">
              {tool.whoShouldAvoid || tool.cons[0] || "Information unavailable"}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-12 aff-card p-5 bg-[var(--aff-brand-soft)] border-teal-200">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--aff-brand-dk)]">Ebenezer recommendation</p>
        <p className="mt-2 text-[var(--aff-ink-2)]">
          {tool.name} fits {tool.bestFor.toLowerCase()}. Weigh the free/paid terms above and compare at least one
          alternative before you commit.
        </p>
      </section>

      {alternatives.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-xl font-bold">Alternatives</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {alternatives.map((a) => (
              <Link key={a.id} href={`/${a.id}`} className="aff-card p-4 hover:border-teal-300">
                <p className="font-semibold">{a.name}</p>
                <p className="text-sm text-[var(--aff-muted)] mt-1">{a.tagline}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-12 pb-10">
        <h2 className="text-xl font-bold">Guides &amp; comparisons</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {TOOLS_GUIDES.slice(0, 4).map((g) => (
            <li key={g.slug}>
              <Link href={`/guides/${g.slug}`} className="aff-card block p-4 hover:border-teal-300">
                <p className="font-semibold">{g.title}</p>
                <p className="mt-1 text-sm text-[var(--aff-muted)]">{g.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {CROSS_SITE_BLOGS.filter((b) => b.tags.includes("tools") || b.tags.includes("ai"))
            .slice(0, 3)
            .map((b) => (
              <li key={b.slug}>
                <a href={`${JOURNAL_URL}/${b.slug}`} className="aff-card block p-4 hover:border-teal-300" {...outboundAnchorProps(`${JOURNAL_URL}/${b.slug}`, "tools")}>
                  <p className="font-semibold">{b.title}</p>
                  <p className="mt-1 text-sm text-[var(--aff-muted)]">{b.excerpt}</p>
                </a>
              </li>
            ))}
        </ul>
      </section>
    </div>
    </>
  );
}
