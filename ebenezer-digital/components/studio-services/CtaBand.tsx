import Link from "next/link";
import { SITE_EMAIL, SITE_PHONE_DISPLAY, SITE_PHONE_TEL, SITE_WHATSAPP_URL } from "@/lib/site-contact";

/** Closing call to action used on every services page. */
export function CtaBand({
  title = "Tell us what you need.",
  body = "Share a few details and we'll reply with a clear scope, timeline and written quote. No obligation.",
  service,
  cta = "Talk to us",
}: {
  title?: string;
  body?: string;
  service?: string;
  cta?: string;
}) {
  const wa = `${SITE_WHATSAPP_URL}?text=${encodeURIComponent(
    `Hi Ebenezer Digital, I'd like a quote${service ? ` for ${service}` : ""}.`
  )}`;
  return (
    <section className="relative mt-24 overflow-hidden rounded-2xl border border-[var(--st-line)] bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.14),transparent_60%)] px-6 py-12 sm:px-12 sm:py-16">
      <p className="studio-kicker">Start a project</p>
      <h2 className="studio-display mt-4 max-w-3xl text-4xl sm:text-6xl">{title}</h2>
      <p className="mt-5 max-w-xl text-[var(--st-muted)]">{body}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/quote${service ? `?service=${encodeURIComponent(service)}` : ""}`} className="studio-btn" data-cursor="START">
          {cta} →
        </Link>
        <a href={wa} target="_blank" rel="noopener" className="studio-btn studio-btn-ghost">
          WhatsApp us
        </a>
      </div>
      <p className="mt-6 text-sm text-white/45">
        Or call <a href={SITE_PHONE_TEL} className="text-white/70 hover:text-white">{SITE_PHONE_DISPLAY}</a> · email{" "}
        <a href={`mailto:${SITE_EMAIL}`} className="text-white/70 hover:text-white">{SITE_EMAIL}</a>
      </p>
    </section>
  );
}

/** Small numbered step list shared by services/process/local pages. */
export const STEPS = [
  { t: "Talk", b: "A short call or WhatsApp chat about your business, customers and what the site or software must do." },
  { t: "Written quote", b: "A clear scope, timeline and price in writing. You approve before any work starts." },
  { t: "Design & build", b: "We design the key screens first, then build. You get a preview link and can review as we go." },
  { t: "Launch", b: "Domain, hosting, SEO setup, Google Search Console and analytics, tested on real phones." },
  { t: "Support", b: "Training for your team, backups and updates. We stay reachable on WhatsApp after launch." },
];

export function StepsList() {
  return (
    <ol className="grid gap-px overflow-hidden rounded-xl border border-[var(--st-line)] bg-[var(--st-line)] sm:grid-cols-2 lg:grid-cols-5">
      {STEPS.map((s, i) => (
        <li key={s.t} className="bg-[#070708] p-6">
          <span className="text-[10px] uppercase tracking-[0.22em] text-emerald-400">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="mt-3 text-lg text-white">{s.t}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{s.b}</p>
        </li>
      ))}
    </ol>
  );
}
