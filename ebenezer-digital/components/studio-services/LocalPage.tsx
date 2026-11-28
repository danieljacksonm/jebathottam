import Link from "next/link";
import { REAL_WORK, SERVICES_FAQ } from "@/lib/services-pro";
import { SITE_EMAIL, SITE_PHONE } from "@/lib/site-contact";
import { SITE_NAV } from "@/lib/site-nav";
import { WorkGrid } from "./WorkGrid";
import { CtaBand, StepsList } from "./CtaBand";

export type LocalPageProps = {
  path: string;
  kicker: string;
  title: string;
  intro: string;
  area: { type: "City" | "State"; name: string };
  nearby: string[];
  points: [string, string][];
};

const SERVICES = [
  ["website-design", "Business websites", "Custom-designed, fast sites with WhatsApp, maps and Tamil/English content."],
  ["ecommerce-development", "Online stores", "Catalogue, cart, UPI payments and an admin to manage stock and orders."],
  ["saas-development", "Billing & custom software", "GST billing, bookings, CRM and dashboards built around how you work."],
  ["seo-services", "Local SEO", "Google Business Profile, local pages and technical SEO so nearby customers find you."],
  ["ai-solutions", "AI assistants", "Chat assistants and AI writing tools on free and open models where possible."],
  ["website-maintenance", "Care & support", "Updates, backups, fixes and content changes after launch."],
] as const;

export function LocalPage(p: LocalPageProps) {
  const home = SITE_NAV.home.replace(/\/$/, "");
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${home}/#localbusiness`,
    name: "Ebenezer Digital Services",
    url: `${home}${p.path}`,
    image: `${home}/brand/eben-mark.svg`,
    logo: `${home}/brand/eben-mark.svg`,
    email: SITE_EMAIL,
    telephone: `+91${SITE_PHONE}`,
    address: { "@type": "PostalAddress", addressLocality: "Madurai", addressRegion: "Tamil Nadu", addressCountry: "IN" },
    areaServed: [{ "@type": p.area.type, name: p.area.name }, ...p.nearby.map((n) => ({ "@type": "Place", name: n }))],
    knowsLanguage: ["en", "ta", "hi"],
    makesOffer: SERVICES.map(([slug, name]) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name, url: `${home}/services/${slug}` },
    })),
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SERVICES_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const work = ["krishna", "raju", "canaan", "ministry", "traders", "fusion"].map((k) => REAL_WORK.find((w) => w.key === k)!);

  return (
    <main className="bg-[#070708] px-4 pb-24 pt-28 sm:px-8 lg:px-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <p className="studio-kicker">{p.kicker}</p>
      <h1 className="studio-display mt-4 max-w-5xl text-5xl sm:text-7xl">{p.title}</h1>
      <p className="mt-6 max-w-2xl text-lg text-[var(--st-muted)]">{p.intro}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/quote" className="studio-btn" data-cursor="START">Get a free quote →</Link>
        <Link href="/work" className="studio-btn studio-btn-ghost">See our work</Link>
      </div>

      <section className="mt-20 grid gap-px overflow-hidden rounded-2xl border border-[var(--st-line)] bg-[var(--st-line)] md:grid-cols-2 xl:grid-cols-3">
        {SERVICES.map(([slug, name, body]) => (
          <Link key={slug} href={`/services/${slug}`} className="group bg-[#070708] p-7 transition hover:bg-white/[0.025]">
            <h2 className="text-xl text-white">{name}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--st-muted)]">{body}</p>
            <span className="mt-5 inline-block text-xs uppercase tracking-[0.14em] text-emerald-400 group-hover:translate-x-1">Details →</span>
          </Link>
        ))}
      </section>

      <section className="mt-24 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">Why work with a local team</h2>
        <ul className="grid gap-px overflow-hidden rounded-xl border border-[var(--st-line)] bg-[var(--st-line)] sm:grid-cols-2">
          {p.points.map(([t, b]) => (
            <li key={t} className="bg-[#070708] p-6">
              <h3 className="text-white">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{b}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24">
        <p className="studio-kicker">Work from Tamil Nadu</p>
        <h2 className="studio-display mt-4 text-4xl sm:text-6xl">Sites we built and run.</h2>
        <div className="mt-10"><WorkGrid items={work} /></div>
      </section>

      <section className="mt-24">
        <h2 className="studio-display text-4xl sm:text-5xl">How a project runs</h2>
        <div className="mt-10"><StepsList /></div>
      </section>

      <section className="mt-24 grid gap-10 border-t border-[var(--st-line)] pt-12 lg:grid-cols-[1fr_2fr]">
        <h2 className="studio-display text-3xl sm:text-4xl">Questions</h2>
        <div className="divide-y divide-[var(--st-line)] border-y border-[var(--st-line)]">
          {SERVICES_FAQ.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg text-white">
                {f.q}
                <span className="text-emerald-400 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-[var(--st-muted)]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CtaBand title={`Need a website in ${p.area.name}?`} />
    </main>
  );
}
