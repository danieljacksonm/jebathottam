"use client";

import Link from "next/link";
import { StoreNav } from "../../components/StoreNav";
import { StoreCart } from "../../components/StoreCart";
import { ProductCard } from "../../components/ProductCard";
import { StoreFooter } from "../../components/StoreFooter";
import { useStoreI18n } from "../../i18n";
import type { StoreCategoryPage } from "../../taxonomy";
import { STORE_CATEGORY_PAGES, productMatchesCategoryPage } from "../../taxonomy";
import { orderedProducts, type StoreProduct } from "../../data";

export function CategoryView({
  page,
  products,
}: {
  page: StoreCategoryPage;
  products: StoreProduct[];
}) {
  const { lp, rtl } = useStoreI18n();
  const published = orderedProducts();
  // Sibling links only for categories that actually have products (empty category URLs still resolve).
  const siblings = STORE_CATEGORY_PAGES.filter(
    (c) => c.slug === page.slug || published.some((p) => productMatchesCategoryPage(p, c)),
  );

  return (
    <div className="store-root min-h-screen" dir={rtl ? "rtl" : "ltr"}>
      <StoreNav />
      <StoreCart />
      <main>
        <section className="s-page pb-10 pt-10 lg:pt-14">
          <nav aria-label="Breadcrumb" className="text-sm text-[var(--s-muted)]">
            <Link href={lp("/products")} className="hover:text-[var(--s-ink)]">Store</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-[var(--s-ink)]">{page.name}</span>
          </nav>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="font-display s-h1 text-[var(--s-ink)]">{page.name}</h1>
              <p className="s-lead mt-4">{page.description}</p>
            </div>
            <p className="text-sm text-[var(--s-muted)]">
              {products.length} product{products.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-2" aria-label="Categories">
            {siblings.map((c) => (
              <Link
                key={c.slug}
                href={lp(`/products/category/${c.slug}`)}
                aria-current={c.slug === page.slug ? "page" : undefined}
                className="s-chip"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
        <section className="s-rule bg-[var(--s-surface)]">
          <div className="s-page py-12 lg:py-16">
            {products.length === 0 ? (
              <div className="max-w-xl">
                <p className="text-[var(--s-ink)]">Nothing is listed in this category yet.</p>
                <p className="mt-2 text-sm text-[var(--s-muted)]">
                  We only list products once the files are finished and checked.{" "}
                  <Link href={lp("/products#all-products")} className="s-link">Browse all products</Link>
                </p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 3} />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <StoreFooter />
    </div>
  );
}
