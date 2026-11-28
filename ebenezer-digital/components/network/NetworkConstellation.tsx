"use client";

import Link from "next/link";
import { tx } from "@/lib/network/i18n";
import { useNx } from "@/components/network/NxI18n";

const STAGE = [
  { label: tx("Developer"), href: "/network/tools/c/developer" },
  { label: tx("SEO"), href: "/network/tools/c/seo" },
  { label: tx("Images"), href: "/network/tools/c/image" },
  { label: tx("AI helpers"), href: "/network/tools/c/ai" },
  { label: tx("Text"), href: "/network/tools/c/text" },
  { label: tx("Calculators"), href: "/network/tools/c/calculators" },
  { label: tx("Business"), href: "/network/tools/c/business" },
];

/** Lightweight hero visual — real category links, no fake nodes. */
export function NetworkConstellation() {
  const { t, href } = useNx();
  return (
    <div className="nx-stage" aria-label={t("Tool categories")}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--nx-muted)] mb-1">
        {t("Tool workspace")}
      </p>
      {STAGE.map((n) => (
        <Link key={n.label} href={href(n.href)} className="nx-stage-link">
          {t(n.label)}
          <span aria-hidden>→</span>
        </Link>
      ))}
    </div>
  );
}
