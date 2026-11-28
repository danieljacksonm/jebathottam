import Link from "next/link";
import { PACKAGES, type Package } from "@/lib/services-pro";
import { SITE_WHATSAPP_URL } from "@/lib/site-contact";
import { CurrencyScope, CurrencyToggle, Price } from "@/components/studio-services/Currency";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { localizePackages } from "@/lib/i18n/studio-packages";

type PackagesCopy = {
  kicker: string;
  title: string;
  intro: string;
  startingFrom: string;
  getQuote: string;
  whatsapp: string;
  note: string;
  viewAll: string;
};

const DEFAULT_COPY: PackagesCopy = {
  kicker: "Packages",
  title: "Starts around",
  intro:
    "About $100 a month, or the same in your currency. Pay what feels fair for the results. Talk to us and we will make it work.",
  startingFrom: "Starts around",
  getQuote: "Talk to us",
  whatsapp: "WhatsApp",
  note: "About $100 a month, or the same in your currency. Pay what feels fair for the results. Talk to us and we will make it work.",
  viewAll: "All packages & pricing",
};

export default function Packages({
  copy = DEFAULT_COPY,
  currency = "INR",
  autoCurrency = true,
  packages: packagesProp,
}: {
  copy?: PackagesCopy;
  currency?: "INR" | "USD";
  autoCurrency?: boolean;
  packages?: Package[];
}) {
  const locale = resolveRequestLocale();
  const { popular, learnMore, packages: localized } = localizePackages(packagesProp || PACKAGES, locale);
  const packages = packagesProp || localized;
  return (
    <section id="packages" className="relative overflow-hidden px-4 py-24 sm:px-8 lg:px-10" data-cur-root={currency} lang={locale}>
      <CurrencyScope initial={currency} auto={autoCurrency} />
      <div className="mx-auto max-w-7xl">
        <p className="studio-kicker">{copy.kicker}</p>
        <h2 className="studio-display mt-4 max-w-3xl text-5xl sm:text-7xl">{copy.title}</h2>
        <p className="mt-6 max-w-2xl text-[var(--st-muted)]">{copy.intro}</p>
        <div className="mt-8">
          <CurrencyToggle />
        </div>

        <ul className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((p) => {
            const wa = `${SITE_WHATSAPP_URL}?text=${encodeURIComponent(
              `Hi Ebenezer Digital, I'd like a quote for ${p.quoteService}.`
            )}`;
            return (
              <li
                key={p.name}
                className={`relative flex flex-col border p-6 sm:p-8 ${
                  p.featured ? "border-emerald-400/50 bg-emerald-400/[0.04]" : "border-[var(--st-line)]"
                }`}
              >
                {p.featured ? (
                  <span className="absolute -top-3 left-6 rounded-full bg-emerald-400 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-black">
                    {popular}
                  </span>
                ) : null}
                <h3 className="text-xl text-white sm:text-2xl">{p.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--st-muted)]">{p.for}</p>
                <p className="mt-6 text-[10px] uppercase tracking-[0.2em] text-white/45">{copy.startingFrom}</p>
                <p className="mt-1 text-3xl text-white sm:text-4xl">
                  <Price inr={p.from.inr} usd={p.from.usd} />
                  {p.priceSuffix ? <span className="text-base text-white/55">{p.priceSuffix}</span> : null}
                </p>
                <ul className="mt-6 space-y-3 border-t border-[var(--st-line)] pt-6 text-sm text-white/80">
                  {p.includes.map((x) => (
                    <li key={x} className="flex gap-3">
                      <span aria-hidden className="text-emerald-400">✓</span>
                      <span>{x}</span>
                    </li>
                  ))}
                </ul>
                {p.detailHref ? (
                  <Link
                    href={p.detailHref}
                    className="mt-4 text-sm text-emerald-400 hover:underline"
                    {...(p.detailHref.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}
                  >
                    {p.detailLabel || learnMore} →
                  </Link>
                ) : null}
                <div className="mt-auto flex flex-wrap gap-3 pt-8">
                  <Link href={`/quote?service=${encodeURIComponent(p.quoteService)}`} className="studio-btn" data-cursor="START">
                    {copy.getQuote} →
                  </Link>
                  <a href={wa} target="_blank" rel="noopener" className="studio-btn studio-btn-ghost">
                    {copy.whatsapp}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="mt-10 max-w-3xl text-sm text-white/45">{copy.note}</p>
        <Link href="/pricing" className="mt-6 inline-block text-sm uppercase tracking-[0.16em] text-emerald-400">
          {copy.viewAll} →
        </Link>
      </div>
    </section>
  );
}
