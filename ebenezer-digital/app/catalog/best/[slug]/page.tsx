import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogNav } from "../../components/CatalogNav";
import { ProductVisual } from "../../components/ProductVisual";
import { bandLabel } from "@/lib/catalog/bands";
import { BuyButton } from "../../components/BuyButton";
import { getBestOffer, getCategory, getProductById, getProductsByCategory } from "@/lib/catalog/query";
import { bandsAtOrBelow, getBestPage, listBestPages } from "@/lib/catalog/autopilot";
import { canonicalFor } from "@/lib/site-url";
import { findAiImage } from "@/lib/ai-image";
import { BEST_EDITORIAL, comparePagesFor, } from "@/lib/catalog/editorial";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { bestTa, buyerUi, compareTa, productTa } from "@/lib/catalog/buyer-i18n";

export const dynamic = "force-dynamic";
const SITE = "https://products.ebenezerdigital.com";
type Props = { params: { slug: string } };

export function generateMetadata({ params }: Props): Metadata {
  const page = getBestPage(params.slug);
  if (!page) return { title: "Not found", robots: { index: false } };
  const locale = resolveRequestLocale();
  const ov = locale === "en" ? null : bestTa(page, locale);
  const title = ov ? ov.title : page.title;
  const description = ov ? ov.description : page.intro.split("\n")[0].slice(0, 155);
  const ip = `/catalog/best/${page.slug}`;
  const en = canonicalFor(ip);
  const canonical = ov ? canonicalFor(ip, locale) : en;
  const languages: Record<string, string> = { en, "x-default": en };
  if (bestTa(page, "ta")) languages.ta = canonicalFor(ip, "ta");
  if (bestTa(page, "hi")) languages.hi = canonicalFor(ip, "hi");
  return {
    title,
    description,
    alternates: { canonical, languages },
    openGraph: { title, description, url: canonical, siteName: "Ebenezer Products", type: "article", locale: ov ? (locale === "hi" ? "hi_IN" : "ta_IN") : "en_IN" },
  };
}

export default function BestUnderPage({ params }: Props) {
  const page = getBestPage(params.slug);
  if (!page) notFound();
  const bands = bandsAtOrBelow(page.band);
  const products = getProductsByCategory(page.categoryId)
    // Only products with a verified Amazon listing (ASIN) and a live affiliate offer.
    .filter((p) => p.asin && p.budgetBand && bands.includes(p.budgetBand) && getBestOffer(p.id))
    // Most-reviewed first (popularity from the Amazon.in listing when we have it).
    .sort((a, b) => ((b as { popularity?: { ratings?: number } }).popularity?.ratings ?? 0) - ((a as { popularity?: { ratings?: number } }).popularity?.ratings ?? 0))
    .slice(0, 12);
  const category = getCategory(page.categoryId);
  const editorial = BEST_EDITORIAL[page.slug];
  const compares = comparePagesFor(page.categoryId).filter((c) => !c.bestSlug || c.bestSlug === page.slug);
  const others = listBestPages().filter((p) => p.slug !== page.slug).slice(0, 8);
  const header = findAiImage(`best:${page.slug}`); // abstract AI header (never a product image)
  const locale = resolveRequestLocale();
  const ov = locale === "en" ? null : bestTa(page, locale);
  const u = buyerUi(ov ? locale : "en");
  const L = (h: string) => (ov ? `/${locale}${h}` : h);
  const T = {
    title: ov?.title ?? page.title,
    intro: ov?.intro ?? page.intro,
    checklist: ov?.checklist?.length ? ov.checklist : page.checklist,
    realityCheck: ov?.realityCheck ?? editorial?.realityCheck,
    whoShouldBuy: ov?.whoShouldBuy ?? editorial?.whoShouldBuy,
    verdict: ov?.verdict ?? editorial?.verdict,
  };
  const pt = (p: { id: string; verdict?: string; pros: string[]; cons: string[] }) => (ov ? productTa(p, locale) : null) ?? p;
  const url = `${SITE}${ov ? `/${locale}` : ""}/best/${page.slug}`;
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: u.products, item: SITE },
      { "@type": "ListItem", position: 2, name: u.guides, item: `${SITE}/best` },
      ...(category ? [{ "@type": "ListItem", position: 3, name: category.name, item: `${SITE}/${category.slug}` }] : []),
      { "@type": "ListItem", position: category ? 4 : 3, name: T.title, item: url },
    ],
  };
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: T.title,
    url,
    inLanguage: ov ? locale : "en",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": "Product", name: p.name, brand: { "@type": "Brand", name: p.brand }, image: p.image, sku: p.sku || p.id, url: `${SITE}/p/${p.slug}`, description: p.shortDescription },
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([itemList, crumbs]) }} />
      <CatalogNav />
      <div className="c-page py-10">
        <p className="text-sm text-[var(--c-muted)]">
          <Link href={L("/")} className="hover:text-[var(--c-brand)]">{u.products}</Link> / <Link href="/best" className="hover:text-[var(--c-brand)]">{u.guides}</Link>
          {category ? <> / <Link href={`/${category.slug}`} className="hover:text-[var(--c-brand)]">{category.name}</Link></> : null}
        </p>
        {header ? (
          <figure className="mt-4 overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={header.url} alt={header.alt} width={1600} height={600} className="aspect-[8/3] w-full object-cover" fetchPriority="high" />
            <figcaption className="mt-1 text-right text-[11px] text-[var(--c-muted)]">{header.caption}</figcaption>
          </figure>
        ) : null}
        <h1 className="mt-2 text-3xl font-bold">{T.title}</h1>
        <p className="mt-2 text-xs text-[var(--c-muted)]">
          {u.updated} {new Date(page.updatedAt).toLocaleDateString(ov ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })} · {u.bestNote}{ov ? ` ${u.tamilNote}` : ""}
        </p>
        <div className="mt-6 max-w-3xl space-y-4 leading-relaxed">
          {T.intro.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
        {editorial ? (
          <div className="mt-6 max-w-3xl space-y-4 leading-relaxed">
            <p><strong>{u.reality}</strong> {T.realityCheck}</p>
            <p><strong>{u.who}</strong> {T.whoShouldBuy}</p>
            <div className="rounded-xl border border-[var(--c-line,#e5e7eb)] p-5">
              <h2 className="text-lg font-semibold">{u.verdict}</h2>
              <p className="mt-2">{T.verdict}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {editorial.verdictPicks.map((id) => getProductById(id)).filter(Boolean).map((p) => (
                  <li key={p!.id}><Link className="inline-block rounded-full border px-3 py-1 text-sm hover:text-[var(--c-brand)]" href={L(`/p/${p!.slug}`)}>{p!.name}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
        {T.checklist.length ? (
          <div className="mt-6 max-w-3xl rounded-xl border border-[var(--c-line,#e5e7eb)] p-5">
            <h2 className="text-lg font-semibold">{u.checkList}</h2>
            <ul className="mt-2 list-disc pl-5 space-y-1">{T.checklist.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        ) : null}
        <h2 className="mt-10 text-2xl font-bold">{u.picks} ({products.length})</h2>
        <ol className="mt-4 space-y-4">
          {products.map((p, i) => {
            const offer = getBestOffer(p.id);
            const tx = pt(p);
            return (
              <li key={p.id} className="rounded-xl border border-[var(--c-line,#e5e7eb)] bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Link href={L(`/p/${p.slug}`)} className="mx-auto block w-32 shrink-0 sm:mx-0">
                    <ProductVisual product={p} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted)]">#{i + 1} · {p.brand}{bandLabel(p.budgetBand) ? ` · ${bandLabel(p.budgetBand)}` : ""}</p>
                    <h3 className="mt-1 text-lg font-bold"><Link href={L(`/p/${p.slug}`)} className="hover:text-[var(--c-brand)]">{p.name}</Link></h3>
                    {tx.verdict ? <p className="mt-1 text-sm text-[var(--c-ink-2,#334155)]">{tx.verdict}</p> : null}
                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                      <div><p className="font-semibold text-emerald-700">{u.pros}</p><ul className="mt-1 list-disc space-y-0.5 pl-5">{tx.pros.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>
                      <div><p className="font-semibold text-amber-700">{u.cons}</p><ul className="mt-1 list-disc space-y-0.5 pl-5">{tx.cons.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      {offer ? <BuyButton offerId={offer.id} label={u.buy} /> : null}
                      <Link href={L(`/p/${p.slug}`)} className="text-sm font-semibold text-[var(--c-brand-dk,#0f766e)]">{u.details}</Link>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-[var(--c-muted)]">{u.bestDisc}</p>
        {products[0] && getBestOffer(products[0].id) ? (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <span className="text-sm text-[var(--c-muted)]">{u.topPick} <Link className="underline" href={L(`/p/${products[0].slug}`)}>{products[0].name}</Link></span>
            <BuyButton offerId={getBestOffer(products[0].id)!.id} label={u.checkPrice} />
          </div>
        ) : null}
        {compares.length ? (
          <>
            <h2 className="mt-12 text-xl font-semibold">{u.h2h}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {compares.map((c) => <li key={c.slug}><Link className="inline-block rounded-full border px-3 py-1 text-sm hover:text-[var(--c-brand)]" href={ov && compareTa(c, locale) ? L(`/compare/${c.slug}`) : `/compare/${c.slug}`}>{(ov ? compareTa(c, locale)?.short : null) ?? c.title.split(":")[0]}</Link></li>)}
            </ul>
          </>
        ) : null}
        {others.length ? (
          <>
            <h2 className="mt-12 text-xl font-semibold">{u.more}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {others.map((o) => <li key={o.slug}><Link className="inline-block rounded-full border px-3 py-1 text-sm hover:text-[var(--c-brand)]" href={ov && bestTa(o, locale) ? L(`/best/${o.slug}`) : `/best/${o.slug}`}>{(ov ? bestTa(o, locale)?.title : null) ?? o.title}</Link></li>)}
            </ul>
          </>
        ) : null}
      </div>
    </>
  );
}
