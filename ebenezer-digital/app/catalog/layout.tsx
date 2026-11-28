import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../affiliate/premium.css";
import "./catalog.css";
import { EcosystemNav } from "@/components/EcosystemNav";
import { CatalogFooter } from "./components/CatalogFooter";
import { NoteClicks } from "./components/NoteClicks";
import { X_HANDLE } from "@/lib/social-profiles";

export const metadata: Metadata = {
  title: {
    default: "Ebenezer Products — Find the right product. Buy with confidence.",
    template: "%s | Ebenezer Products",
  },
  description:
    "Compare laptops, SSDs, RAM, GPUs, monitors and more. Specs, merchants and recommendations — then buy from trusted retailers.",
  openGraph: {
    title: "Ebenezer Products",
    description: "Compare products, prices and specifications — then let Ebenezer AI help you choose.",
    url: "https://products.ebenezerdigital.com",
    siteName: "Ebenezer Products",
    type: "website",
    images: [{ url: "https://products.ebenezerdigital.com/og-image.jpg", width: 1200, height: 630, alt: "Ebenezer Products" }],
  },
  twitter: {
    card: "summary_large_image",
    site: X_HANDLE,
    title: "Ebenezer Products",
    description: "Compare products, prices and specifications — then let Ebenezer AI help you choose.",
    images: ["https://products.ebenezerdigital.com/og-image.jpg"],
  },
  alternates: {
    canonical: "https://products.ebenezerdigital.com",
  },
};

export default function CatalogLayout({ children }: { children: ReactNode }) {
  return (
    <div className="aff-root catalog-root">
      <EcosystemNav active="products" variant="light" />
      <NoteClicks />
      {children}
      <CatalogFooter />
    </div>
  );
}
