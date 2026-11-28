import Link from "next/link";
import type { Metadata } from "next";
import { NETWORK_GUIDES } from "@/lib/network/guides";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/guides",
    title: t("Guides"),
    description: t("Practical guides for images, SEO, JSON, performance and developer tools."),
  });
}

export default function GuidesIndexPage() {
  const { t, href } = getNx();
  return (
    <div className="nx-page py-10">
      <h1 className="text-3xl font-bold tracking-tight">{t("Guides")}</h1>
      <p className="mt-2 text-[var(--nx-muted)] max-w-2xl">
        {t("Short, useful explainers — each tied to working tools on this network.")}
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {NETWORK_GUIDES.map((g) => (
          <Link key={g.slug} href={href(`/network/guides/${g.slug}`)} className="nx-card p-5 block no-underline text-inherit">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--nx-brand)]">{t(g.category)}</p>
            <h2 className="mt-2 text-lg font-semibold">{t(g.title)}</h2>
            <p className="mt-2 text-sm text-[var(--nx-muted)]">{t(g.excerpt)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
