"use client";

import Link from "next/link";
import { SAAS_URL } from "@/lib/site-url";
import { BILLING_LOGIN_PATH, BILLING_REGISTER_PATH } from "@/lib/billing-url";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";
import copyAll from "@/data/i18n/saas-landing.json";

type SaasLandingCopy = {
  headerFeatures: string;
  headerGuides: string;
  headerPricing: string;
  headerStart: string;
  headerSignIn: string;
};

export function SaasHeader() {
  const locale = useRequestLocale();
  const packs = copyAll as Record<string, SaasLandingCopy>;
  const copy = packs[locale] || packs.en;
  const prefix = locale === "en" ? "" : `/${locale}`;
  return (
    <header className="saas-top" lang={locale}>
      <div className="saas-top-inner">
        <Link href={prefix || SAAS_URL} className="saas-brand" aria-label="Eben Billing home">
          <span className="saas-brand-mark">E</span>
          <span>Eben Billing</span>
        </Link>
        <nav className="saas-top-nav saas-top-nav-desktop" aria-label="SaaS links">
          <a href="#features">{copy.headerFeatures}</a>
          <a href="#guides">{copy.headerGuides}</a>
          <a href="#plans">{copy.headerPricing}</a>
          <Link className="saas-btn saas-btn-ghost" href={BILLING_LOGIN_PATH}>{copy.headerSignIn}</Link>
          <Link className="saas-btn saas-btn-gold" href={BILLING_REGISTER_PATH}>{copy.headerStart}</Link>
        </nav>
      </div>
    </header>
  );
}
