import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { InfoShell } from "@/components/info/InfoShell";
import { HostWebSiteJsonLd } from "@/components/HostWebSiteJsonLd";
import { pageMetadata, type SeoLocale } from "@/lib/site-url";
import { isSeoLocaleCode } from "@/lib/i18n/seo-locales";
import { getHostPages } from "@/lib/i18n/host-pages";
import "./info.css";

export async function generateMetadata(): Promise<Metadata> {
  const raw = (headers().get("x-eben-locale") || "en").toLowerCase();
  const locale = (isSeoLocaleCode(raw) ? raw : "en") as SeoLocale;
  const copy = getHostPages(locale).info;
  return pageMetadata({
    title: copy.metaTitle || copy.brand,
    description: copy.metaDescription || copy.heroSub,
    path: "/info",
    locale,
  });
}

export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HostWebSiteJsonLd kind="info" />
      <InfoShell>{children}</InfoShell>
    </>
  );
}
