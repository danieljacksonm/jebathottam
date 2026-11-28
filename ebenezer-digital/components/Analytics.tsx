"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { GA_MEASUREMENT_ID, trackPageView } from "@/lib/analytics";

function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return;
    const query = searchParams?.toString();
    const path = query ? `${pathname}?${query}` : pathname;
    trackPageView(path);
  }, [pathname, searchParams]);

  return null;
}

/** Load GA only after the window is idle — keeps LCP free of the 180 KB gtag payload. */
export function Analytics() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return;
    let cancelled = false;
    const arm = () => {
      const run = () => {
        if (!cancelled) setReady(true);
      };
      // Wait for load, then idle (or 2.5s fallback) before injecting gtag.
      const start = () => {
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(run, { timeout: 3500 });
        } else {
          window.setTimeout(run, 2500);
        }
      };
      if (document.readyState === "complete") start();
      else window.addEventListener("load", start, { once: true });
    };
    arm();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!GA_MEASUREMENT_ID || !ready) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="lazyOnload"
      />
      <Script id="ga4-init" strategy="lazyOnload">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}', { send_page_view: false });
        `}
      </Script>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}
