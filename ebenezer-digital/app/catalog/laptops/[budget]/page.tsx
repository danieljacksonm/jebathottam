import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { canonicalFor } from "@/lib/site-url";
import { CatalogNav } from "../../components/CatalogNav";
import { ProductCard } from "../../components/ProductCard";
import {
  applyProductFilters,
  getBestOffer,
  getProductsByCategory,
} from "@/lib/catalog/query";

// URL: /laptops/under-50000 (products host). A folder named `under-[budget]` is NOT a dynamic
// segment in the App Router (it only matched the literal path), so every budget page 404'd.
type Props = { params: { budget: string } };

const ALLOWED = new Set(["50000", "60000", "70000", "80000", "100000"]);

function budgetOf(param: string): string | null {
  const m = /^under-(\d+)$/.exec(param || "");
  return m && ALLOWED.has(m[1]) ? m[1] : null;
}

export function generateMetadata({ params }: Props): Metadata {
  const budget = budgetOf(params.budget);
  if (!budget) return { title: "Laptops", robots: { index: false, follow: true } };
  const canonical = canonicalFor(`/catalog/laptops/under-${budget}`);
  const title = `Best laptops under ₹${Number(budget).toLocaleString("en-IN")}`;
  const description = `Compare laptops under ₹${budget} with specs, sample prices, and AI-guided picks.`;
  return {
    title,
    description,
    alternates: { canonical, languages: { en: canonical, "x-default": canonical } },
    openGraph: { title, description, url: canonical, siteName: "Ebenezer Products", type: "website" },
  };
}

export default function LaptopsUnderBudgetPage({ params }: Props) {
  const budget = budgetOf(params.budget);
  if (!budget) notFound();

  const max = Number(budget);
  const products = applyProductFilters(
    getProductsByCategory("laptops"),
    { price_max: String(max) },
    getBestOffer
  );

  return (
    <>
      <CatalogNav />
      <div className="c-page py-10">
        <p className="text-sm text-[var(--c-muted)]">
          <Link href="/laptops" className="hover:text-[var(--c-brand)]">
            Laptops
          </Link>{" "}
          / under ₹{max.toLocaleString("en-IN")}
        </p>
        <h1 className="mt-2 text-3xl font-bold">Laptops under ₹{max.toLocaleString("en-IN")}</h1>
        <p className="mt-2 text-[var(--c-muted)]">
          Only products with a sample offer at or below this budget. Verify live merchant price before buying.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {products.length === 0 ? (
          <p className="mt-8 text-[var(--c-muted)]">No matching laptops in the current catalog.</p>
        ) : null}
        <p className="mt-8 text-sm">
          <Link
            href={`/recommend?q=${encodeURIComponent(`laptop under ${budget}`)}`}
            className="font-semibold text-[var(--c-brand-dk)] underline"
          >
            Get AI-guided picks for this budget →
          </Link>
        </p>
      </div>
    </>
  );
}
