import Image from "next/image";
import Link from "next/link";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { catalogHomeUi } from "@/lib/catalog/buyer-i18n";

const CATS = [
  { href: "/prices", key: "Price compare" },
  { href: "/smartphones", key: "Mobiles" },
  { href: "/smartphones?band=under-15k", key: "Under ₹15k" },
  { href: "/headphones", key: "Earbuds" },
  { href: "/smartwatches", key: "Smartwatches" },
  { href: "/laptops", key: "Laptops" },
  { href: "/tablets", key: "Tablets" },
  { href: "/power-banks", key: "Power banks" },
  { href: "/chargers", key: "Chargers" },
  { href: "/streaming", key: "Fire TV" },
  { href: "/ereaders", key: "Kindle" },
  { href: "/guides", key: "Buying guides" },
] as const;

/** Server-rendered header: no client JS. */
export function CatalogNav() {
  const locale = resolveRequestLocale();
  const h = catalogHomeUi(locale);
  const prefix = locale === "en" ? "" : `/${locale}`;
  const L = (path: string) => {
    if (!prefix) return path;
    if (path.startsWith("http")) return path;
    const [p, q] = path.split("?");
    return `${prefix}${p}${q ? `?${q}` : ""}`;
  };
  return (
    <header className="ph" lang={locale}>
      <div className="c-page ph-top">
        <Link href={L("/")} className="ph-logo">
          <Image src="/brand/eben-mark.svg" alt="" width={32} height={32} className="ph-logo-mark" priority />
          <span>
            <span className="ph-name">Ebenezer Products</span>
            <span className="ph-tag">{h.tag}</span>
          </span>
        </Link>
        <form action={L("/q")} method="get" className="ph-search" role="search">
          <label htmlFor="ph-q" className="sr-only">{h.searchLabel}</label>
          <input id="ph-q" name="q" type="search" placeholder={h.searchPh} autoComplete="off" />
          <button type="submit" aria-label={h.searchBtn}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>
          </button>
        </form>
        <Link href={L("/compare")} className="ph-compare">{h.compare}</Link>
      </div>
      <nav className="ph-cats" aria-label="Categories">
        <div className="c-page ph-cats-row">
          {CATS.map((c) => (
            <Link key={c.href} href={L(c.href)}>{h.nav[c.key] || c.key}</Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
