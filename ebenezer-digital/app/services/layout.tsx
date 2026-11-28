import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Services | Websites, E-commerce, Software & AI — Madurai",
    description:
      "Website design, e-commerce, custom software and SaaS, AI assistants, SEO and automation from Ebenezer Digital, Madurai. Real work, written quotes.",
    path: "/services",
    locale: resolveRequestLocale(),
  });
}

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
