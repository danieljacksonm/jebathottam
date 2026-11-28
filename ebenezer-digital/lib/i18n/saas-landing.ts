import { readFileSync } from "fs";
import path from "path";

export type SaasLandingCopy = {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  lead: string;
  ctaStart: string;
  ctaLogin: string;
  featuresTitle: string;
  features: { title: string; desc: string }[];
  kicker: string;
  brand: string;
  shopGets: string;
  shopGetsSub: string;
  stepsTitle: string;
  step1: string;
  step2: string;
  step3: string;
  ctaAccount: string;
  headerFeatures: string;
  headerGuides: string;
  headerPricing: string;
  headerStart: string;
  headerSignIn: string;
  guidesTitle: string;
  guidesLead: string;
  guideGst: string;
  guideStock: string;
  plansTitle: string;
  planFree: string;
  planFreeDesc: string;
  planOnline: string;
  planOnlineDesc: string;
  planOffline: string;
  planOfflineDesc: string;
  getNotified: string;
  browseKits: string;
};

let cache: Record<string, SaasLandingCopy> | null = null;
function packs(): Record<string, SaasLandingCopy> {
  if (cache) return cache;
  const raw = JSON.parse(
    readFileSync(path.join(process.cwd(), "data/i18n/saas-landing.json"), "utf8")
  ) as Record<string, SaasLandingCopy>;
  cache = raw;
  return raw;
}

export function saasLandingCopy(locale: string = "en"): SaasLandingCopy {
  const all = packs();
  return all[locale] || all.en;
}

export function saasLandingHas(locale: string): boolean {
  return locale === "en" || Boolean(packs()[locale]);
}
