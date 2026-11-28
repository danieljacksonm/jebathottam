"use client";

import { useState } from "react";
import { FormHoneypot, useFormStartedAt } from "@/components/FormHoneypot";
import { FORM_STARTED_FIELD, HONEYPOT_FIELD } from "@/lib/form-guard-fields";
import { SITE_EMAIL, SITE_WHATSAPP_URL } from "@/lib/site-contact";

const field =
  "mt-2 w-full rounded-lg border border-[var(--st-line)] bg-white/[0.03] px-4 py-3 text-[16px] text-white placeholder:text-white/30 outline-none transition focus:border-emerald-400/70";
const label = "block text-[11px] uppercase tracking-[0.16em] text-white/55";

export default function QuoteForm({ services, budgets, preset }: { services: string[]; budgets: string[]; preset?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  const [id, setId] = useState("");
  const started = useFormStartedAt();
  const initial = services.find((s) => preset && s.toLowerCase().startsWith(preset.toLowerCase().slice(0, 6))) || "";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) || "").trim();
    const details = [
      v("business") && `Business: ${v("business")}`,
      v("city") && `Location: ${v("city")}`,
      v("timeline") && `Timeline: ${v("timeline")}`,
      v("website") && `Current website: ${v("website")}`,
      "Source: /quote",
    ].filter(Boolean);
    const payload = {
      name: v("name"),
      email: v("email"),
      phone: v("phone"),
      service: v("service") || "other",
      budget: v("budget"),
      message: `${v("message")}\n\n${details.join("\n")}`,
      [HONEYPOT_FIELD]: v(HONEYPOT_FIELD),
      [FORM_STARTED_FIELD]: started.get(),
    };
    if (!payload.name || !payload.email || !v("message")) {
      setErr("Please add your name, email and a short description.");
      setStatus("error");
      return;
    }
    setStatus("sending");
    try {
      const r = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not send");
      setId(String(d.id || ""));
      setStatus("done");
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Could not send");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-2xl border border-emerald-400/40 bg-emerald-400/[0.04] p-8 sm:p-10" role="status">
        <p className="studio-kicker">Received</p>
        <h2 className="studio-display mt-4 text-4xl">Thank you.</h2>
        <p className="mt-4 text-[var(--st-muted)]">
          Your request reached us{id ? ` (reference ${id})` : ""}. We&apos;ll reply by email or phone.
        </p>
        <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener" className="studio-btn studio-btn-ghost mt-8">
          Need it sooner? WhatsApp us
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative rounded-2xl border border-[var(--st-line)] p-6 sm:p-10" noValidate>
      <FormHoneypot />
      <div className="grid gap-6 sm:grid-cols-2">
        <label className={label}>
          Your name *
          <input name="name" required autoComplete="name" className={field} />
        </label>
        <label className={label}>
          Business name
          <input name="business" autoComplete="organization" className={field} />
        </label>
        <label className={label}>
          Email *
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
        <label className={label}>
          Phone / WhatsApp
          <input name="phone" type="tel" autoComplete="tel" className={field} placeholder="+91" />
        </label>
        <label className={label}>
          What do you need?
          <select name="service" defaultValue={initial} className={field}>
            <option value="">Choose…</option>
            {services.map((s) => (
              <option key={s} value={s} className="bg-[#111]">{s}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Budget (optional)
          <select name="budget" defaultValue="" className={field}>
            <option value="">Choose…</option>
            {budgets.map((s) => (
              <option key={s} value={s} className="bg-[#111]">{s}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          City / location
          <input name="city" className={field} placeholder="e.g. Madurai" />
        </label>
        <label className={label}>
          When do you need it?
          <select name="timeline" defaultValue="" className={field}>
            <option value="">Choose…</option>
            {["As soon as possible", "Within a month", "In 1–3 months", "Just exploring"].map((s) => (
              <option key={s} value={s} className="bg-[#111]">{s}</option>
            ))}
          </select>
        </label>
        <label className={`${label} sm:col-span-2`}>
          Current website (if any)
          <input name="website" type="url" inputMode="url" className={field} placeholder="https://" />
        </label>
        <label className={`${label} sm:col-span-2`}>
          Tell us about the project *
          <textarea name="message" required rows={5} className={field} placeholder="What does your business do, and what should the website or software help with?" />
        </label>
      </div>
      {status === "error" && (
        <p className="mt-5 text-sm text-red-400" role="alert">
          {err} You can also email <a className="underline" href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>.
        </p>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button type="submit" className="studio-btn" disabled={status === "sending"} data-cursor="SEND">
          {status === "sending" ? "Sending…" : "Send request →"}
        </button>
        <p className="text-xs text-white/40">We only use your details to reply to this request.</p>
      </div>
    </form>
  );
}
