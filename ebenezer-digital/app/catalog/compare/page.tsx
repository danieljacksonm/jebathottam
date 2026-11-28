import Link from "next/link";
import type { Metadata } from "next";
import { canonicalFor } from "@/lib/site-url";
import { CatalogNav } from "../components/CatalogNav";
import { CatalogAskAi } from "../components/CatalogAskAi";
import { TrackView } from "../components/TrackView";
import { formatINR, getBestOffer, getProductBySlug } from "@/lib/catalog/query";
import { bandLabel } from "@/lib/catalog/bands";
import { getCompareRows } from "@/lib/catalog/scoring";
import { discloseAffiliate } from "@/lib/catalog/affiliate";
import { resolveProductImage } from "@/lib/affiliate/images";
import { AffiliateMedia } from "@/components/AffiliateMedia";

type Props = { searchParams: { ids?: string } };

export const metadata: Metadata = {
  title: "Compare products",
  description: "Compare specs and sample offers side by side.",
  alternates: { canonical: canonicalFor("/catalog/compare") },
  robots: { index: false, follow: true },
};

export default function ComparePage({ searchParams }: Props) {
  const slugs = (searchParams.ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const products = slugs
    .map((s) => getProductBySlug(s))
    .filter(Boolean) as NonNullable<ReturnType<typeof getProductBySlug>>[];

  const { specKeys } = getCompareRows(products.map((p) => p.id));

  return (
    <>
      {products[0] ? <TrackView productId={products[0].id} type="compare" /> : null}
      <CatalogNav />
      <div className="aff-page py-8">
        <h1 className="text-3xl font-bold tracking-tight">Compare products</h1>
        <p className="mt-2 text-[var(--aff-muted)]">
          Side-by-side specs and sample prices. Add products from any product page.
        </p>

        {products.length < 2 ? (
          <div className="mt-8 aff-card p-6">
            <p className="text-[var(--aff-ink-2)]">Select at least two products to compare. Try a popular pair:</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/compare?ids=acer-aspire-5-ryzen-5-16gb,lenovo-ideapad-slim-3-i5-16gb"
                className="aff-btn aff-btn-primary"
              >
                Aspire 5 vs IdeaPad
              </Link>
              <Link
                href="/compare?ids=lenovo-loq-15-rtx-4050,hp-victus-15-rtx-3050"
                className="aff-btn aff-btn-ghost"
              >
                LOQ vs Victus
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 rounded-xl border border-teal-200 bg-[var(--aff-brand-soft)] p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--aff-brand-dk)]">
                Ebenezer note
              </p>
              <p className="mt-2 font-semibold text-lg">
                Compare specs below. Amazon prices are shown when we have a checked figure.
              </p>
              <p className="mt-2 text-sm text-[var(--aff-muted)]">
                The price on Amazon.in at checkout is the one that counts. CPU, RAM, and your use case still matter more than a number from last week.
              </p>
            </div>

            <div className="mt-6 overflow-x-auto aff-card">
              <table className="aff-table min-w-[640px]">
                <thead>
                  <tr>
                    <th>Spec</th>
                    {products.map((p) => {
                      const image = resolveProductImage({
                        name: p.name,
                        brand: p.brand,
                        image: p.image,
                        imageSourceType: p.imageSourceType,
                        brandDomain: p.brandDomain,
                      });
                      return (
                        <th key={p.id}>
                          <div className="mb-2 flex justify-center">
                            <AffiliateMedia image={image} size="thumb" />
                          </div>
                          <Link
                            href={`/p/${p.slug}`}
                            className="!normal-case !tracking-normal text-sm font-semibold text-[var(--aff-ink)] hover:text-[var(--aff-brand)]"
                          >
                            {p.name}
                          </Link>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>Price</th>
                    {products.map((p) => {
                      const offer = getBestOffer(p.id);
                      const price = typeof offer?.price === "number" ? formatINR(offer.price) : bandLabel(p.budgetBand);
                      return <td key={p.id}>{price ? `${price} on Amazon.in` : "Check price on Amazon.in"}</td>;
                    })}
                  </tr>
                  {specKeys.map((key) => (
                    <tr key={key}>
                      <th className="!normal-case !tracking-normal">{key.replace(/_/g, " ")}</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          {p.specs[key] == null ? "Information unavailable" : String(p.specs[key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th>Best for</th>
                    {products.map((p) => (
                      <td key={p.id} className="text-sm">
                        {p.bestFor.join(", ")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>Rating</th>
                    {products.map((p) => (
                      <td key={p.id}>
                        Information unavailable
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="aff-disclosure mt-8">{discloseAffiliate()}</p>
      </div>
      <CatalogAskAi />
    </>
  );
}
