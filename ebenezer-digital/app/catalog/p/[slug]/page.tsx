import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CatalogNav } from "../../components/CatalogNav";
import { TrackView } from "../../components/TrackView";
import { ProductCard } from "../../components/ProductCard";
import { ProductVisual, keySpecChips, hasAmazonImage } from "../../components/ProductVisual";
import { buildAffiliateRedirectPath } from "@/lib/catalog/affiliate";
import { listActiveProducts } from "@/lib/catalog/query";
import { BuyButton } from "../../components/BuyButton";
import { ProductGuideLinks } from "../../components/ProductGuideLinks";
import {
  formatINR,
  getBestOffer,
  getCategory,
  getMerchant,
  getProductBySlug,
  getProductsByCategory,
} from "@/lib/catalog/query";
import { bandLabel, bandMax } from "@/lib/catalog/bands";
import { canonicalFor, pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { buyerUi, productTa, specLabelLocalized } from "@/lib/catalog/buyer-i18n";
import { plainSummary, productIsEmpty, productSeoDescription, productSeoTitle, specRows } from "@/lib/catalog/product-copy";
type Props = { params: { slug: string } };

export const revalidate = 3600;
export const dynamicParams = true;
export function generateStaticParams() {
  return listActiveProducts().map((p) => ({ slug: p.slug }));
}

const SITE = "https://products.ebenezerdigital.com";

function buildFaq(
  p: NonNullable<ReturnType<typeof getProductBySlug>>,
  band: string | null,
  loc: string,
  short: string,
  verdict: string | undefined,
  bestFor: string[],
  notIdealFor: string[]
) {
  const s = p.specs;
  if (loc === "ta") {
    const faq: { q: string; a: string }[] = [
      {
        q: `${p.name} Amazon.in-ல் எவ்வளவு விலை?`,
        a: `Amazon விலையும் வங்கி சலுகைகளும் தினம் மாறும், எனவே இங்கே நிலையான விலை காட்டவில்லை.${band ? ` பொதுவாக ${band} வரம்பில் வரும்.` : ""} “Amazon-ல் விலையைப் பாருங்கள்” என்பதைத் தட்டி இன்றைய விலை, சலுகை, உங்கள் பின்கோடுக்கு டெலிவரி தேதியைப் பாருங்கள்.`,
      },
    ];
    if (s.network)
      faq.push({
        q: `${p.name}-ல் 5G இருக்கா?`,
        a: s.network === "5G" ? `ஆம். இந்தியாவில் 5G நெட்வொர்க்குகளை ஆதரிக்கும் (Jio, Airtel 5G).` : `இல்லை, இது ${s.network} சாதனம்.`,
      });
    if (s.battery_mah)
      faq.push({
        q: `பேட்டரி எப்படி இருக்கும்?`,
        a: `${s.battery_mah} mAh பேட்டரி${s.charging_w ? `, ${s.charging_w}W வயர் சார்ஜிங்` : ""} உள்ளது. ${Number(s.battery_mah) >= 6000 ? "இது சராசரியை விட அதிகம் — பெரும்பாலோருக்கு ஒரு நாளுக்கு மேல் போதும்." : "பெரும்பாலோருக்கு ஒரு நாளுக்கு போதும்."}`,
      });
    faq.push({
      q: `${p.name} யாருக்கு ஏற்றது?`,
      a: `${bestFor.length ? `நல்லது: ${bestFor.join(", ")}.` : ""} ${notIdealFor.length ? `தேவைப்பட்டால் தவிர்க்கவும்: ${notIdealFor.join(", ")}.` : ""}`.trim(),
    });
    if (verdict) faq.push({ q: `${p.name} வாங்கலாமா?`, a: verdict });
    return faq;
  }
  const faq: { q: string; a: string }[] = [
    {
      q: `What is the price of the ${p.name} on Amazon.in?`,
      a: `Amazon prices and bank offers change daily, so we don't show a fixed price.${band ? ` It usually sits in the ${band.toLowerCase()} budget band.` : ""} Tap “Buy on Amazon” to see today's price, offers and delivery date for your pincode.`,
    },
  ];
  if (s.network) faq.push({ q: `Does the ${p.name} support 5G?`, a: s.network === "5G" ? `Yes. It supports 5G networks in India (Jio and Airtel 5G).` : `No, it is a ${s.network} device.` });
  if (s.battery_mah) faq.push({ q: `How good is the battery?`, a: `It has a ${s.battery_mah} mAh battery${s.charging_w ? ` with ${s.charging_w}W wired charging` : ""}. ${Number(s.battery_mah) >= 6000 ? "That is above average — most users get well over a day." : "That is enough for a full day for most users."}` });
  faq.push({ q: `Who should buy the ${p.name}?`, a: `${bestFor.length ? `Best for: ${bestFor.join(", ")}.` : ""} ${notIdealFor.length ? `Skip it if you need: ${notIdealFor.join(", ").toLowerCase()}.` : ""}`.trim() });
  if (verdict) faq.push({ q: `Is the ${p.name} worth buying?`, a: verdict });
  return faq;
}

export function generateMetadata({ params }: Props): Metadata {
  const product = getProductBySlug(params.slug);
  if (!product) return { title: "Product | Ebenezer Products", robots: { index: false, follow: false } };
  const locale = resolveRequestLocale();
  const ov = locale === "en" ? null : productTa(product, locale);
  const empty = productIsEmpty(product);
  const band = bandLabel(product.budgetBand);
  const short = ov?.shortDescription || plainSummary(product);
  const title =
    ov && locale === "ta"
      ? `${product.name} — விவரங்கள், நன்மைகள், Amazon விலை`
      : ov && locale === "hi"
        ? `${product.name} — स्पेसिफिकेशन, फायदे और Amazon कीमत`
        : productSeoTitle(product);
  const description = ov
    ? `${short}${band ? ` ${band}.` : ""}`.slice(0, 300)
    : productSeoDescription(product);
  const ip = `/catalog/p/${params.slug}`;
  const en = canonicalFor(ip);
  const canonical = ov ? canonicalFor(ip, locale) : en;
  const languages: Record<string, string> = { en, "x-default": en };
  if (productTa(product, "ta")) languages.ta = canonicalFor(ip, "ta");
  if (productTa(product, "hi")) languages.hi = canonicalFor(ip, "hi");
  const base = pageMetadata({ title, description, path: ip, index: !empty, locale: ov ? locale : "en" });
  return {
    ...base,
    alternates: { canonical, languages },
    robots: empty ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      ...base.openGraph,
      title: product.name,
      description: short,
      url: canonical,
      locale: ov ? (locale === "hi" ? "hi_IN" : "ta_IN") : "en_IN",
    },
  };
}

export default function ProductDetailPage({ params }: Props) {
  const product = getProductBySlug(params.slug);
  if (!product) notFound();

  const locale = resolveRequestLocale();
  const ov = locale === "en" ? null : productTa(product, locale);
  const uiLocale = ov ? (locale === "hi" ? "hi" : "ta") : "en";
  const u = buyerUi(uiLocale);
  const L = (h: string) => (ov ? `/${locale}${h}` : h);
  const loc = uiLocale;

  const short = ov?.shortDescription || plainSummary(product);
  const verdict = ov?.verdict || product.verdict;
  const pros = ov?.pros?.length ? ov.pros : product.pros;
  const cons = ov?.cons?.length ? ov.cons : product.cons;
  const bestFor = ov?.bestFor?.length ? ov.bestFor : product.bestFor;
  const notIdealFor = ov?.notIdealFor?.length ? ov.notIdealFor : product.notIdealFor;

  const category = getCategory(product.categoryId);
  const best = getBestOffer(product.id);
  const merchantName = best ? getMerchant(best.merchantId)?.name ?? "Amazon.in" : null;
  const band = bandLabel(product.budgetBand);
  const chips = keySpecChips(product);
  const myMax = bandMax(product.budgetBand);
  const similar = getProductsByCategory(product.categoryId)
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Math.abs(bandMax(a.budgetBand) - myMax) - Math.abs(bandMax(b.budgetBand) - myMax))
    .slice(0, 8);
  const rows = specRows(product, (k) => specLabelLocalized(k, loc === "hi" ? "hi" : loc), u.pdYes, u.pdNo);
  const faq = buildFaq(product, band, loc === "ta" ? "ta" : "en", short, verdict, bestFor, notIdealFor);
  const priceText = best && typeof best.price === "number" ? formatINR(best.price) : band;
  const offerUrl = best ? best.affiliateUrl || best.url : undefined;
  const url = `${SITE}${ov ? `/${locale}` : ""}/p/${product.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    brand: { "@type": "Brand", name: product.brand },
    model: product.model,
    description: short,
    image: hasAmazonImage(product) ? product.image : undefined,
    sku: product.sku || product.id,
    mpn: product.mpn,
    gtin: product.gtin,
    url,
    inLanguage: loc === "ta" ? "ta" : loc === "hi" ? "hi" : "en",
    category: category?.name,
    additionalProperty: rows.slice(0, 12).map((row) => ({
      "@type": "PropertyValue",
      name: row.label,
      value: row.value,
    })),
    offers: best
      ? {
          "@type": "Offer",
          url: offerUrl,
          priceCurrency: best.currency || "INR",
          ...(typeof best.price === "number" ? { price: best.price } : {}),
          availability:
            best.availability === "in_stock"
              ? "https://schema.org/InStock"
              : best.availability === "limited"
                ? "https://schema.org/LimitedAvailability"
                : best.availability === "out_of_stock"
                  ? "https://schema.org/OutOfStock"
                  : "https://schema.org/OnlineOnly",
          seller: { "@type": "Organization", name: merchantName || "Amazon.in" },
        }
      : undefined,
    positiveNotes: pros.length
      ? { "@type": "ItemList", itemListElement: pros.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t })) }
      : undefined,
    negativeNotes: cons.length
      ? { "@type": "ItemList", itemListElement: cons.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t })) }
      : undefined,
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: u.products, item: ov ? `${SITE}/${locale}` : SITE },
      ...(category ? [{ "@type": "ListItem", position: 2, name: category.name, item: `${SITE}${ov ? `/${locale}` : ""}/${category.slug}` }] : []),
      { "@type": "ListItem", position: category ? 3 : 2, name: product.name, item: url },
    ],
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <TrackView productId={product.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <CatalogNav />
      <div className="c-page pd-page" lang={loc}>
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href={L("/")}>{u.products}</Link>
          {category ? (
            <>
              <span aria-hidden="true">›</span>
              <Link href={L(`/${category.slug}`)}>{category.name}</Link>
            </>
          ) : null}
          <span aria-hidden="true">›</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="pd-layout">
          <div className="pd-main">
            <header className="pd-hero">
              {best && hasAmazonImage(product) ? (
                <a href={buildAffiliateRedirectPath(best.id)} rel="sponsored nofollow noopener" target="_blank" className="pd-hero-img" aria-label={`${product.name} on Amazon`}>
                  <ProductVisual product={product} size="hero" priority />
                </a>
              ) : (
                <div className="pd-hero-img"><ProductVisual product={product} size="hero" priority /></div>
              )}
              <div className="pd-hero-text">
                <p className="pd-eyebrow">{product.brand}{category ? ` · ${category.name}` : ""}</p>
                <h1 className="pd-title">{product.name}</h1>
                <p className="pd-lede">{short}</p>
                {ov ? <p className="pd-fine">{u.tamilNote}</p> : null}
                <div className="pd-tags">
                  {band ? <span className="pd-badge pd-badge-band">{band}</span> : null}
                  {product.specs.network === "5G" ? <span className="pd-badge">5G</span> : null}
                  {best?.availability === "in_stock" ? <span className="pd-badge pd-badge-ok">{u.pdInStock}</span> : null}
                </div>
                {chips.length ? (
                  <ul className="pd-chips pd-chips-lg">
                    {chips.map((c) => (
                      <li key={c} className="pd-chip">{c}</li>
                    ))}
                  </ul>
                ) : null}
                {best ? (
                  <div className="pd-hero-cta">
                    <BuyButton offerId={best.id} size="lg" label={u.checkPrice} className="w-full justify-center" />
                    <p className="pd-fine mt-1">{u.pdAffiliateFine}</p>
                  </div>
                ) : null}
              </div>
            </header>

            {verdict ? (
              <section className="pd-verdict" aria-labelledby="verdict-h">
                <p id="verdict-h" className="pd-verdict-k">{u.pdVerdict}</p>
                <p className="pd-verdict-t">{verdict}</p>
              </section>
            ) : null}

            <section className="pd-section" aria-labelledby="pc-h">
              <h2 id="pc-h" className="pd-h2">{u.pdProsCons}</h2>
              <div className="pd-proscons">
                <div className="pd-pros">
                  <p className="pd-pc-k">{u.pdLike}</p>
                  <ul>{pros.map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
                <div className="pd-cons">
                  <p className="pd-pc-k">{u.pdWatch}</p>
                  <ul>{cons.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
              </div>
            </section>

            <section className="pd-section" aria-labelledby="who-h">
              <h2 id="who-h" className="pd-h2">{u.pdWho}</h2>
              <div className="pd-who">
                <div>
                  <p className="pd-pc-k">{u.pdGreat}</p>
                  <ul>{bestFor.map((t) => <li key={t}>✓ {t}</li>)}</ul>
                </div>
                <div>
                  <p className="pd-pc-k">{u.pdNotIdeal}</p>
                  <ul>{notIdealFor.map((t) => <li key={t}>✕ {t}</li>)}</ul>
                </div>
              </div>
            </section>

            <section className="pd-section" aria-labelledby="spec-h">
              <h2 id="spec-h" className="pd-h2">{u.pdSpecs}</h2>
              <div className="pd-spec">
                <table>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.key}>
                        <th scope="row">{row.label}</th>
                        <td>{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="pd-fine">{u.pdSpecsFine}</p>
            </section>

            <section className="pd-section" aria-labelledby="faq-h">
              <h2 id="faq-h" className="pd-h2">{u.pdFaq}</h2>
              <div className="pd-faq">
                {faq.map((f) => (
                  <details key={f.q}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>

          <aside className="pd-aside" aria-label={u.buy}>
            <div className="pd-buybox">
              <p className="pd-buybox-k">{u.pdPrice}</p>
              <p className="pd-buybox-price">{priceText || u.checkPrice}</p>
              <p className="pd-buybox-band">{u.pdSoldVia} {merchantName || "Amazon.in"}</p>
              {band && priceText !== band ? <p className="pd-buybox-band">{u.pdBand} {band}</p> : null}
              {best ? (
                <BuyButton offerId={best.id} size="lg" label={u.checkPrice} className="w-full justify-center" />
              ) : (
                <p className="pd-fine">{u.pdNoMerchant}</p>
              )}
              <ul className="pd-buybox-list">
                <li>{u.pdSoldVia} {merchantName || "Amazon.in"}</li>
                <li>{u.pdSeeOffers}</li>
                <li>{product.specs.os_updates ? String(product.specs.os_updates) : u.pdWarrantyFallback}</li>
              </ul>
              <p className="pd-disclosure">{u.pdDisc}</p>
            </div>
          </aside>
        </div>

        {similar.length ? (
          <section className="pd-section pd-similar" aria-labelledby="sim-h">
            <div className="pd-row-head">
              <h2 id="sim-h" className="pd-h2">{u.pdSimilar} {category?.name.toLowerCase() || (loc === "ta" ? "பொருட்கள்" : "products")}</h2>
              {category ? <Link href={L(`/${category.slug}`)} className="pd-link">{u.pdSeeAll}</Link> : null}
            </div>
            <div className="pd-carousel">
              {similar.map((p) => (
                <div key={p.id} className="pd-carousel-item">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        ) : null}
        <ProductGuideLinks product={product} />
        <p className="pd-fine pb-28 lg:pb-10">{u.pdLastReviewed} {new Date(product.updatedAt).toLocaleDateString(loc === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })}.</p>
      </div>

      {best ? (
        <div className="pd-sticky" role="region" aria-label={u.checkPrice}>
          <div className="pd-sticky-inner">
            <div className="pd-sticky-text">
              <p className="pd-sticky-name">{product.name}</p>
              <p className="pd-sticky-sub">{band ? `${band} · ` : ""}{u.pdStickySub}</p>
            </div>
            <BuyButton offerId={best.id} size="md" label={u.checkPrice} />
          </div>
          <p className="pd-sticky-disc">{u.pdStickyDisc}</p>
        </div>
      ) : null}
    </>
  );
}
