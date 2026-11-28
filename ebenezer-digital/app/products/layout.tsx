import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StoreProvider } from "./components/StoreProvider";
import { StoreI18nProvider } from "./i18n";
import { EcosystemNav } from "@/components/EcosystemNav";
import { pageMetadata } from "@/lib/site-url";
import "./store.css";

export async function generateMetadata(): Promise<Metadata> {
  // /ta and /hi store pages still render English bodies: canonicalise to English and do not
  // advertise ta/hi hreflang until the store is really translated (GSC duplicate cluster).
  return pageMetadata({
    title: "Ebenezer Store | Ready-to-Use Digital Products",
    description:
      "Website templates with real source code, invoice tools, and billing software. Build, create, automate, grow. PDFs are docs only — not the product.",
    path: "/products",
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
