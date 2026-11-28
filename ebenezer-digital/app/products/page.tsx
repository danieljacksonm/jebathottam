"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Search } from "lucide-react";
import { StoreNav } from "./components/StoreNav";
import { StoreCart } from "./components/StoreCart";
import { ProductCard } from "./components/ProductCard";
import { StoreFooter } from "./components/StoreFooter";
import { useStoreI18n } from "./i18n";
import { localizeProduct } from "./product-i18n";
import { productShots } from "./previews";
import {
  STORE_CATEGORY_PAGES,
  PRODUCT_TYPE_OPTIONS,
  orderedProducts,
  filterDiscoverProducts,
  productMatchesCategoryPage,
  formatINR,
  type StoreSort,
} from "./data";

const PAGE_SIZE = 12;

export default function ProductsPage() {
  const { t, rtl, locale, lp } = useStoreI18n();
  const [activeCat, setActiveCat] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [productType, setProductType] = useState("all");
  const [technology, setTechnology] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");
  const [sort, setSort] = useState<StoreSort>("featured");
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    const applyFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setActiveCat(params.get("cat") || "ALL");
      setQuery(params.get("q") || "");
      setProductType(params.get("type") || "all");
      setTechnology(params.get("tech") || "all");
      setDifficulty(params.get("difficulty") || "all");
      const price = params.get("price");
      setPriceFilter(price === "free" || price === "paid" ? price : "all");
      setSort((params.get("sort") as StoreSort | null) || "featured");
      const hash = window.location.hash.replace("#", "");
      if (!hash) return;
      requestAnimationFrame(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
    applyFromUrl();
    window.addEventListener("hashchange", applyFromUrl);
    window.addEventListener("popstate", applyFromUrl);
    return () => {
      window.removeEventListener("hashchange", applyFromUrl);
      window.removeEventListener("popstate", applyFromUrl);
    };
  }, []);

  const catalog = useMemo(() => orderedProducts(), []);
  const templates = catalog.filter((p) => p.productType === "website_template");
  const tools = catalog.filter((p) => p.productType === "digital_tool");
  const software = catalog.filter((p) => p.productType === "software");
  const bundles = catalog.filter((p) => p.isBundle);
  const freeCount = catalog.filter((p) => p.isFree || p.price === 0).length;

  // Category chips: one per category name, only when at least one published product matches.
  const chipPages = useMemo(() => {
    const seen = new Set<string>();
    return STORE_CATEGORY_PAGES.filter((c) => {
      if (seen.has(c.category)) return false;
      if (!catalog.some((p) => productMatchesCategoryPage(p, c))) return false;
      seen.add(c.category);
      return true;
    });
  }, [catalog]);

  const typeOptions = PRODUCT_TYPE_OPTIONS.filter((o) => catalog.some((p) => p.productType === o.value));

  const filtered = useMemo(() => {
    const list = filterDiscoverProducts(catalog, {
      query,
      category: "ALL",
      productType,
      technology,
      difficulty,
      price: priceFilter,
      sort,
    });
    if (activeCat === "ALL") return list;
    const page = STORE_CATEGORY_PAGES.find((c) => c.category === activeCat || c.slug === activeCat);
    return page ? list.filter((p) => productMatchesCategoryPage(p, page)) : list;
  }, [activeCat, catalog, difficulty, priceFilter, productType, query, sort, technology]);

  useEffect(() => {
    setPageIndex(0);
  }, [activeCat, query, productType, technology, difficulty, priceFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(pageIndex * PAGE_SIZE, pageIndex * PAGE_SIZE + PAGE_SIZE);

  const syncUrl = (next: { cat?: string; q?: string; type?: string; price?: string; sort?: string }) => {
    const params = new URLSearchParams();
    const cat = next.cat ?? activeCat;
    const q = next.q ?? query;
    const type = next.type ?? productType;
    const price = next.price ?? priceFilter;
    const s = next.sort ?? sort;
    if (cat && cat !== "ALL") params.set("cat", cat);
    if (q.trim()) params.set("q", q.trim());
    if (type !== "all") params.set("type", type);
    if (technology !== "all") params.set("tech", technology);
    if (difficulty !== "all") params.set("difficulty", difficulty);
    if (price !== "all") params.set("price", price);
    if (s !== "featured") params.set("sort", s);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/products?${qs}#all-products` : "/products#all-products");
  };

  const heroShots = templates.flatMap((p) => productShots(p).slice(0, 1)).slice(0, 3);
  const saas = software[0];
  const saasShot = saas ? productShots(saas)[0] : null;

  return (
    <div className="store-root" dir={rtl ? "rtl" : "ltr"}>
      <StoreNav />
      <StoreCart />

      <main>
        {/* Hero */}
        <section className="s-page pb-16 pt-12 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            <div>
              <p className="s-section-label">{t("heroKicker")}</p>
              <h1 className="font-display s-h1 max-w-[15ch] text-[var(--s-ink)]">
                {t("heroTitle")}
              </h1>
              <p className="s-lead mt-6">
                {t("heroLead")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={lp("/products/category/website-templates")} className="s-btn-primary">
                  {t("browseTemplates")} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href={lp("/products/category/software")} className="s-btn-outline">
                  {t("tryFreeTools")}
                </Link>
              </div>
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-[var(--s-line)] pt-6">
                <div>
                  <dt className="text-xs text-[var(--s-muted)]">{t("websiteTemplates")}</dt>
                  <dd className="font-display mt-1 text-3xl text-[var(--s-ink)]">{templates.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--s-muted)]">{t("browserTools")}</dt>
                  <dd className="font-display mt-1 text-3xl text-[var(--s-ink)]">{tools.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--s-muted)]">{t("freeToUse")}</dt>
                  <dd className="font-display mt-1 text-3xl text-[var(--s-ink)]">{freeCount}</dd>
                </div>
              </dl>
            </div>
            {heroShots.length >= 3 && (
              <div className="s-hero-stage" aria-hidden="true">
                {heroShots.map((s, i) => (
                  <div key={s.src} className={`s-hero-shot ${["a", "b", "c"][i]}`}>
                    <Image
                      src={s.src}
                      alt=""
                      width={800}
                      height={500}
                      sizes="(min-width: 1024px) 430px, 0px"
                      priority={i === 0}
                      loading={i === 0 ? undefined : "lazy"}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Templates */}
        {templates.length > 0 && (
          <section id="templates" className="s-rule bg-[var(--s-surface)]">
            <div className="s-page s-sec">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="s-section-label">{t("websiteTemplates")}</p>
                  <h2 className="font-display s-h2 text-[var(--s-ink)]">{t("completeSites")}</h2>
                  <p className="mt-3 text-[var(--s-muted)]">
                    {t("templatesNote")}
                  </p>
                </div>
                <Link href={lp("/products/category/website-templates")} className="s-link text-sm">
                  All templates
                </Link>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {templates.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i === 0} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Tools */}
        {tools.length > 0 && (
          <section id="tools" className="s-rule">
            <div className="s-page s-sec">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="s-section-label">Free browser tools</p>
                  <h2 className="font-display s-h2 text-[var(--s-ink)]">Everyday business paperwork, done in minutes</h2>
                  <p className="mt-3 text-[var(--s-muted)]">
                    Open a tool, fill in your details, then print or save as PDF. Nothing to install and no account needed.
                  </p>
                </div>
                <Link href={lp("/products/category/software")} className="s-link text-sm">
                  All tools
                </Link>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {tools.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Software */}
        {saas && (
          <section className="s-rule bg-[var(--s-surface)]">
            <div className="s-page s-sec">
              <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                {saasShot && (
                  <Link href={lp(`/products/${saas.slug}`)} className="s-frame block">
                    <div className="s-frame-bar" aria-hidden="true"><i /><i /><i /></div>
                    <img src={saasShot.src} alt={saasShot.alt} width={1280} height={800} loading="lazy" className="block w-full" />
                  </Link>
                )}
                <div>
                  <p className="s-section-label">Software</p>
                  <h2 className="font-display s-h2 text-[var(--s-ink)]">{localizeProduct(saas, locale).name}</h2>
                  <p className="mt-4 text-[var(--s-muted)]">{localizeProduct(saas, locale).description}</p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link href={lp(`/products/${saas.slug}`)} className="s-btn-primary">
                      View details <ArrowRight className="h-4 w-4" />
                    </Link>
                    <span className="text-sm text-[var(--s-muted)]">Price: <span className="s-price">{formatINR(saas.price)}</span></span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* How it works */}
        <section className="s-rule">
          <div className="s-page s-sec">
            <p className="s-section-label">How it works</p>
            <h2 className="font-display s-h2 max-w-xl text-[var(--s-ink)]">See it, download it, make it yours</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {[
                ["Preview first", "Every template has a live preview and screenshots of its pages. Tools open straight in the browser."],
                ["Download the files", "Free products download right away. Template ZIPs contain the HTML, CSS, JavaScript, photos, README and licence."],
                ["Edit and publish", "Change the text in any editor, set your email in one config file and upload to any static host."],
              ].map(([title, body], i) => (
                <li key={title} className="border-t border-[var(--s-ink)] pt-5">
                  <p className="text-sm font-medium text-[var(--s-muted)]">0{i + 1}</p>
                  <h3 className="mt-2 text-lg font-semibold text-[var(--s-ink)]">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--s-muted)]">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* All products */}
        <section id="all-products" className="s-rule bg-[var(--s-surface)]">
          <div className="s-page s-sec">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="s-section-label">{t("featured")}</p>
                <h2 className="font-display s-h2 text-[var(--s-ink)]">All products</h2>
              </div>
              <Link href={lp("/products/roadmap")} className="s-link text-sm">
                Coming soon
              </Link>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
              <label className="relative block max-w-xl">
                <span className="sr-only">Search products</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--s-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    syncUrl({ q: e.target.value });
                  }}
                  placeholder="Search by name or use, e.g. restaurant, invoice"
                  className="s-input"
                />
              </label>
              <div className="grid grid-cols-3 gap-3 sm:w-[30rem]">
                <label className="text-xs text-[var(--s-muted)]">
                  <span className="sr-only">Type</span>
                  <select
                    value={productType}
                    onChange={(e) => {
                      setProductType(e.target.value);
                      syncUrl({ type: e.target.value });
                    }}
                    className="s-select"
                    aria-label="Product type"
                  >
                    <option value="all">All types</option>
                    {typeOptions.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[var(--s-muted)]">
                  <span className="sr-only">Price</span>
                  <select
                    value={priceFilter}
                    onChange={(e) => {
                      const v = e.target.value as "all" | "free" | "paid";
                      setPriceFilter(v);
                      syncUrl({ price: v });
                    }}
                    className="s-select"
                    aria-label="Price"
                  >
                    <option value="all">Any price</option>
                    <option value="free">Free</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
                <label className="text-xs text-[var(--s-muted)]">
                  <span className="sr-only">Sort</span>
                  <select
                    value={sort}
                    onChange={(e) => {
                      const v = e.target.value as StoreSort;
                      setSort(v);
                      syncUrl({ sort: v });
                    }}
                    className="s-select"
                    aria-label="Sort"
                  >
                    <option value="featured">Featured</option>
                    <option value="newest">Newest</option>
                    <option value="name">Name</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {[{ category: "ALL", name: "All", slug: "all" }, ...chipPages].map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  aria-pressed={activeCat === c.category}
                  onClick={() => {
                    setActiveCat(c.category);
                    syncUrl({ cat: c.category });
                  }}
                  className="s-chip"
                >
                  {c.name}
                </button>
              ))}
            </div>

            <p className="mb-6 mt-6 text-sm text-[var(--s-muted)]" aria-live="polite">
              {filtered.length} product{filtered.length === 1 ? "" : "s"}
              {filtered.length > PAGE_SIZE ? ` · page ${pageIndex + 1} of ${pageCount}` : ""}
            </p>

            {filtered.length === 0 ? (
              <p className="rounded-[var(--s-radius)] border border-[var(--s-line)] p-10 text-center text-[var(--s-muted)]">
                No products match these filters. Clear the search or choose All.
              </p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {paged.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}

            {pageCount > 1 && (
              <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
                <button
                  type="button"
                  disabled={pageIndex === 0}
                  onClick={() => setPageIndex((n) => Math.max(0, n - 1))}
                  className="s-chip disabled:opacity-40"
                >
                  Previous
                </button>
                {Array.from({ length: pageCount }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-current={i === pageIndex ? "page" : undefined}
                    onClick={() => setPageIndex(i)}
                    className="s-chip"
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={pageIndex >= pageCount - 1}
                  onClick={() => setPageIndex((n) => Math.min(pageCount - 1, n + 1))}
                  className="s-chip disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </section>

        {/* Bundles */}
        {bundles.length > 0 && (
          <section id="bundles" className="s-rule">
            <div className="s-page s-sec">
              <p className="s-section-label">{t("bundles")}</p>
              <h2 className="font-display s-h2 text-[var(--s-ink)]">Bundles</h2>
              <p className="mt-3 max-w-2xl text-[var(--s-muted)]">Recommended sets of products that work well together.</p>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {bundles.map((b) => (
                  <ProductCard key={b.id} product={b} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <StoreFooter />
    </div>
  );
}
