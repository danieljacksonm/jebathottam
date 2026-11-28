import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/site-url";
import { SITE_NAV } from "@/lib/site-nav";
import { SiteContactLinks } from "@/components/SiteContactLinks";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { SaasHeader } from "../SaasHeader";
import { BILLING_LOGIN_PATH } from "@/lib/billing-url";
import "../saas.css";
import { outboundAnchorProps } from "@/lib/outbound-link";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Start free | Eben Billing",
    description: "Start free with Eben Billing for GST invoices, stock, party ledger, and thermal print.",
    path: "/saas/register",
  });
}

export default function SaasRegisterPage() {
  return (
    <main className="saas-root min-h-screen">
      <SaasHeader />
      <div className="saas-section flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
        <div className="w-full max-w-md border border-[var(--saas-line)] bg-[rgba(255,252,247,0.03)] p-6 sm:p-8">
          <p className="saas-kicker">Eben Billing</p>
          <h1 className="mt-2 text-3xl font-semibold">Start free</h1>
          <p className="mt-2 text-sm text-[var(--saas-muted)]">
            Full shop signup (team seats, cloud sync) is being reconnected. For now, open the product tour on the
            homepage or contact us to get your shop on Eben Billing.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link className="saas-btn saas-btn-gold text-center" href="/saas">
              View Eben Billing
            </Link>
            <Link className="saas-btn saas-btn-ghost text-center" href={BILLING_LOGIN_PATH}>
              Sign in
            </Link>
          </div>
          <div className="mt-6 text-sm text-[var(--saas-muted)]">
            <SiteContactLinks />
          </div>
          <p className="mt-4 text-xs text-[var(--saas-muted)]">
            <Link href="/saas" className="hover:text-[var(--saas-ink)]">
              ← Back to Eben
            </Link>
            {" · "}
            <a href={SITE_NAV.studio} className="hover:text-[var(--saas-ink)]" {...outboundAnchorProps(SITE_NAV.studio, "saas")}>
              Ebenezer Digital
            </a>
          </p>
          <SiteLegalLinks className="mt-4 text-xs text-[var(--saas-muted)]" linkClassName="hover:text-[var(--saas-ink)]" />
        </div>
      </div>
    </main>
  );
}
