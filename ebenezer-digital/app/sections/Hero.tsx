"use client";

import { HeroShowcase } from "./HeroShowcase";
import Link from "next/link";
import { MagneticLink } from "../studio/MagneticLink";
import type { HomeMessages } from "@/lib/i18n/page-messages";
import { EN_HOME } from "@/lib/i18n/page-messages";
import { useLocalePath, useStudioSiteCopy } from "@/lib/i18n/use-shell-messages";

/**
 * Studio hero. Renders fully on the server: no intro overlay and no opacity-0 entrance,
 * so the headline, CTA and a real project screenshot are visible on first paint.
 */
export default function Hero({ home = EN_HOME }: { home?: HomeMessages }) {
  const copy = useStudioSiteCopy();
  const stats = copy.stats;
  const lp = useLocalePath();

  return (
    <section className="relative overflow-hidden">
      <div className="studio-grid" aria-hidden />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(16,185,129,0.12),transparent_45%)]" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-28 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-10 lg:pt-32">
        <div>
          <p className="studio-kicker">{home.kicker}</p>
          <h1 className="studio-display mt-6 text-[13vw] leading-[0.95] sm:text-[9vw] lg:text-[5.4rem]">
            {home.we} {home.build}
            <br />
            {home.digital} <span className="text-emerald-400">{home.experiences}</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-[var(--st-muted,#8d887e)]">
            {home.sceneExperiences} {home.subtextSuffix}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <MagneticLink
              href={lp("/contact")}
              className="studio-btn !bg-emerald-400 !px-7 !py-4 !text-base !font-semibold !text-[#06120d] hover:!bg-emerald-300"
              cursor="START"
            >
              {home.ctaStart}
            </MagneticLink>
            <Link href={lp("/work")} className="studio-btn studio-btn-ghost" data-cursor="VIEW">
              {home.ctaWork}
            </Link>
            <Link href={lp("/services")} className="studio-btn studio-btn-ghost" data-cursor="VIEW">
              {home.ctaServices}
            </Link>
          </div>
        </div>

        <HeroShowcase />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 gap-6 border-t border-[var(--st-line)] pt-8 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="studio-display text-3xl sm:text-4xl">{s.value}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.18em] text-[var(--st-muted)]">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
