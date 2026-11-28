import type { Metadata } from "next";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/about",
    title: t("About"),
    description: t("About Ebenezer Digital Network — free tools and developer resources."),
  });
}

export default function AboutPage() {
  const { t } = getNx();
  return (
    <div className="nx-page py-10 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("About Ebenezer Digital Network")}</h1>
      <p className="mt-4 text-[var(--nx-ink-2)] leading-relaxed">
        {t("Ebenezer Digital Network is the free-value technology platform in the Ebenezer Digital ecosystem. We publish useful browser tools, developer utilities, and practical guides so people can get work done quickly.")}
      </p>
      <p className="mt-4 text-[var(--nx-ink-2)] leading-relaxed">
        {t("This site is not an ecommerce store and not an affiliate directory. When we point to other Ebenezer properties (services, store, software comparison, hardware research, or AI), we do it contextually.")}
      </p>
    </div>
  );
}
