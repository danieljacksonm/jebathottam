"use client";

import Link from "next/link";
import type { ServiceLanding } from "@/lib/services-catalog";
import type { LocaleMessages } from "@/lib/i18n/load-messages";
import { useLocalePath, useShellMessages } from "@/lib/i18n/use-shell-messages";
import { FEATURED_SERVICES, REAL_WORK, SERVICE_SHORT, type Package } from "@/lib/services-pro";
import { WorkGrid } from "@/components/studio-services/WorkGrid";
import { CtaBand, StepsList } from "@/components/studio-services/CtaBand";
import { CurrencyScope, Price } from "@/components/studio-services/Currency";
import { SITE_WHATSAPP_URL } from "@/lib/site-contact";
import type { FriendCopy } from "@/lib/i18n/friend-plan";

type Props = {
  services: ServiceLanding[];
  sections: LocaleMessages["sections"];
  studio: LocaleMessages["studio"];
  plan: FriendCopy;
  packages: Package[];
};

export default function ServicesPageClient({ services, sections, studio, plan, packages }: Props) {
  const t = useShellMessages();
  const lp = useLocalePath();
  const featured = FEATURED_SERVICES.map((s) => services.find((x) => x.slug === s)).filter(Boolean) as ServiceLanding[];
  const more = services.filter((s) => !FEATURED_SERVICES.includes(s.slug));
  const work = ["krishna", "canaan", "traders"].map((k) => REAL_WORK.find((w) => w.key === k)!);

  return (
    <main className="bg-[#070708] px-4 pb-24 pt-28 sm:px-8 lg:px-10">
      <header className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <p className="studio-kicker">{sections.services}</p>
          <h1 className="studio-display mt-4 max-w-4xl text-5xl sm:text-7xl">{plan.lead}</h1>
          <p className="mt-6 max-w-2xl text-lg text-[var(--st-muted)]">{plan.body}</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener" className="studio-btn" data-cursor="START">
            {plan.talk}
          </a>
          <Link href={lp("/work")} className="studio-btn studio-btn-ghost">
            {studio.work}
          </Link>
        </div>
      </header>

      <section className="mt-14" aria-label={plan.startsAround}>
        <CurrencyScope initial="INR" auto />
        <ul className="grid gap-4 md:grid-cols-2">
          {packages.map((p) => (
            <li key={p.id} className="rounded-2xl border border-[var(--st-line)] p-6">
              <h2 className="text-xl text-white">{p.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{p.for}</p>
              <p className="mt-5 text-[10px] uppercase tracking-[0.2em] text-white/45">{plan.startsAround}</p>
              <p className="mt-1 text-3xl text-white">
                <Price inr={p.from.inr} usd={p.from.usd} />
                {p.priceSuffix ? <span className="text-base text-white/55">{p.priceSuffix}</span> : null}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-2xl text-sm text-white/45">{plan.pricingNote}</p>
      </section>

      <ul className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-[var(--st-line)] bg-[var(--st-line)] md:grid-cols-2 xl:grid-cols-3">
        {featured.map((s, i) => (
          <li key={s.slug} className="bg-[#070708]">
            <Link
              href={lp(`/services/${s.slug}`)}
              className="group flex h-full flex-col p-7 transition hover:bg-white/[0.025] sm:p-8"
              data-cursor="EXPLORE"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.22em] text-emerald-400">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-white/30 transition group-hover:translate-x-1 group-hover:text-emerald-400">→</span>
              </div>
              <h2 className="studio-display mt-6 text-3xl">{SERVICE_SHORT[s.slug] || s.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--st-muted)]">{s.value}</p>
              <ul className="mt-6 space-y-2 border-t border-[var(--st-line)] pt-5 text-sm text-white/70">
                {s.capabilities.slice(0, 3).map((c) => (
                  <li key={c} className="flex gap-2">
                    <span className="text-emerald-400">—</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
              <span className="mt-auto pt-6 text-xs uppercase tracking-[0.14em] text-white/60 group-hover:text-white">{t.readMore}</span>
            </Link>
          </li>
        ))}
      </ul>

      {more.length > 0 && (
        <section className="mt-14">
          <p className="studio-kicker">Also available</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {more.map((s) => (
              <li key={s.slug}>
                <Link
                  href={lp(`/services/${s.slug}`)}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--st-line)] px-4 text-sm text-white/75 transition hover:border-emerald-400/50 hover:text-white"
                >
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="studio-kicker">Selected work</p>
            <h2 className="studio-display mt-4 text-4xl sm:text-6xl">Real projects, live today.</h2>
          </div>
          <Link href={lp("/work")} className="text-xs uppercase tracking-[0.14em] text-emerald-400">
            All work →
          </Link>
        </div>
        <div className="mt-10">
          <WorkGrid items={work} />
        </div>
      </section>

      <section className="mt-24">
        <p className="studio-kicker">How we work</p>
        <h2 className="studio-display mt-4 text-4xl sm:text-6xl">Clear steps. No surprises.</h2>
        <div className="mt-10">
          <StepsList />
        </div>
        <div className="mt-6 flex flex-wrap gap-6 text-xs uppercase tracking-[0.14em]">
          <Link href={lp("/process")} className="text-white/70 hover:text-white">Our process →</Link>
          <Link href={lp("/pricing")} className="text-white/70 hover:text-white">Packages & pricing →</Link>
          <Link href={lp("/faq")} className="text-white/70 hover:text-white">FAQ →</Link>
        </div>
      </section>

      <CtaBand />
    </main>
  );
}
