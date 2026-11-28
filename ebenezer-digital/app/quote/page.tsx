import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/site-url";
import { QUOTE_BUDGETS, QUOTE_SERVICES } from "@/lib/services-pro";
import { SITE_EMAIL, SITE_PHONE_DISPLAY, SITE_PHONE_TEL, SITE_WHATSAPP_URL } from "@/lib/site-contact";
import QuoteForm from "./QuoteForm";

export const metadata: Metadata = pageMetadata({
  title: "Request a Quote | Ebenezer Digital, Madurai",
  description:
    "Request a free quote for a website, online store, custom software, AI assistant or SEO from Ebenezer Digital in Madurai.",
  path: "/quote",
});

export default function QuotePage({ searchParams }: { searchParams?: { service?: string } }) {
  const pre = typeof searchParams?.service === "string" ? searchParams.service.slice(0, 60) : "";
  return (
    <main className="bg-[#070708] px-4 pb-24 pt-28 sm:px-8 lg:px-10">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="studio-kicker">Request a quote</p>
          <h1 className="studio-display mt-4 text-5xl sm:text-7xl">LET&apos;S SCOPE IT.</h1>
          <p className="mt-6 max-w-md text-lg text-[var(--st-muted)]">
            A few details are enough. We&apos;ll reply with questions or a written quote — scope, timeline and price.
          </p>
          <ul className="mt-10 space-y-4 text-sm text-white/75">
            <li className="flex gap-3"><span className="text-emerald-400">01</span> Free, no obligation</li>
            <li className="flex gap-3"><span className="text-emerald-400">02</span> Price agreed in writing before work starts</li>
            <li className="flex gap-3"><span className="text-emerald-400">03</span> One team for design, build and support</li>
          </ul>
          <div className="mt-12 rounded-xl border border-[var(--st-line)] p-6 text-sm">
            <p className="text-[10px] uppercase tracking-[0.22em] text-white/40">Prefer to talk?</p>
            <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener" className="mt-3 block text-white hover:text-emerald-400">
              WhatsApp {SITE_PHONE_DISPLAY} ↗
            </a>
            <a href={SITE_PHONE_TEL} className="mt-2 block text-white/70 hover:text-white">Call {SITE_PHONE_DISPLAY}</a>
            <a href={`mailto:${SITE_EMAIL}`} className="mt-2 block text-white/70 hover:text-white">{SITE_EMAIL}</a>
            <p className="mt-4 text-white/40">Ebenezer Digital Services · Madurai, Tamil Nadu</p>
          </div>
          <p className="mt-8 text-sm text-white/45">
            Not sure what you need? See <Link href="/services" className="underline hover:text-white">services</Link>,{" "}
            <Link href="/pricing" className="underline hover:text-white">packages</Link> or{" "}
            <Link href="/work" className="underline hover:text-white">our work</Link>.
          </p>
        </div>
        <QuoteForm services={QUOTE_SERVICES} budgets={QUOTE_BUDGETS} preset={pre} />
      </div>
    </main>
  );
}
