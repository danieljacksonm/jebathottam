import Link from "next/link";
import type { Metadata } from "next";
import { ToolCard } from "@/components/network/ToolCard";
import { NetworkSearch } from "@/components/network/NetworkSearch";
import { CATEGORY_LABELS, getLiveTools, getToolsByCategory } from "@/lib/network/registry";
import { searchNetworkToolsLocalized } from "@/lib/network/search";
import { PUBLIC_CATEGORIES } from "@/lib/network/paths";
import type { NetworkToolCategory } from "@/lib/network/types";
import { tx } from "@/lib/network/i18n";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

type Props = { searchParams: { q?: string; category?: string } };

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/tools",
    title: t("Free Online Tools — Developer, SEO, Image, Calculators & AI"),
    description: t(
      "Browse free browser-based tools for developers, SEO, images, text, business math and AI helpers. No account required."
    ),
  });
}

const TRY = [
  { label: tx("Image"), q: "image" },
  { label: tx("SEO"), q: "seo" },
  { label: tx("Developer"), q: "developer" },
  { label: tx("Calculator"), q: "calculator" },
  { label: tx("AI"), q: "ai" },
];

export default function NetworkToolsIndexPage({ searchParams }: Props) {
  const { t, href, locale } = getNx();
  const q = (searchParams.q || "").trim().slice(0, 120);
  const category = searchParams.category as NetworkToolCategory | undefined;
  let tools = q ? searchNetworkToolsLocalized(q, 100, locale === "en" ? undefined : t) : getLiveTools();
  if (category && CATEGORY_LABELS[category]) {
    tools = tools.filter((tool) => tool.category === category);
  }

  return (
    <div className="nx-page py-10">
      <h1 className="text-3xl font-bold tracking-tight">{t("Tools")}</h1>
      <p className="mt-2 text-[var(--nx-muted)]">
        {t("Every tool listed here actually works — mostly in your browser, with no login.")}
      </p>
      <div className="mt-6">
        <NetworkSearch initialQuery={q} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={href("/network/tools")} className={`nx-chip ${!category && !q ? "is-active" : ""}`}>
          {t("All")}
        </Link>
        {PUBLIC_CATEGORIES.map((c) => (
          <Link key={c} href={href(`/network/tools/c/${c}`)} className={`nx-chip ${category === c ? "is-active" : ""}`}>
            {t(CATEGORY_LABELS[c])} ({getToolsByCategory(c).length})
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-[var(--nx-muted)]">
        {q
          ? t("{count} tools for “{q}”", { count: tools.length, q })
          : tools.length === 1
            ? t("1 tool")
            : t("{count} tools", { count: tools.length })}
      </p>
      <div className="nx-grid-tools mt-4">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
      {tools.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-lg font-semibold">{t("We couldn't find that tool yet.")}</p>
          <p className="mt-2 text-[var(--nx-muted)]">{t("Try searching:")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {TRY.map((item) => (
              <Link key={item.q} href={href(`/network/tools?q=${encodeURIComponent(item.q)}`)} className="nx-chip">
                {t(item.label)}
              </Link>
            ))}
          </div>
          <Link href={href("/network/tools")} className="nx-btn nx-btn-primary mt-8 inline-flex">
            {t("Browse all tools")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
