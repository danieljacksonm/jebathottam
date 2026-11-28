"use client";

import Image from "next/image";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";
import { useCallback, useEffect, useRef, useState } from "react";

type Slide = { name: string; url: string; host: string; src: string; kind: "Product" | "Client" };

/** Fresh live screenshots (Oct 13, 2026) of sites we built — our products first, then client work. */
const SLIDES: Slide[] = [
  { name: "Eben AI", url: "https://ai.ebenezerdigital.com", host: "ai.ebenezerdigital.com", src: "/work/hero/eben-ai.webp", kind: "Product" },
  { name: "Ebenezer SaaS", url: "https://saas.ebenezerdigital.com", host: "saas.ebenezerdigital.com", src: "/work/hero/ebenezer-saas.webp", kind: "Product" },
  { name: "Ebenezer Software Picks", url: "https://tools.ebenezerdigital.com", host: "tools.ebenezerdigital.com", src: "/work/hero/ebenezer-tools.webp", kind: "Product" },
  { name: "Ebenezer Products", url: "https://products.ebenezerdigital.com", host: "products.ebenezerdigital.com", src: "/work/hero/products.webp", kind: "Product" },
  { name: "Ebenezer Discover", url: "https://discover.ebenezerdigital.com", host: "discover.ebenezerdigital.com", src: "/work/hero/discover.webp", kind: "Product" },
  { name: "Ebenezer Store", url: "https://ebenezerdigital.store", host: "ebenezerdigital.store", src: "/work/hero/ebenezer-store.webp", kind: "Product" },
  { name: "Ebenezer Free Tools", url: "https://ebenezerdigital.net", host: "ebenezerdigital.net", src: "/work/hero/ebenezer-net.webp", kind: "Product" },
  { name: "Ebenezer Digital Information", url: "https://ebenezerdigital.info", host: "ebenezerdigital.info", src: "/work/hero/ebenezer-info.webp", kind: "Product" },
  { name: "Ebenezer News", url: "https://news.ebenezerdigital.info", host: "news.ebenezerdigital.info", src: "/work/hero/ebenezer-news.webp", kind: "Product" },
  { name: "Ebenezer Journal", url: "https://journal.ebenezerdigital.info", host: "journal.ebenezerdigital.info", src: "/work/hero/ebenezer-journal.webp", kind: "Product" },
  { name: "Jesus Is The Way Jebathottam (Ministry Platform)", url: "https://jesusisthewayjebathottam.com", host: "jesusisthewayjebathottam.com", src: "/work/hero/ministry.webp", kind: "Client" },
  { name: "Raju Stickers", url: "https://raju.ebenezerdigital.com", host: "raju.ebenezerdigital.com", src: "/work/hero/raju-stickers.webp", kind: "Client" },
  { name: "Sri Krishna Mobiles", url: "https://krishna.ebenezerdigital.com", host: "krishna.ebenezerdigital.com", src: "/work/hero/sri-krishna-mobiles.webp", kind: "Client" },
  { name: "Canaan Travel Hub", url: "https://canaantravelhub.com", host: "canaantravelhub.com", src: "/work/hero/canaan.webp", kind: "Client" },
  { name: "Yegova Traders GST Billing", url: "https://yegovatraders.ebenezerdigital.com", host: "yegovatraders.ebenezerdigital.com", src: "/work/hero/yegova-traders.webp", kind: "Client" },
  { name: "Yegova Fusion Corner", url: "https://yegovafusioncorner.ebenezerdigital.com", host: "yegovafusioncorner.ebenezerdigital.com", src: "/work/hero/fusion-corner.webp", kind: "Client" },
];

const INTERVAL = 4000;

export function HeroShowcase() {
  const locale = useRequestLocale();
  const ourWork = locale === "ta" ? "எங்கள் பணி" : locale === "hi" ? "हमारा काम" : "Our work";
  const ourProduct = locale === "ta" ? "எங்கள் தயாரிப்பு" : locale === "hi" ? "हमारा प्रोडक्ट" : "Our product";
  const clientSite = locale === "ta" ? "கிளையன்ட் தளம்" : locale === "hi" ? "क्लाइंट साइट" : "Client site";
  const [i, setI] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [prev, setPrev] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Start the slideshow only after the page has loaded and gone idle, so the extra
    // screenshots never compete with first paint / LCP on mobile.
    const start = () => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
      if (ric) ric(() => setMounted(true));
      else setTimeout(() => setMounted(true), 200);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => {
      mq.removeEventListener?.("change", on);
      window.removeEventListener("load", start);
    };
  }, []);

  useEffect(() => {
    if (!mounted || paused || reduced) return;
    timer.current = setInterval(() => setI((n) => {
      setPrev(n);
      return (n + 1) % SLIDES.length;
    }), INTERVAL);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [mounted, paused, reduced]);

  const go = useCallback((n: number) => {
    setI((cur) => {
      setPrev(cur);
      return n;
    });
  }, []);
  const s = SLIDES[i];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <p className="mb-3 flex flex-wrap items-center gap-2 text-xs text-white/60" aria-live={paused ? "polite" : "off"}>
        <span className="uppercase tracking-[0.18em] text-emerald-400">{ourWork}</span>
        <span aria-hidden>·</span>
        <a href={s.url} target="_blank" rel="noopener" className="font-medium text-white/85 underline-offset-4 hover:underline">
          {s.name}
        </a>
        <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/45">
          {s.kind === "Product" ? ourProduct : clientSite}
        </span>
      </p>

      <a
        href={s.url}
        target="_blank"
        rel="noopener"
        aria-label={`Open ${s.name} (live site built by Ebenezer Digital)`}
        className="group relative block overflow-hidden rounded-2xl border border-white/10 bg-[#0e0e10] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]"
      >
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="ml-3 truncate text-xs text-white/45">{s.host}</span>
        </div>
        <div className="relative aspect-[16/10] w-full">
          {SLIDES.map((sl, n) =>
            // Keep the LCP slide (0) until hydrated; then only current / prev / next.
            n === i || (!mounted && n === 0) || (mounted && (n === prev || n === (i + 1) % SLIDES.length)) ? (
              <Image
                key={sl.src}
                src={sl.src}
                alt={`${sl.name} website, built by Ebenezer Digital`}
                fill
                priority={n === 0}
                fetchPriority={n === 0 ? "high" : "auto"}
                loading={n === 0 ? undefined : "lazy"}
                sizes="(min-width: 1024px) 560px, 100vw"
                className={`object-cover object-top ${reduced ? "" : "transition-opacity duration-700 ease-in-out"} ${
                  n === i ? "opacity-100" : "opacity-0"
                }`}
                aria-hidden={n !== i}
              />
            ) : null
          )}
        </div>
      </a>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5" role="tablist" aria-label="Choose a project">
        {SLIDES.map((sl, n) => (
          <button
            key={sl.src}
            type="button"
            role="tab"
            aria-selected={n === i}
            aria-label={`Show ${sl.name}`}
            onClick={() => go(n)}
            className="flex h-6 w-6 items-center justify-center"
          >
            <span className={`block h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-emerald-400" : "w-1.5 bg-white/30"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
