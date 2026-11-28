import type { Metadata } from "next";
import OurProducts from "../sections/OurProducts";

export const metadata: Metadata = {
  title: "Our Products | Ebenezer Digital Services, Madurai",
  description: "Products built and run by Ebenezer Digital Services, Madurai: Eben AI, Ebenezer SaaS, Products, Store, Tools, Network, Discover, Digital Information, News and Journal.",
  alternates: { canonical: "/portfolio" },
};

export default function PortfolioPage() {
  return (
    <main className="min-h-screen bg-[#070708] pt-20">
      <OurProducts showAllLink={false} />
    </main>
  );
}
