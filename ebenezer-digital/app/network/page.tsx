import Link from "next/link";
import type { Metadata } from "next";
import { NetworkConstellation } from "@/components/network/NetworkConstellation";
import { NetworkSearch } from "@/components/network/NetworkSearch";
import { ToolCard } from "@/components/network/ToolCard";
import { outboundAnchorProps } from "@/lib/outbound-link";
import {
  CATEGORY_LABELS,
  getFeaturedTools,
  getLiveTools,
  getToolBySlug,
  getToolsByCategory,
} from "@/lib/network/registry";
import { PUBLIC_CATEGORIES } from "@/lib/network/paths";
import { AI_URL } from "@/lib/site-url";
import { tx } from "@/lib/network/i18n";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network",
    title: `${t("Free tools that just work")} | Ebenezer Digital Network`,
    absoluteTitle: true,
    description: t(
      "Fast, simple and powerful online tools for developers, creators, businesses and everyday digital work."
    ),
  });
}

const POPULAR_SLUGS = [
  "image-compressor",
  "json-formatter",
  "gst-calculator",
  "qr-code-generator",
  "meta-tag-generator",
  "word-counter",
];

const SUGGESTIONS = [
  { label: tx("Compress an image"), q: "compress image" },
  { label: tx("Convert photo to WebP"), q: "webp" },
  { label: tx("Calculate GST"), q: "gst" },
  { label: tx("Format JSON"), q: "format json" },
  { label: tx("Generate a QR code"), q: "qr code" },
  { label: tx("Create an SEO meta description"), q: "meta tag" },
  { label: tx("Convert units"), q: "unit converter" },
  { label: tx("Clean text"), q: "text cleaner" },
];

export default function NetworkHomePage() {
  const { t, href } = getNx();
  const popular = POPULAR_SLUGS.map((s) => getToolBySlug(s)).filter(Boolean);
  const featured = getFeaturedTools(6);
  const recent = [...getLiveTools()]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name))
    .slice(0, 6);

  return (
    <>
      <section className="nx-hero">
        <div className="nx-page grid gap-10 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-20">
          <div>
            <h1>{t("Free tools that just work.")}</h1>
            <p className="lead">
              {t("Fast, simple and powerful online tools for developers, creators, businesses and everyday digital work.")}
            </p>
            <div className="mt-8">
              <NetworkSearch large />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((ex) => (
                <Link
                  key={ex.label}
                  href={href(`/network/tools?q=${encodeURIComponent(ex.q)}`)}
                  className="nx-chip"
                >
                  {t(ex.label)}
                </Link>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={href("/network/tools")} className="nx-btn nx-btn-primary">
                {t("Explore Tools")}
              </Link>
              <a href={`${AI_URL}?mode=general`} className="nx-btn nx-btn-ghost" {...outboundAnchorProps(`${AI_URL}?mode=general`, "network")}>
                {t("Ask AI")}
              </a>
            </div>
            <div className="nx-trust">
              <span>{t("Free to use")}</span>
              <span>{t("Runs in your browser")}</span>
              <span>{t("No account required")}</span>
              <span>{t("Privacy-conscious")}</span>
            </div>
          </div>
          <NetworkConstellation />
        </div>
      </section>

      <section className="nx-page py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t("Popular tools")}</h2>
            <p className="mt-1 text-sm text-[var(--nx-muted)]">{t("Most useful starting points — open and go.")}</p>
          </div>
          <Link href={href("/network/tools")} className="text-sm font-semibold text-[var(--nx-brand)] hover:underline">
            {t("View all")}
          </Link>
        </div>
        <div className="nx-grid-tools mt-6">
          {popular.map((tool) => (tool ? <ToolCard key={tool.id} tool={tool} signal={t("Popular")} /> : null))}
        </div>
      </section>

      <section className="border-y border-[var(--nx-line)] bg-[var(--nx-bg-elev)]">
        <div className="nx-page py-12">
          <h2 className="text-2xl font-bold tracking-tight">{t("Categories")}</h2>
          <p className="mt-1 text-sm text-[var(--nx-muted)]">{t("Find the right workspace in one tap.")}</p>
          <div className="nx-cat-grid mt-6">
            {PUBLIC_CATEGORIES.map((cat) => {
              const count = getToolsByCategory(cat).length;
              return (
                <Link key={cat} href={href(`/network/tools/c/${cat}`)} className="nx-cat-tile">
                  <strong>{t(CATEGORY_LABELS[cat])}</strong>
                  <span>{count === 1 ? t("1 tool") : t("{count} tools", { count })}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="nx-page py-12">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{t("Most useful")}</h2>
            <p className="mt-1 text-sm text-[var(--nx-muted)]">{t("Editor-curated picks for everyday work.")}</p>
            <div className="nx-grid-tools mt-5" style={{ gridTemplateColumns: "1fr" }}>
              {featured.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">{t("Recently updated")}</h2>
            <p className="mt-1 text-sm text-[var(--nx-muted)]">{t("Fresh polish on tools people rely on.")}</p>
            <div className="nx-grid-tools mt-5" style={{ gridTemplateColumns: "1fr" }}>
              {recent.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="nx-page pb-16">
        <div className="nx-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">{t("Not sure which tool?")}</h2>
            <p className="mt-1 text-sm text-[var(--nx-muted)]">
              {t("Describe what you want — we recommend a real tool from this catalog.")}
            </p>
          </div>
          <Link href={href("/network/finder")} className="nx-btn nx-btn-primary">
            {t("Tool finder")} →
          </Link>
        </div>
      </section>
    </>
  );
}
