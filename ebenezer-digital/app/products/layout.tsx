import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StoreProvider } from "./components/StoreProvider";
import { StoreI18nProvider } from "./i18n";
import { EcosystemNav } from "@/components/EcosystemNav";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { isPublishedLocale } from "@/lib/i18n/published-locales";
import "./store.css";

const STORE_SHELL = new Set(["en", "ta", "hi", "te", "ml", "kn", "ar", "fr", "de", "es"]);

export async function generateMetadata(): Promise<Metadata> {
  const requested = resolveRequestLocale();
  const translated = requested === "en" || (STORE_SHELL.has(requested) && isPublishedLocale(requested));
  return pageMetadata({
    title: "Ebenezer Store | Ready-to-Use Digital Products",
    description:
      "Website templates with real source code, invoice tools, and billing software. Build, create, automate, grow. PDFs are docs only — not the product.",
    path: "/products",
    locale: translated ? requested : "en",
    index: translated,
  });
}

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return (
    <StoreI18nProvider>
      <StoreProvider>
        <EcosystemNav active="store" variant="light" />
        {children}
      </StoreProvider>
    </StoreI18nProvider>
  );
}
