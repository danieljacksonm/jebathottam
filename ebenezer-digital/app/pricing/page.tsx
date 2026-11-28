import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/site-url";
import { PACKAGES, packageOffers } from "@/lib/services-pro";
import { SITE_NAV } from "@/lib/site-nav";
import { SITE_WHATSAPP_URL } from "@/lib/site-contact";
import { CurrencyScope, CurrencyToggle, Price } from "@/components/studio-services/Currency";
import { detectCurrency } from "@/components/studio-services/currency-server";
import { CtaBand } from "@/components/studio-services/CtaBand";

export const metadata: Metadata = pageMetadata({
  title: "Pricing & Packages | Ebenezer Digital",
  description:
    "Starting prices for business websites (from ₹9,999), online stores, Ebenezer billing software, Facebook & Instagram ads management and website maintenance from Ebenezer Digital Services.",
  path: "/pricing",
});

export default function PricingPage() {
  const { cur, auto } = detectCurrency();
  const home = SITE_NAV.home.replace(/\/$/, "");
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${home}/#localbusiness`,
    name: "Ebenezer Digital Services",
    url: `${home}/pricing`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Madurai",
      addressRegion: "Tamil Nadu",
      addressCountry: "IN",
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Packages & starting prices",
      itemListElement: packageOffers(PACKAGES, `${home}/pricing`),
    },
  };

  return (
    <main className="bg-[#070708] px-4 pb-24 pt-28 sm:px-8 lg:px-10" data-cur-root={cur}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <CurrencyScope initial={cur} auto={auto} />
      <p className="studio-kicker">Pricing</p>
      <h1 className="studio-display mt-4 max-w-4xl text-5xl sm:text-7xl">PACKAGES &amp; STARTING PRICES.</h1>
      <p className="mt-6 max-w-2xl text-lg text-[var(--st-muted)]">
        Clear starting prices for websites, online stores, billing software, Facebook &amp; Instagram ads and maintenance.
        Final price depends on your requirements. Message us for a free quote. Prices are in INR; international clients get
        a quote in their currency.
      </p>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <CurrencyToggle />
        <span className="text-xs text-white/40">Toggle INR / USD display. Final quote can be in your currency.</span>
      </div>

      <ul className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {PACKAGES.map((p) => {
          const wa = `${SITE_WHATSAPP_URL}?text=${encodeURIComponent(
            `Hi Ebenezer Digital, I'd like a quote for ${p.quoteService}.`
          )}`;
          return (
            <li
              key={p.name}
              className={`relative flex flex-col rounded-2xl border p-8 ${
                p.featured ? "border-emerald-400/50 bg-emerald-400/[0.04]" : "border-[var(--st-line)]"
              }`}
            >
              {p.featured ? (
                <span className="absolute -top-3 left-8 rounded-full bg-emerald-400 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-black">
                  Popular
                </span>
              ) : null}
              <h2 className="studio-display text-3xl">{p.name}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--st-muted)]">{p.for}</p>
              <p className="mt-6 text-[10px] uppercase tracking-[0.2em] text-white/45">Starting from</p>
              <p className="mt-1 text-4xl text-white">
                <Price inr={p.from.inr} usd={p.from.usd} />
                {p.priceSuffix ? <span className="text-base text-white/55">{p.priceSuffix}</span> : null}
              </p>
              <ul className="mt-6 space-y-3 border-t border-[var(--st-line)] pt-6 text-sm text-white/80">
                {p.includes.map((x) => (
                  <li key={x} className="flex gap-3">
                    <span aria-hidden className="text-emerald-400">
                      ✓
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
              {p.detailHref ? (
                <Link
                  href={p.detailHref}
                  className="mt-4 text-sm text-emerald-400 hover:underline"
                  {...(p.detailHref.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
                >
                  {p.detailLabel || "Learn more"} →
                </Link>
              ) : null}
              <div className="mt-auto flex flex-wrap gap-3 pt-8">
                <Link
                  href={`/quote?service=${encodeURIComponent(p.quoteService)}`}
                  className="studio-btn"
                  data-cursor="START"
                >
                  Get a quote →
                </Link>
                <a href={wa} target="_blank" rel="noopener" className="studio-btn studio-btn-ghost">
                  WhatsApp
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-10 max-w-3xl text-sm text-white/45">
        Final price depends on your requirements. Message us for a free quote. Prices are in INR; international clients get a
        quote in their currency.
      </p>

      <section className="mt-24 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">What sets the price</h2>
        <ul className="grid gap-px overflow-hidden rounded-xl border border-[var(--st-line)] bg-[var(--st-line)] sm:grid-cols-2">
          {[
            ["Pages and features", "A five-page site costs less than one with booking, payments or a customer login."],
            ["Content", "Whether you have photos and text ready, or need us to write and translate them."],
            ["Integrations", "Payments, GST billing, WhatsApp, SMS, Google Maps, existing software."],
            ["Support after launch", "Hosting, backups, updates and changes can be included or kept separate."],
          ].map(([t, b]) => (
            <li key={t} className="bg-[#070708] p-6">
              <h3 className="text-white">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{b}</p>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand
        title="Get a written quote."
        body="Tell us about the project. You'll get scope, timeline and price in writing — free, with no obligation."
      />
    </main>
  );
}
