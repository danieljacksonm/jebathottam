import type { Metadata } from "next";
import "./discover.css";
import DiscoverClient from "./DiscoverClient";
import { HostWebSiteJsonLd } from "@/components/HostWebSiteJsonLd";
import { pageMetadata } from "@/lib/site-url";
import { classifyDiscoverQuery } from "@/lib/discover/classify";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { discoverShellCopy, discoverShellHas } from "@/lib/i18n/discover-shell";

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveRequestLocale();
  const copy = discoverShellCopy(locale);
  return pageMetadata({
    title: `Ebenezer Discover | ${copy.h1.replace(/\.$/, "")}`,
    description: copy.lead,
    path: "/discover",
    locale: discoverShellHas(locale) ? locale : "en",
    index: locale === "en" || discoverShellHas(locale),
  });
}

type Props = { searchParams: { q?: string; goal?: string } };

export default function DiscoverPage({ searchParams }: Props) {
  const locale = resolveRequestLocale();
  const copy = discoverShellCopy(locale);
  const q = (searchParams.q || "").slice(0, 200).trim();
  const initialResult = q ? classifyDiscoverQuery(q) : null;
  return (
    <>
      <HostWebSiteJsonLd kind="discover" />
      <DiscoverClient initialQuery={q} initialResult={initialResult} initialGoal={searchParams.goal || "all"} />
    </>
  );
}
