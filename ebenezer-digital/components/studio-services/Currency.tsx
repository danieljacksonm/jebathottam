"use client";

import { useEffect } from "react";

/** Wraps price markup; CSS shows .p-inr or .p-usd based on data-cur on <html>. */
export function CurrencyScope({ initial, auto }: { initial: "INR" | "USD"; auto: boolean }) {
  useEffect(() => {
    const root = document.documentElement;
    let cur = initial;
    try {
      const saved = localStorage.getItem("eb_cur");
      if (saved === "INR" || saved === "USD") cur = saved;
      else if (auto) {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        if (/^Asia\/(Kolkata|Calcutta)$/.test(tz)) cur = "INR";
      }
    } catch {
      /* private mode */
    }
    root.dataset.cur = cur;
  }, [initial, auto]);
  return (
    <style>{`
      html:not([data-cur]) [data-cur-root="INR"] .p-usd,
      html:not([data-cur]) [data-cur-root="USD"] .p-inr,
      html[data-cur="INR"] .p-usd,
      html[data-cur="USD"] .p-inr { display: none; }
      html:not([data-cur]) [data-cur-root="INR"] .cur-btn-inr,
      html:not([data-cur]) [data-cur-root="USD"] .cur-btn-usd,
      html[data-cur="INR"] .cur-btn-inr,
      html[data-cur="USD"] .cur-btn-usd { background: var(--st-fg); color: #0b0b0c; }
    `}</style>
  );
}

export function CurrencyToggle() {
  const set = (c: "INR" | "USD") => {
    document.documentElement.dataset.cur = c;
    try {
      localStorage.setItem("eb_cur", c);
      document.cookie = `eb_cur=${c}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      /* ignore */
    }
  };
  return (
    <div role="group" aria-label="Currency" className="inline-flex rounded-full border border-[var(--st-line)] p-1 text-xs">
      <button type="button" onClick={() => set("INR")} className="cur-btn-inr min-h-[36px] rounded-full px-4 text-white/70 transition">
        ₹ INR
      </button>
      <button type="button" onClick={() => set("USD")} className="cur-btn-usd min-h-[36px] rounded-full px-4 text-white/70 transition">
        $ USD
      </button>
    </div>
  );
}

export function Price({ inr, usd }: { inr: number; usd: number }) {
  return (
    <>
      <span className="p-inr">₹{inr.toLocaleString("en-IN")}</span>
      <span className="p-usd">${usd.toLocaleString("en-US")}</span>
    </>
  );
}
