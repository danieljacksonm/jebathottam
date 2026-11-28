import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Our Work | Ebenezer Digital Services",
    description:
      "Selected projects and website work from Ebenezer Digital — practical design and development for real businesses.",
    path: "/work",
    locale: resolveRequestLocale(),
  });
}

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
