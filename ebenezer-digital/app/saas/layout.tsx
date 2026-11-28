import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HostWebSiteJsonLd } from "@/components/HostWebSiteJsonLd";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { saasLandingHas } from "@/lib/i18n/saas-landing";
import { readFileSync } from "fs";
import path from "path";
import "./saas.css";

function saasCriticalCss(): string {
  const extra = `html,body{margin:0;background:#0d1a14;color:#f7f3eb}.eco-nav{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .9rem;padding:.7rem 1.1rem;border-bottom:1px solid rgba(255,252,247,.12);background:rgba(7,7,8,.55);font-size:.78rem}.eco-nav a{color:#a8c0b4;text-decoration:none}.eco-nav a.is-active{color:#c4a36a}`;
  try {
    return readFileSync(path.join(process.cwd(), "app/saas/saas.css"), "utf8") + extra;
  } catch {
    return extra;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const requested = resolveRequestLocale();
  const ok = requested === "en" || saasLandingHas(requested);
  return pageMetadata({
    title: "Eben Billing | Free Cloud Billing for Traders & Shops",
    description:
      "Eben is a free cloud billing app for Indian traders — GST invoices, stock management, party ledger, thermal print, and reports. No credit card needed.",
    path: "/saas",
    locale: ok ? requested : "en",
    index: ok,
  });
}

export default function SaasLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: saasCriticalCss() }} />
      <HostWebSiteJsonLd kind="saas" />
      {children}
    </>
  );
}
