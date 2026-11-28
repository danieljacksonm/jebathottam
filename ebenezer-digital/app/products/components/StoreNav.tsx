"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShoppingBag, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { STORE_CATEGORY_PAGES, orderedProducts, formatINR, productMatchesCategoryPage } from "../data";
import { productCardImage } from "../previews";
import { useStore } from "./StoreProvider";
import { useStoreI18n, type StoreLocale } from "../i18n";
import { SITE_NAV } from "@/lib/site-nav";
import { ChannelLogo } from "@/components/ChannelLogo";
import { outboundAnchorProps } from "@/lib/outbound-link";

const LOCALES: StoreLocale[] = [
  "en", "hi", "ta", "te", "ml", "kn", "bn", "mr", "gu", "pa", "ur",
  "es", "fr", "ar", "de", "pt", "ru", "ja", "ko", "zh", "tr", "id",
] as StoreLocale[];

export function StoreNav() {
  const { cartCount, setCartOpen, searchOpen, setSearchOpen } = useStore();
  const { locale, setLocale, t, lp } = useStoreI18n();
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setSearchOpen(false); setMenuOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  const published = useMemo(() => orderedProducts(), []);

  // Only published products are searchable (drafts stay hidden).
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return published
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          (p.tags || []).some((tag) => tag.toLowerCase().includes(q)),
      )
      .slice(0, 8);
  }, [query, published]);

  const liveCategories = useMemo(
    () => STORE_CATEGORY_PAGES.filter((c) => published.some((p) => productMatchesCategoryPage(p, c))),
    [published],
  );

  const navLinks = [
    { href: lp("/products/category/website-templates"), label: "Website templates" },
    { href: lp("/products/category/software"), label: "Tools & software" },
    { href: lp("/products#bundles"), label: t("bundles") },
    { href: lp("/products?price=free#all-products"), label: "Free" },
    { href: "/amazon", label: "Amazon picks" },
  ];

  return (
    <>
      <header className={cn("store-nav", solid && "is-solid")}>
        <div className="s-page flex h-16 items-center justify-between gap-6">
          <div className="flex min-w-0 items-center gap-10">
            <ChannelLogo channel="store" href={lp("/products")} variant="light" />
            <nav className="hidden items-center gap-7 lg:flex" aria-label="Store">
              {navLinks.map((item) => (
                <a key={item.label} href={item.href} className="s-navlink">
                  {item.label}
                </a>
              ))}
              <a
                href={SITE_NAV.journal}
                className="s-navlink"
                {...outboundAnchorProps(SITE_NAV.journal, "store")}
              >
                Journal
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-1">
            <Link href={lp("/products/account")} className="s-navlink mr-3 hidden md:block">
              {t("account")}
            </Link>
            <label className="mr-1 hidden md:block">
              <span className="sr-only">Language</span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as StoreLocale)}
                className="h-9 rounded-md border border-[var(--s-line)] bg-transparent px-2 text-xs font-medium text-[var(--s-ink-2)]"
                aria-label="Language"
              >
                {LOCALES.map((l) => (
                  <option key={l} value={l}>{l.toUpperCase()}</option>
                ))}
              </select>
            </label>
            <button type="button" aria-label="Search products" className="s-iconbtn" onClick={() => setSearchOpen(true)}>
              <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
              className="s-iconbtn"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {cartCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--s-ink)] px-1 text-[10px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="s-iconbtn lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-[75] overflow-y-auto bg-[var(--s-bg)] px-5 pb-10 pt-3 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mb-6 flex h-12 items-center justify-between">
            <ChannelLogo channel="store" href={lp("/products")} variant="light" />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="s-iconbtn">
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
          <nav aria-label="Store" className="border-t border-[var(--s-line)]">
            {[
              { href: lp("/products#all-products"), label: "All products" },
              ...navLinks,
              { href: lp("/products/account"), label: t("account") },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[52px] items-center border-b border-[var(--s-line)] font-display text-xl text-[var(--s-ink)]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          {liveCategories.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-sm font-medium text-[var(--s-muted)]">Browse by category</p>
              <div className="flex flex-wrap gap-2">
                {liveCategories.map((cat) => (
                  <Link key={cat.slug} href={lp(`/products/category/${cat.slug}`)} onClick={() => setMenuOpen(false)} className="s-chip">
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <div className="mt-8 grid gap-3 text-sm">
            <label className="flex items-center justify-between rounded-md border border-[var(--s-line)] bg-white px-3 py-2">
              <span className="text-[var(--s-muted)]">Language</span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as StoreLocale)}
                className="bg-transparent text-sm font-medium text-[var(--s-ink)]"
                aria-label="Language"
              >
                {LOCALES.map((l) => (
                  <option key={l} value={l}>{l.toUpperCase()}</option>
                ))}
              </select>
            </label>
            <a href={SITE_NAV.journal} className="s-link" {...outboundAnchorProps(SITE_NAV.journal, "store")}>Ebenezer Journal</a>
            <a href={`${SITE_NAV.ai}?mode=product`} className="s-link" {...outboundAnchorProps(`${SITE_NAV.ai}?mode=product`, "store")}>Ask Eben AI a product question</a>
          </div>
        </div>
      )}

      {/* Search */}
      {searchOpen && (
        <div className="fixed inset-0 z-[75] flex flex-col bg-[var(--s-bg)]" role="dialog" aria-modal="true" aria-label="Search products">
          <div className="s-page flex h-16 items-center gap-3 border-b border-[var(--s-line)]">
            <Search className="h-5 w-5 text-[var(--s-muted)]" strokeWidth={1.75} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label="Search products"
              className="flex-1 bg-transparent text-lg text-[var(--s-ink)] outline-none placeholder:text-[var(--s-muted)]"
            />
            <button type="button" onClick={() => { setSearchOpen(false); setQuery(""); }} aria-label="Close search" className="s-iconbtn">
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
          <div className="s-page flex-1 overflow-y-auto py-6">
            {results.length > 0 ? (
              <ul className="grid gap-2">
                {results.map((p) => {
                  const img = productCardImage(p);
                  return (
                    <li key={p.id}>
                      <Link
                        href={lp(`/products/${p.slug}`)}
                        onClick={() => { setSearchOpen(false); setQuery(""); }}
                        className="flex items-center gap-4 rounded-[var(--s-radius)] border border-[var(--s-line)] bg-white p-3 hover:border-[var(--s-ink)]"
                      >
                        <span className="block h-12 w-20 shrink-0 overflow-hidden rounded-md border border-[var(--s-line)] bg-[var(--s-paper)]">
                          {img ? (
                            <img src={img.src} alt="" width={80} height={50} className="h-full w-full object-cover object-top" />
                          ) : (
                            <img src="/brand/eben-mark.svg" alt="" width={24} height={24} className="m-3 h-6 w-6" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-[var(--s-ink)]">{p.name}</span>
                          <span className="block truncate text-sm text-[var(--s-muted)]">{p.tagline}</span>
                        </span>
                        <span className="s-price text-sm">{formatINR(p.price)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : query ? (
              <p className="text-[var(--s-muted)]">{t("noResults")}</p>
            ) : (
              <p className="text-sm text-[var(--s-muted)]">Search by product name, category or use, for example “restaurant” or “invoice”.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
