import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-url";
import { SITE_NAV } from "@/lib/site-nav";
import { SITE_EMAIL } from "@/lib/site-contact";
import { SiteContactLinks } from "@/components/SiteContactLinks";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { SaasHeader } from "./SaasHeader";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { BILLING_LOGIN_PATH, BILLING_REGISTER_PATH } from "@/lib/billing-url";
import "./saas.css";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { saasLandingCopy } from "@/lib/i18n/saas-landing";
import { canonicalFor } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveRequestLocale();
  const copy = saasLandingCopy(locale);
  const en = canonicalFor("/saas", "en");
  const canonical = canonicalFor("/saas", locale);
  return pageMetadata({
    title: copy.metaTitle,
    description: copy.metaDescription,
    path: "/saas",
  });
}

const BILLING_URL = BILLING_LOGIN_PATH;
const REGISTER_URL = BILLING_REGISTER_PATH;
/** "Coming soon" plans: ask to be notified by email — never open the sign-in form. */
const NOTIFY_URL = `mailto:${SITE_EMAIL}?subject=${encodeURIComponent("Notify me: Eben Billing plans")}`;

const features = [
  {
    title: "Invoice Studio",
    desc: "Create GST invoices fast — barcode search, discount, round-off, and cash / UPI / card / credit payment modes.",
  },
  {
    title: "GST Reports",
    desc: "CGST and SGST rate-wise reports, day book, sales summary, and payment-mode split ready for review.",
  },
  {
    title: "Stock Control",
    desc: "Stock inward, adjustments, movement history, and low-stock alerts on the dashboard.",
  },
  {
    title: "Party Ledger",
    desc: "Track customer balances, outstanding dues, and full account statements in one place.",
  },
  {
    title: "Quotes & Credit Notes",
    desc: "Convert quotations to invoices in one click. Credit notes restore stock automatically.",
  },
  {
    title: "Print Formats",
    desc: "Print on A4, A5, thermal 80mm, or 58mm — choose the paper your counter already uses.",
  },
];

export default function SaasLandingPage() {
  const locale = resolveRequestLocale();
  const copy = saasLandingCopy(locale);
  const features = copy.features;
  return (
    <main className="saas-root" lang={locale}>
      <SaasHeader />

      <section className="saas-hero">
        <p className="saas-kicker">{copy.kicker}</p>
        <h1>{copy.brand}</h1>
        <p className="saas-lead">{copy.lead}</p>
        <div className="saas-cta-row">
          <a className="saas-btn saas-btn-gold" href={REGISTER_URL}>
            {copy.ctaStart}
          </a>
          <a className="saas-btn saas-btn-ghost" href={BILLING_URL}>
            {copy.ctaLogin}
          </a>
        </div>

        <ul className="saas-feature-strip" aria-label="Core capabilities">
          {features.slice(0, 4).map((f) => (
            <li key={f.title}>
              <strong>{f.title}</strong>
              <span>{f.desc}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="saas-section">
        <h2>{copy.shopGets}</h2>
        <p className="saas-sub">{copy.shopGetsSub}</p>
        <div className="saas-grid">
          {features.map((f) => (
            <article key={f.title} className="saas-card">
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="saas-section saas-section-soft">
        <h2>{copy.stepsTitle}</h2>
        <ol className="saas-steps">
          <li>
            <strong>1</strong>
            <span>{copy.step1}</span>
          </li>
          <li>
            <strong>2</strong>
            <span>{copy.step2}</span>
          </li>
          <li>
            <strong>3</strong>
            <span>{copy.step3}</span>
          </li>
        </ol>
        <a className="saas-btn saas-btn-gold" href={REGISTER_URL}>
          {copy.ctaAccount}
        </a>
      </section>

      <section className="saas-section">
        <h2>{copy.guidesTitle}</h2>
        <p className="saas-lead" style={{ maxWidth: "42rem", marginBottom: "1rem" }}>
          {copy.guidesLead}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/saas/gst-billing" className="saas-btn saas-btn-ghost">
            GST billing →
          </Link>
          <Link href="/saas/shop-inventory" className="saas-btn saas-btn-ghost">
            Shop inventory →
          </Link>
        </div>
      </section>

      <section className="saas-section">
        <h2>Plans</h2>
        <div className="saas-grid saas-grid-3">
          <article className="saas-card">
            <h3>{copy.planFree}</h3>
            <p>{copy.planFreeDesc}</p>
            <a href={REGISTER_URL}>Start free</a>
          </article>
          <article className="saas-card">
            <h3>{copy.planOnline}</h3>
            <p>{copy.planOnlineDesc}</p>
            <a href={NOTIFY_URL}>{copy.getNotified}</a>
          </article>
          <article className="saas-card">
            <h3>{copy.planOffline}</h3>
            <p>{copy.planOfflineDesc}</p>
            <a href={NOTIFY_URL}>{copy.getNotified}</a>
          </article>
        </div>
      </section>

      <EcosystemFooter variant="light" />
      <footer className="saas-foot">
        <SiteContactLinks className="saas-contact" linkClassName="saas-contact-link" />
        <p>
          <Link href={SITE_NAV.store} {...outboundAnchorProps(SITE_NAV.store, "saas")}>{copy.browseKits}</Link>
          {" · "}
          <Link href={SITE_NAV.home} {...outboundAnchorProps(SITE_NAV.home, "saas")}>Ebenezer Digital</Link>
        </p>
        <p className="saas-copy">© {new Date().getFullYear()} Ebenezer Digital · Eben Billing</p>
        <SiteLegalLinks className="saas-copy mt-2" linkClassName="saas-contact-link" />
      </footer>
    </main>
  );
}
