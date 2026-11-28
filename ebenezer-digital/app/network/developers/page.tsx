import Link from "next/link";
import type { Metadata } from "next";
import { ToolCard } from "@/components/network/ToolCard";
import { getToolsByCategory } from "@/lib/network/registry";
import { AI_URL, JOURNAL_URL } from "@/lib/site-url";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/developers",
    title: t("Developer Hub"),
    description: t("Developer tools, utilities, and guides from Ebenezer Digital Network."),
  });
}

export default function DevelopersPage() {
  const tools = getToolsByCategory("developer");
  const { t, href } = getNx();
  return (
    <div className="nx-page py-10">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--nx-brand)]">{t("Developer Hub")}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{t("Tools built for builders")}</h1>
      <p className="mt-3 max-w-2xl text-[var(--nx-muted)]">
        {t("Formatters, encoders, validators and generators that run privately in your browser.")}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={href("/network/guides")} className="nx-btn nx-btn-ghost">
          {t("Guides")}
        </Link>
        <a href={`${AI_URL}?mode=general`} className="nx-btn nx-btn-ghost" {...outboundAnchorProps(`${AI_URL}?mode=general`, "network")}>
          {t("Ask AI")}
        </a>
        <a href={JOURNAL_URL} className="nx-btn nx-btn-ghost" {...outboundAnchorProps(JOURNAL_URL, "network")}>
          {t("Journal articles")}
        </a>
      </div>
      <div className="nx-grid-tools mt-10">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
}
