"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { StoreNav } from "../components/StoreNav";
import { StoreCart } from "../components/StoreCart";
import { ProductCover } from "../components/ProductCover";
import { ProductCard } from "../components/ProductCard";
import { StoreFooter } from "../components/StoreFooter";
import { useStore } from "../components/StoreProvider";
import { useStoreI18n } from "../i18n";
import { localizeProduct } from "../product-i18n";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { STORE_PRODUCTS, formatINR, type StoreProduct, productTypeLabel } from "../data";
import { productShots, productPageCount, type PreviewShot } from "../previews";
import { getRelatedProducts } from "../related";
import { AskAiPanel } from "@/components/AskAiPanel";
import { formatProductsForAi } from "@/lib/ai";
import { CROSS_SITE_BLOGS } from "@/lib/cross-site-blogs";
import { SITE_NAV } from "@/lib/site-nav";

export function ProductView({ product: raw }: { product: StoreProduct }) {
  const { addToCart } = useStore();
  const { t, rtl, locale, lp } = useStoreI18n();
  const product = localizeProduct(raw, locale);
  const [license, setLicense] = useState(product.license[0] || "Personal");
  const related = getRelatedProducts(raw, 3);
  const shots = productShots(raw);
  const pages = productPageCount(raw);
  const published = STORE_PRODUCTS.filter((p) => p.status === "published");

  const isInternalApp = Boolean(product.isSoftware && product.externalUrl?.startsWith("/"));
  const buyHref = product.isSoftware && product.externalUrl
    ? product.externalUrl
    : product.isFree || product.price === 0
    ? lp(`/products/success?product=${product.slug}&license=${encodeURIComponent(license)}`)
    : lp(`/products/checkout?product=${product.slug}&license=${encodeURIComponent(license)}`);
  const buyLabel = product.isSoftware
    ? (product.externalCta || t("getStartedFree"))
    : product.isFree || product.price === 0
    ? t("getFree")
    : t("buyNow");
  const buyTarget =
    product.isSoftware && product.externalUrl && !isInternalApp ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const previewHref = product.previewUrl || product.demoUrl;

  const specs: [string, string][] = [
    ["Type", productTypeLabel(product.productType)],
    ...(pages ? [["Pages", String(pages)] as [string, string]] : []),
    ...(product.fileFormats?.length ? [["Format", product.fileFormats.join(", ")] as [string, string]] : []),
    ...(product.fileName ? [["Download", `${product.fileName}${product.fileSize ? ` (${product.fileSize.replace(/ ZIP$/, "")})` : ""}`] as [string, string]] : []),
    ...(product.version ? [["Version", product.version] as [string, string]] : []),
    ...(product.license.length === 1 ? [["Licence", product.license[0]] as [string, string]] : []),
    ...(product.compatibility?.length ? [["Works with", product.compatibility.join(", ")] as [string, string]] : []),
  ];

  const bundleItems = (product.bundleItems || [])
    .map((key) => published.find((p) => p.slug === key || p.id === key))
    .filter(Boolean) as StoreProduct[];

  const guides = CROSS_SITE_BLOGS.filter((b) => b.tags.includes("store") || b.tags.includes("saas")).slice(0, 4);

  return (
    <div className="store-root min-h-screen pb-20 md:pb-0" dir={rtl ? "rtl" : "ltr"}>
      <StoreNav />
      <StoreCart />

      <main>
        <div className="s-page pt-8">
          <nav aria-label="Breadcrumb" className="text-sm text-[var(--s-muted)]">
            <Link href={lp("/products")} className="hover:text-[var(--s-ink)]">Store</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span className="text-[var(--s-ink)]">{product.name}</span>
          </nav>
        </div>

        {/* Gallery + purchase panel */}
        <section className="s-page pb-16 pt-6 lg:pb-24">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.75fr)] lg:gap-14">
            <div className="min-w-0">
              {shots.length > 0 ? (
                <Gallery shots={shots} />
              ) : (
                <div className="s-frame">
                  <ProductCover product={product} className="min-h-[18rem]" />
                </div>
              )}
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <p className="text-sm text-[var(--s-muted)]">
                {productTypeLabel(product.productType)}
                {product.version ? ` · Version ${product.version}` : ""}
              </p>
              <h1 className="font-display mt-2 text-[2rem] leading-tight text-[var(--s-ink)] sm:text-[2.4rem]">{product.name}</h1>
              <p className="mt-4 text-[var(--s-ink-2)]">{product.tagline}</p>

              <div className="mt-6 flex items-baseline gap-3 border-t border-[var(--s-line)] pt-6">
                <span className="font-display text-3xl text-[var(--s-ink)]">{formatINR(product.price)}</span>
                {product.compareAt ? (
                  <span className="text-[var(--s-muted)] line-through">{formatINR(product.compareAt)}</span>
                ) : null}
              </div>

              {product.license.length > 1 && (
                <fieldset className="mt-5">
                  <legend className="mb-2 text-sm text-[var(--s-muted)]">Licence</legend>
                  <div className="flex flex-wrap gap-2">
                    {product.license.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={license === opt}
                        onClick={() => setLicense(opt)}
                        className="s-chip"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="mt-6 hidden gap-3 md:grid">
                <Link href={buyHref} className="s-btn-primary w-full" {...buyTarget}>
                  {buyLabel}
                </Link>
                {previewHref && (
                  <a href={previewHref} target="_blank" rel="noopener noreferrer" className="s-btn-outline w-full">
                    Open live preview <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
                {!product.isSoftware && (
                  <button
                    type="button"
                    onClick={() => addToCart(product.id)}
                    className="justify-self-center text-sm font-medium text-[var(--s-muted)] underline underline-offset-4 hover:text-[var(--s-ink)]"
                  >
                    {t("addToCart")}
                  </button>
                )}
              </div>
              {previewHref && (
                <a href={previewHref} target="_blank" rel="noopener noreferrer" className="s-btn-outline mt-6 w-full md:hidden">
                  Open live preview <ArrowUpRight className="h-4 w-4" />
                </a>
              )}

              <dl className="s-specs mt-8 border-t border-[var(--s-line)] pt-6">
                {specs.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Overview */}
        <section className="s-rule bg-[var(--s-surface)]">
          <div className="s-page s-sec grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="s-section-label">Overview</p>
              <h2 className="font-display s-h2 text-[var(--s-ink)]">About this product</h2>
              <p className="mt-5 leading-relaxed text-[var(--s-ink-2)]">{product.description}</p>
              {product.story && <p className="mt-4 text-sm leading-relaxed text-[var(--s-muted)]">{product.story}</p>}
              {product.whoItIsFor && (
                <p className="mt-6 text-sm text-[var(--s-ink-2)]">
                  <span className="font-semibold text-[var(--s-ink)]">Made for: </span>
                  {product.whoItIsFor}
                </p>
              )}
            </div>
            {product.features.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[var(--s-ink)]">Features</h3>
                <ul className="mt-4 divide-y divide-[var(--s-line)] border-y border-[var(--s-line)]">
                  {product.features.map((f) => (
                    <li key={f} className="flex gap-3 py-3 text-sm text-[var(--s-ink-2)]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--s-brand)]" strokeWidth={2} aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* What's included */}
        <section id="kit" className="s-rule">
          <div className="s-page s-sec">
            <p className="s-section-label">What&apos;s included</p>
            <h2 className="font-display s-h2 text-[var(--s-ink)]">Exactly what you get</h2>
            <div className="mt-10 grid gap-10 lg:grid-cols-2">
              <ul className="space-y-3">
                {product.includes.map((item) => (
                  <li key={item} className="flex gap-3 text-[var(--s-ink-2)]">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--s-ink)]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              {product.downloadContentsPlan && product.downloadContentsPlan.length > 0 && (
                <div className="rounded-[var(--s-radius)] border border-[var(--s-line)] bg-[var(--s-surface)]">
                  <p className="border-b border-[var(--s-line)] px-5 py-3 text-sm font-medium text-[var(--s-ink)]">
                    {product.fileName || "Files in the download"}
                    {product.fileSize ? <span className="text-[var(--s-muted)]"> · {product.fileSize}</span> : null}
                  </p>
                  <ul className="space-y-1.5 px-5 py-4 font-mono text-[13px] leading-relaxed text-[var(--s-ink-2)]">
                    {product.downloadContentsPlan.map((file) => (
                      <li key={file} className="break-words">{file}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {product.pdfs && product.pdfs.length > 0 && (
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {product.pdfs.map((pdf) => (
                  <li key={pdf.file}>
                    <a href={pdf.file} target="_blank" rel="noopener noreferrer" className="s-link text-sm">{pdf.label} (PDF)</a>
                  </li>
                ))}
              </ul>
            )}
            {(product.setupRequirements || product.updatePolicy || product.supportInfo) && (
              <dl className="mt-12 grid gap-8 border-t border-[var(--s-line)] pt-8 text-sm md:grid-cols-3">
                {product.setupRequirements && (
                  <div><dt className="font-semibold text-[var(--s-ink)]">Setup</dt><dd className="mt-2 leading-relaxed text-[var(--s-muted)]">{product.setupRequirements}</dd></div>
                )}
                {product.updatePolicy && (
                  <div><dt className="font-semibold text-[var(--s-ink)]">Updates</dt><dd className="mt-2 leading-relaxed text-[var(--s-muted)]">{product.updatePolicy}</dd></div>
                )}
                {product.supportInfo && (
                  <div><dt className="font-semibold text-[var(--s-ink)]">Support</dt><dd className="mt-2 leading-relaxed text-[var(--s-muted)]">{product.supportInfo}</dd></div>
                )}
              </dl>
            )}
          </div>
        </section>

        {bundleItems.length > 0 && (
          <section className="s-rule bg-[var(--s-surface)]">
            <div className="s-page s-sec">
              <p className="s-section-label">In this bundle</p>
              <h2 className="font-display s-h2 text-[var(--s-ink)]">Open each product</h2>
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {bundleItems.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </div>
          </section>
        )}

        {product.faq && product.faq.length > 0 && (
          <section className="s-rule">
            <div className="s-page s-sec grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="s-section-label">FAQ</p>
                <h2 className="font-display s-h2 text-[var(--s-ink)]">Common questions</h2>
              </div>
              <div className="s-faq border-t border-[var(--s-line)]">
                {product.faq.map((item) => (
                  <details key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="s-rule s-ask">
          <div className="s-page py-12">
            <div className="mb-5 max-w-xl">
              <h2 className="font-display s-h3 text-[var(--s-ink)]">Not sure it fits?</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--s-muted)]">
                Ask about {product.name} and get a straight answer before you download.
              </p>
            </div>
            <AskAiPanel
              mode="product"
              tone="store"
              title="Have a question about this product?"
              placeholder="For example: can I use this for my church or shop?"
              context={`Current product:\nName: ${product.name}\nSlug: ${product.slug}\nPrice: ${product.isFree ? "FREE" : formatINR(product.price)}\nCategory: ${product.category}\nTagline: ${product.tagline}\nDescription: ${product.description}\nFeatures: ${product.features.join("; ")}\nIncludes: ${product.includes.join("; ")}\nWho: ${product.whoItIsFor || "worldwide"}\n\nCatalog:\n${formatProductsForAi(published)}`}
              starters={["Is this right for me?", "What do I get after download?", "How do I edit it?"]}
            />
          </div>
        </section>

        {related.length > 0 && (
          <section className="s-rule bg-[var(--s-surface)]">
            <div className="s-page s-sec">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                <h2 className="font-display s-h2 text-[var(--s-ink)]">Related products</h2>
                <Link href={lp("/products#all-products")} className="s-link text-sm">All products</Link>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {guides.length > 0 && (
          <section className="s-rule">
            <div className="s-page py-12">
              <h2 className="text-sm font-semibold text-[var(--s-ink)]">Further reading on Ebenezer Journal</h2>
              <ul className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                {guides.map((b) => (
                  <li key={b.slug}>
                    <a
                      href={`${SITE_NAV.journal}/${b.slug}`}
                      className="text-sm text-[var(--s-ink-2)] underline decoration-[var(--s-line)] underline-offset-4 hover:decoration-[var(--s-ink)]"
                      {...outboundAnchorProps(`${SITE_NAV.journal}/${b.slug}`, "store")}
                    >
                      {b.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>

      <StoreFooter />

      {/* Mobile buy bar */}
      <div className="store-buy-bar">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--s-ink)]">{product.name}</p>
          <p className="s-price text-sm">{formatINR(product.price)}</p>
        </div>
        <Link href={buyHref} className="s-btn-primary shrink-0 px-5" {...buyTarget}>
          {buyLabel}
        </Link>
      </div>
    </div>
  );
}

/** Real screenshots of the product itself, in a browser frame, with thumbnails. */
function Gallery({ shots }: { shots: PreviewShot[] }) {
  const [active, setActive] = useState(0);
  const current = shots[Math.min(active, shots.length - 1)];
  return (
    <div>
      <figure className="s-frame">
        <div className="s-frame-bar" aria-hidden="true"><i /><i /><i /></div>
        <img src={current.src} alt={current.alt} width={1600} height={1000} className="block aspect-[16/10] w-full object-cover object-top" />
      </figure>
      {shots.length > 1 && (
        <div className="mt-4 grid grid-cols-5 gap-3" role="group" aria-label="Screenshots">
          {shots.map((shot, i) => (
            <button
              key={shot.src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show screenshot: ${shot.alt}`}
              aria-pressed={i === active}
              className={`overflow-hidden rounded-md border transition ${
                i === active ? "border-[var(--s-ink)] ring-1 ring-[var(--s-ink)]" : "border-[var(--s-line)] opacity-80 hover:opacity-100"
              }`}
            >
              <img src={shot.src} alt="" width={160} height={100} loading="lazy" className="block aspect-[16/10] w-full object-cover object-top" />
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-sm text-[var(--s-muted)]">{current.alt}. Screenshots are of the actual product.</p>
    </div>
  );
}
