import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { pageMetadata } from "@/lib/site-url";
import { SERVICE_LANDINGS } from "@/lib/services-catalog";
import { getLocalizedService } from "@/lib/i18n/localize-service";
import { loadMessages } from "@/lib/i18n/load-messages";
import type { SeoLocale } from "@/lib/site-url";
import { SITE_NAV } from "@/lib/site-nav";
import { ecosystemLinksForTopic } from "@/lib/internal-links";
import { loadArticles } from "@/lib/content-engine";
import { SERVICE_SHORT, workForService, packagesForService, packageOffers } from "@/lib/services-pro";
import { friendCopy, friendPackages } from "@/lib/i18n/friend-plan";
import { CurrencyScope, CurrencyToggle, Price } from "@/components/studio-services/Currency";
import { detectCurrency } from "@/components/studio-services/currency-server";
import { SITE_WHATSAPP_URL } from "@/lib/site-contact";
import { WorkGrid } from "@/components/studio-services/WorkGrid";
import { CtaBand } from "@/components/studio-services/CtaBand";

function publishedInsight(slug: string) {
  return loadArticles("studio-insights").find(
    (p) => p.slug === slug && p.status === "published" && p.indexable !== false
  );
}

function requestLocale(): SeoLocale {
  return (headers().get("x-eben-locale") || "en").toLowerCase() as SeoLocale;
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const locale = requestLocale();
  const service = getLocalizedService(params.slug, locale);
  if (!service) {
    return {
      title: "Service | Ebenezer Digital",
      robots: { index: false, follow: false },
    };
  }
  return pageMetadata({
    title: `${service.title} | Ebenezer Digital`,
    description: service.value,
    path: `/services/${service.slug}`,
    locale,
    index: locale === "en" || !!service,
  });
}

export function generateStaticParams() {
  return SERVICE_LANDINGS.map((s) => ({ slug: s.slug }));
}

export default function ServiceLandingPage({ params }: { params: { slug: string } }) {
  const locale = requestLocale();
  const labels = loadMessages(locale).sections;
  const service = getLocalizedService(params.slug, locale);

  if (!service) {
    return (
      <main className="bg-[#070708] px-4 py-28">
        <p className="text-[var(--st-muted)]">{labels.serviceNotFound}</p>
        <Link href="/services" className="mt-4 inline-block underline">
          {labels.allServices}
        </Link>
      </main>
    );
  }

  const work = workForService(service.slug, 3);
  const plan = friendCopy(locale);
  const ids = new Set(packagesForService(service.slug).map((p) => p.id));
  const pkgs = friendPackages(locale).filter((p) => ids.has(p.id));
  const { cur, auto } = detectCurrency();
  const short = SERVICE_SHORT[service.slug] || service.title;
  const others = SERVICE_LANDINGS.filter((s) => s.slug !== service.slug).slice(0, 12);

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: service.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    serviceType: short,
    description: service.value,
    provider: {
      "@type": "ProfessionalService",
      name: "Ebenezer Digital Services",
      url: SITE_NAV.home,
      address: { "@type": "PostalAddress", addressLocality: "Madurai", addressRegion: "Tamil Nadu", addressCountry: "IN" },
    },
    areaServed: [{ "@type": "City", name: "Madurai" }, { "@type": "State", name: "Tamil Nadu" }, { "@type": "Country", name: "India" }],
    inLanguage: locale,
    ...(pkgs.length ? { offers: packageOffers(pkgs, `${SITE_NAV.home.replace(/\/$/, "")}/pricing`) } : {}),
  };

  const crumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_NAV.home },
      { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_NAV.home.replace(/\/$/, "")}/services` },
      { "@type": "ListItem", position: 3, name: service.title },
    ],
  };

  const wa = `${SITE_WHATSAPP_URL}?text=${encodeURIComponent(`Hi Ebenezer Digital, I'd like to talk about ${service.title}.`)}`;

  return (
    <main className="bg-[#070708] px-4 pb-24 pt-28 sm:px-8 lg:px-10" data-cur-root={cur}>
      {pkgs.length > 0 && <CurrencyScope initial={cur} auto={auto} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />

      <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.18em] text-white/40">
        <Link href="/services" className="hover:text-white">{labels.services}</Link>
        <span className="mx-2">/</span>
        <span className="text-emerald-400">{short}</span>
      </nav>

      <header className="mt-6 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
        <div>
          <h1 className="studio-display max-w-4xl text-5xl sm:text-7xl">{service.title.toUpperCase()}.</h1>
          <p className="mt-6 max-w-2xl text-lg text-[var(--st-muted)]">{service.value}</p>
        </div>
        <div className="rounded-xl border border-[var(--st-line)] p-6">
          <p className="text-[10px] uppercase tracking-[0.22em] text-emerald-400">{labels.whoItIsFor}</p>
          <p className="mt-3 text-sm leading-relaxed text-white/80">{service.forWho}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/quote?service=${encodeURIComponent(short)}`} className="studio-btn" data-cursor="START">
              {plan.talk} →
            </Link>
            <a href={wa} target="_blank" rel="noopener" className="studio-btn studio-btn-ghost">
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <section className="mt-20 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">{labels.whatWeDeliver}</h2>
        <ul className="grid gap-px overflow-hidden rounded-xl border border-[var(--st-line)] bg-[var(--st-line)] sm:grid-cols-2">
          {service.capabilities.map((c) => (
            <li key={c} className="flex gap-3 bg-[#070708] p-5 text-sm leading-relaxed text-white/80">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              {c}
            </li>
          ))}
        </ul>
      </section>

      {pkgs.length > 0 && (
        <section className="mt-20 border-t border-[var(--st-line)] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="studio-display text-3xl sm:text-4xl">Packages</h2>
            <CurrencyToggle />
          </div>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {pkgs.map((p) => (
              <li key={p.name} className="flex flex-col rounded-2xl border border-[var(--st-line)] p-7">
                <h3 className="text-xl text-white">{p.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{p.for}</p>
                <p className="mt-5 text-[10px] uppercase tracking-[0.2em] text-white/45">{plan.startsAround}</p>
                <p className="mt-1 text-3xl text-white"><Price inr={p.from.inr} usd={p.from.usd} />{p.priceSuffix ? <span className="text-base text-white/55">{p.priceSuffix}</span> : null}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener" className="studio-btn">{plan.talk}</a>
                  <Link href="/pricing" className="studio-btn studio-btn-ghost">All packages</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {work.length > 0 && (
        <section className="mt-20 border-t border-[var(--st-line)] pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="studio-display text-3xl sm:text-4xl">Related work</h2>
            <Link href="/work" className="text-xs uppercase tracking-[0.14em] text-emerald-400">All work →</Link>
          </div>
          <div className="mt-10">
            <WorkGrid items={work} />
          </div>
        </section>
      )}

      <section className="mt-20 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">{labels.howWeWork}</h2>
        <ol className="space-y-px overflow-hidden rounded-xl border border-[var(--st-line)] bg-[var(--st-line)]">
          {service.process.map((step, i) => (
            <li key={step} className="flex gap-5 bg-[#070708] p-5">
              <span className="text-[11px] tracking-[0.2em] text-emerald-400">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-white/80">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">{labels.technology}</h2>
        <ul className="flex flex-wrap gap-2">
          {service.tech.map((x) => (
            <li key={x} className="rounded-full border border-[var(--st-line)] px-4 py-2 text-sm text-white/75">{x}</li>
          ))}
        </ul>
      </section>

      <section className="mt-20 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">{labels.faq}</h2>
        <div className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {service.faq.map((f) => (
            <details key={f.q} className="group py-5" open>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg text-white">
                {f.q}
                <span className="text-emerald-400 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-[var(--st-muted)]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CtaBand title={plan.lead} body={plan.body} service={short} cta={plan.talk} />

      <section className="mt-20 border-t border-[var(--st-line)] pt-10">
        <h2 className="text-[11px] uppercase tracking-[0.22em] text-white/50">{labels.relatedLinks}</h2>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/60">
          {others.map((s) => (
            <Link key={s.slug} href={`/services/${s.slug}`} className="hover:text-white">
              {s.title}
            </Link>
          ))}
          <Link href="/web-design-madurai" className="hover:text-white">Web design in Madurai</Link>
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
          {ecosystemLinksForTopic(`${service.title} ${service.value} ${service.forWho}`).map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-white">
              {link.label}
            </Link>
          ))}
          {service.relatedInsights?.map((slug) => publishedInsight(slug)).filter(Boolean).map((a) => (
            <Link key={a!.slug} href={`/insights/${a!.slug}`} className="hover:text-white">
              {a!.title}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
