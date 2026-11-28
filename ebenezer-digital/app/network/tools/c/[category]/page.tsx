import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ToolCard } from "@/components/network/ToolCard";
import {
  CATEGORY_LABELS,
  getLiveTools,
  getToolsByCategory,
} from "@/lib/network/registry";
import { CATEGORY_PATH_ALIASES, PUBLIC_CATEGORIES } from "@/lib/network/paths";
import type { NetworkToolCategory } from "@/lib/network/types";
import { tx } from "@/lib/network/i18n";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

type Props = { params: { category: string } };

const CATEGORY_INTRO: Record<string, { title: string; blurb: string; seoTitle: string; seoDescription: string }> = {
  developer: {
    title: tx("Developer tools"),
    blurb: tx("Format, validate, encode and debug common developer data — entirely in your browser."),
    seoTitle: tx("Free Developer Tools Online — JSON, Base64, JWT & More"),
    seoDescription: tx("Browser-based developer utilities: JSON formatter, JWT decoder, Base64, UUID, hash and more."),
  },
  seo: {
    title: tx("SEO tools"),
    blurb: tx("Generate meta tags, robots.txt, sitemaps and on-page helpers without signing up."),
    seoTitle: tx("Free SEO Tools Online — Meta Tags, Robots.txt & Sitemap"),
    seoDescription: tx("Create meta tags, robots.txt, sitemaps, Open Graph tags and more SEO helpers for free."),
  },
  image: {
    title: tx("Image tools"),
    blurb: tx("Compress, resize and convert images locally. Your files stay on your device."),
    seoTitle: tx("Free Image Tools Online — Compress, Resize & Convert"),
    seoDescription: tx("Compress JPG/PNG/WebP, resize images and convert formats in your browser. No upload required."),
  },
  text: {
    title: tx("Text tools"),
    blurb: tx("Count words, clean messy text, change case and remove duplicates instantly."),
    seoTitle: tx("Free Text Tools Online — Word Counter, Case Converter & More"),
    seoDescription: tx("Word counter, text cleaner, case converter and other free text utilities."),
  },
  calculators: {
    title: tx("Calculators"),
    blurb: tx("GST, EMI, percentages, units and everyday math — clear results, no ads in the way."),
    seoTitle: tx("Free Online Calculators — GST, EMI, Units & More"),
    seoDescription: tx("GST calculator, EMI, loan, percentage, age and unit converters that run in your browser."),
  },
  business: {
    title: tx("Business tools"),
    blurb: tx("Invoice math, margins and QR codes for day-to-day business work."),
    seoTitle: tx("Free Business Tools Online — Invoice, Margin & QR"),
    seoDescription: tx("Invoice calculator, profit margin and QR code tools for small business workflows."),
  },
  ai: {
    title: tx("AI tools"),
    blurb: tx("Prompt helpers and content outlines that prepare you to work with any AI — no account needed."),
    seoTitle: tx("Free AI Helper Tools — Prompts, Outlines & SEO Briefs"),
    seoDescription: tx("AI prompt generator, prompt formatter, content outline and SEO brief helpers."),
  },
  pdf: {
    title: tx("PDF tools"),
    blurb: tx("PDF utilities are coming soon. Meanwhile explore image and text tools."),
    seoTitle: tx("PDF Tools — Coming Soon"),
    seoDescription: tx("PDF tools are not live yet on Ebenezer Digital Network. Browse related image and text tools."),
  },
};

export function generateStaticParams() {
  return PUBLIC_CATEGORIES.map((category) => ({ category }));
}

export function generateMetadata({ params }: Props): Metadata {
  const key = CATEGORY_PATH_ALIASES[params.category] || params.category;
  const intro = CATEGORY_INTRO[key];
  if (!intro) return { title: "Category" };
  const { t } = getNx();
  return nxMetadata({
    internalPath: `/network/tools/c/${key}`,
    title: t(intro.seoTitle),
    description: t(intro.seoDescription),
  });
}

export default function NetworkCategoryPage({ params }: Props) {
  const key = (CATEGORY_PATH_ALIASES[params.category] || params.category) as NetworkToolCategory;
  if (!CATEGORY_LABELS[key]) notFound();
  const intro = CATEGORY_INTRO[key];
  const tools = getToolsByCategory(key);
  const relatedCats = PUBLIC_CATEGORIES.filter((c) => c !== key).slice(0, 4);
  const { t, href } = getNx();
  const label = t(CATEGORY_LABELS[key]);
  const crumbs = (
    <p className="text-sm text-[var(--nx-muted)]">
      <Link href={href("/network")} className="hover:text-[var(--nx-brand)]">
        {t("Home")}
      </Link>
      {" / "}
      <Link href={href("/network/tools")} className="hover:text-[var(--nx-brand)]">
        {t("Tools")}
      </Link>
      {" / "}
      {label}
    </p>
  );

  // Empty PDF category: do not pretend tools exist
  if (key === "pdf" || tools.length === 0) {
    return (
      <div className="nx-page py-10">
        {crumbs}
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{intro ? t(intro.title) : label}</h1>
        <p className="mt-2 text-[var(--nx-muted)]">
          {t("We haven't published tools in this category yet. Try a related area below.")}
        </p>
        <div className="nx-cat-grid mt-8">
          {PUBLIC_CATEGORIES.map((c) => (
            <Link key={c} href={href(`/network/tools/c/${c}`)} className="nx-cat-tile">
              <strong>{t(CATEGORY_LABELS[c])}</strong>
              <span>{t("{count} tools", { count: getToolsByCategory(c).length })}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="nx-page py-10">
      {crumbs}
      <h1 className="mt-3 text-3xl font-bold tracking-tight">{t(intro.title)}</h1>
      <p className="mt-2 max-w-2xl text-[var(--nx-muted)]">{t(intro.blurb)}</p>
      <p className="mt-6 text-sm text-[var(--nx-muted)]">
        {tools.length === 1 ? t("1 tool") : t("{count} tools", { count: tools.length })}
      </p>
      <div className="nx-grid-tools mt-4">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>

      <section className="mt-12 nx-prose max-w-3xl">
        <h2>{t("Why use these tools here?")}</h2>
        <p>
          {t("Every tool in this category runs in your browser when possible — so you get speed, privacy and no forced signup. Results stay on your device unless a tool clearly says otherwise.")}
        </p>
        <h3>{t("Related categories")}</h3>
        <div className="not-prose flex flex-wrap gap-2 mt-3">
          {relatedCats.map((c) => (
            <Link key={c} href={href(`/network/tools/c/${c}`)} className="nx-chip">
              {t(CATEGORY_LABELS[c])}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold">{t("Explore more")}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={href("/network/tools")} className="nx-btn nx-btn-primary">
            {t("All tools")}
          </Link>
          <Link href={href("/network/finder")} className="nx-btn nx-btn-ghost">
            {t("Tool finder")}
          </Link>
        </div>
        <p className="mt-4 text-sm text-[var(--nx-muted)]">
          {t("Looking for something else? We have {count} live tools across the network.", { count: getLiveTools().length })}
        </p>
      </section>
    </div>
  );
}
