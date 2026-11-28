import Link from "next/link";
import type { Metadata } from "next";
import { CatalogNav } from "../components/CatalogNav";
import { listGuides } from "@/lib/catalog/query";
import { canonicalFor } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buying Guides",
  description: "Detailed guides for laptops and Amazon.in digital products. Affiliate roundups with no invented prices or ratings.",
  alternates: { canonical: canonicalFor("/catalog/guides") },
};

export default function GuidesIndexPage() {
  const guides = listGuides();
  return (
    <>
      <CatalogNav />
      <div className="c-page py-10">
        <h1 className="text-3xl font-bold">Buying guides</h1>
        <p className="mt-2 text-[var(--c-muted)] max-w-2xl">
          Detailed shopper guides for laptops, Kindle ebooks, and software downloads. Each one is an affiliate roundup: how to choose, then a real Amazon.in search. We do not invent prices or star ratings.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((g) => (
            <Link key={g.id} href={`/guides/${g.slug}`} className="c-card p-5 hover:border-teal-300">
              {g.image ? (
                <img src={g.image} alt={g.imageAlt || ""} className="mb-3 h-16 w-auto" />
              ) : null}
              <p className="font-semibold text-lg">{g.title}</p>
              <p className="mt-2 text-sm text-[var(--c-muted)]">{g.excerpt}</p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
