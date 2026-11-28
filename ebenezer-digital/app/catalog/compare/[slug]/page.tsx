import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogNav } from "../../components/CatalogNav";
import { ProductVisual } from "../../components/ProductVisual";
import { BuyButton } from "../../components/BuyButton";
import { formatINR, getBestOffer, getCategory, getProductById } from "@/lib/catalog/query";
import { getBestPage } from "@/lib/catalog/autopilot";
import { bandLabel } from "@/lib/catalog/bands";
import { COMPARE_PAGES, getComparePage } from "@/lib/catalog/editorial";
import { canonicalFor } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { bestTa, buyerUi, compareTa, productTa, SPEC_LABELS_TA } from "@/lib/catalog/buyer-i18n";

export const dynamic = "force-dynamic";
const SITE = "https://products.ebenezerdigital.com";
type Props = { params: { slug: string } };

const SPEC_LABELS: Record<string, string> = {
  chipset: "Chipset", cpu: "Processor", ram_gb: "RAM", storage_gb: "Storage", display: "Display", refresh_hz: "Refresh rate",
  battery_mah: "Battery", charging_w: "Charging", main_camera_mp: "Main camera", ois: "OIS", ip_rating: "Water/dust rating",
  network: "Network", weight: "Weight",
};
function fmt(key: string, v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  if (key === "ram_gb" || key === "storage_gb") return `${v}GB`;
  if (key === "refresh_hz") return `${v}Hz`;
  if (key === "battery_mah") return `${v}mAh`;
  if (key === "charging_w") return `${v}W`;
  if (key === "main_camera_mp") return `${v}MP`;
  return String(v);
}

export function generateMetadata({ params }: Props): Metadata {
  const page = getComparePage(params.slug);
  if (!page) return { title: "Not found", robots: { index: false } };
  const locale = resolveRequestLocale();
  const ov = locale === "en" ? null : compareTa(page, locale);
  const title = ov ? ov.title : page.title;
  const description = ov ? ov.description : page.description;
  const ip = `/catalog/compare/${page.slug}`;
  const en = canonicalFor(ip);
  const canonical = ov ? canonicalFor(ip, locale) : en;
  const languages: Record<string, string> = { en, "x-default": en };
  if (compareTa(page, "ta")) languages.ta = canonicalFor(ip, "ta");
  if (compareTa(page, "hi")) languages.hi = canonicalFor(ip, "hi");
  return {
    title,
    description,
    alternates: { canonical, languages },
    openGraph: { title, description, url: canonical, siteName: "Ebenezer Products", type: "article", locale: ov ? (locale === "hi" ? "hi_IN" : "ta_IN") : "en_IN" },
  };
}

export default function ComparePairPage({ params }: Props) {
  const page = getComparePage(params.slug);
  if (!page) notFound();
  const a = getProductById(page.a);
  const b = getProductById(page.b);
  if (!a || !b) notFound();
  const pair = [a, b];
  const keys = Object.keys(SPEC_LABELS).filter((k) => pair.some((p) => (p.specs as Record<string, unknown>)?.[k] !== undefined));
  const category = getCategory(page.categoryId);
  const best = page.bestSlug ? getBestPage(page.bestSlug) : undefined;
  const others = COMPARE_PAGES.filter((c) => c.slug !== page.slug);
  const locale = resolveRequestLocale();
  const ov = locale === "en" ? null : compareTa(page, locale);
  const u = buyerUi(ov ? locale : "en");
  const L = (h: string) => (ov ? `/${locale}${h}` : h);
  const LBL = ov ? SPEC_LABELS_TA : SPEC_LABELS;
  const T = ov ?? page;
  const pt = (p: { id: string; verdict?: string; pros: string[]; cons: string[] }) => (ov ? productTa(p, locale) : null) ?? p;
  const url = `${SITE}${ov ? `/${locale}` : ""}/compare/${page.slug}`;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: T.title,
      url,
      inLanguage: ov ? locale : "en",
      itemListElement: pair.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: { "@type": "Product", name: p.name, brand: { "@type": "Brand", name: p.brand }, image: p.image, sku: p.sku || p.id, url: `${SITE}/p/${p.slug}`, description: p.shortDescription },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: u.products, item: SITE },
        ...(category ? [{ "@type": "ListItem", position: 2, name: category.name, item: `${SITE}/${category.slug}` }] : []),
        { "@type": "ListItem", position: category ? 3 : 2, name: T.title, item: url },
      ],
    },
  ];
  const winner = page.winner ? getProductById(page.winner) : undefined;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <CatalogNav />
      <div className="c-page py-10">
        <p className="text-sm text-[var(--c-muted)]">
          <Link href={L("/")} className="hover:text-[var(--c-brand)]">{u.products}</Link> / <Link href="/best" className="hover:text-[var(--c-brand)]">{u.guides}</Link>
          {category ? <> / <Link href={`/${category.slug}`} className="hover:text-[var(--c-brand)]">{category.name}</Link></> : null}
        </p>
        <h1 className="mt-2 text-3xl font-bold">{T.title}</h1>
        <p className="mt-2 text-xs text-[var(--c-muted)]">
          {u.updated} {new Date(page.updatedAt).toLocaleDateString(ov ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })} · {u.compareNote}{ov ? ` ${u.tamilNote}` : ""}
        </p>
        <p className="mt-6 max-w-3xl leading-relaxed">{T.summary}</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {pair.map((p) => {
            const offer = getBestOffer(p.id);
            const tx = pt(p);
            return (
              <section key={p.id} className="rounded-xl border border-[var(--c-line,#e5e7eb)] bg-white p-4 sm:p-5">
                <Link href={L(`/p/${p.slug}`)} className="mx-auto block w-32"><ProductVisual product={p} /></Link>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[var(--c-muted)]">{p.brand}{bandLabel(p.budgetBand) ? ` · ${bandLabel(p.budgetBand)}` : ""}</p>
                <h2 className="mt-1 text-lg font-bold"><Link href={L(`/p/${p.slug}`)} className="hover:text-[var(--c-brand)]">{p.name}</Link></h2>
                <p className="mt-2 text-base font-semibold">{typeof offer?.price === "number" ? formatINR(offer.price) : bandLabel(p.budgetBand) || u.checkPrice} <span className="text-sm font-normal text-[var(--c-muted)]">on Amazon.in</span></p>
                
                <div className="mt-3 grid gap-3 text-sm">
                  <div><p className="font-semibold text-emerald-700">{u.pros}</p><ul className="mt-1 list-disc space-y-0.5 pl-5">{tx.pros.slice(0, 4).map((x) => <li key={x}>{x}</li>)}</ul></div>
                  <div><p className="font-semibold text-amber-700">{u.cons}</p><ul className="mt-1 list-disc space-y-0.5 pl-5">{tx.cons.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {offer ? <BuyButton offerId={offer.id} label={u.buy} /> : null}
                  <Link href={L(`/p/${p.slug}`)} className="text-sm font-semibold text-[var(--c-brand-dk,#0f766e)]">{u.details}</Link>
                </div>
              </section>
            );
          })}
        </div>

        <h2 className="mt-10 text-2xl font-bold">{u.specs}</h2>
        {/* Stacked on mobile (one card per spec), table from sm: up — no sideways scroll. */}
        <dl className="mt-3 divide-y rounded-xl border border-[var(--c-line,#e5e7eb)] bg-white text-sm sm:hidden">
          {keys.map((k) => (
            <div key={k} className="px-4 py-3">
              <dt className="font-medium text-[var(--c-muted)]">{LBL[k]}</dt>
              <dd className="mt-1 grid grid-cols-2 gap-3">
                <span><span className="block text-[11px] text-[var(--c-muted)]">{a.brand} {a.model || ""}</span>{fmt(k, (a.specs as Record<string, unknown>)?.[k])}</span>
                <span><span className="block text-[11px] text-[var(--c-muted)]">{b.brand} {b.model || ""}</span>{fmt(k, (b.specs as Record<string, unknown>)?.[k])}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 hidden sm:block">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead><tr className="border-b text-left"><th className="w-1/4 py-2 pr-3">{u.spec}</th><th className="py-2 pr-3">{a.name}</th><th className="py-2">{b.name}</th></tr></thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k} className="border-b align-top">
                  <th className="py-2 pr-3 font-medium text-[var(--c-muted)]">{LBL[k]}</th>
                  <td className="break-words py-2 pr-3">{fmt(k, (a.specs as Record<string, unknown>)?.[k])}</td>
                  <td className="break-words py-2">{fmt(k, (b.specs as Record<string, unknown>)?.[k])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 max-w-3xl space-y-4 leading-relaxed">
          <p><strong>{u.reality}</strong> {T.realityCheck}</p>
          <p><strong>{u.who}</strong> {T.whoA} {T.whoB}</p>
          <div className="rounded-xl border border-[var(--c-line,#e5e7eb)] p-5">
            <h2 className="text-lg font-semibold">{u.verdict}</h2>
            <p className="mt-2">{T.verdict}</p>
            {winner && getBestOffer(winner.id) ? (
              <div className="mt-4"><BuyButton offerId={getBestOffer(winner.id)!.id} label={ov ? `${winner.brand} — ${u.checkPrice}` : `Check ${winner.brand} price on Amazon`} /></div>
            ) : null}
          </div>
        </div>
        <p className="mt-4 text-xs text-[var(--c-muted)]">{u.compareDisc}</p>

        <h2 className="mt-12 text-xl font-semibold">{u.related}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {best ? <li><Link className="inline-block rounded-full border px-3 py-1 text-sm hover:text-[var(--c-brand)]" href={ov && bestTa(best, locale) ? L(`/best/${best.slug}`) : `/best/${best.slug}`}>{(ov ? bestTa(best, locale)?.title : null) ?? best.title}</Link></li> : null}
          {category ? <li><Link className="inline-block rounded-full border px-3 py-1 text-sm hover:text-[var(--c-brand)]" href={L(`/${category.slug}`)}>{category.name}</Link></li> : null}
          {others.map((o) => <li key={o.slug}><Link className="inline-block rounded-full border px-3 py-1 text-sm hover:text-[var(--c-brand)]" href={ov && compareTa(o, locale) ? L(`/compare/${o.slug}`) : `/compare/${o.slug}`}>{(ov ? compareTa(o, locale)?.short : null) ?? o.title.split(":")[0]}</Link></li>)}
        </ul>
      </div>
      {pair.some((x) => getBestOffer(x.id)) ? (
        <>
          <div className="h-24 lg:hidden" aria-hidden="true" />
          <div className="pd-sticky" role="region" aria-label="Check prices">
            <div className="pd-sticky-two">
              {pair.map((x) => {
                const o = getBestOffer(x.id);
                return o ? <BuyButton key={x.id} offerId={o.id} size="sm" label={`${x.brand} ${u.priceShort}`} /> : <span key={x.id} />;
              })}
            </div>
            <p className="pd-sticky-disc">{u.stickyDisc}</p>
          </div>
        </>
      ) : null}
    </>
  );
}
