import Script from "next/script";

/**
 * Optional GA4 + Meta Pixel. Renders nothing unless an ID is set in the server environment.
 * IDs are read at request time (not inlined at build), so adding them to .env and restarting
 * the app is enough — no rebuild.
 *   GA4:        GA_MEASUREMENT_ID  (or NEXT_PUBLIC_GA_ID)      e.g. G-XXXXXXXXXX
 *   Meta Pixel: META_PIXEL_ID      (or NEXT_PUBLIC_META_PIXEL_ID)  digits only
 */
function readEnv(...names: string[]): string {
  const env = process.env as Record<string, string | undefined>;
  for (const n of names) {
    const v = env[n]?.trim();
    if (v) return v;
  }
  return "";
}

export function TrackingScripts() {
  const gaRaw = readEnv("GA_MEASUREMENT_ID", "NEXT_PUBLIC_GA_ID");
  const pixelRaw = readEnv("META_PIXEL_ID", "NEXT_PUBLIC_META_PIXEL_ID");
  const gaId = /^G-[A-Z0-9]{4,20}$/.test(gaRaw) ? gaRaw : "";
  const pixelId = /^\d{8,20}$/.test(pixelRaw) ? pixelRaw : "";
  if (!gaId && !pixelId) return null;

  return (
    <>
      {gaId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga4-runtime-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      ) : null}
      {pixelId ? (
        <>
          <Script id="meta-pixel-init" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`}
          </Script>
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`} />
          </noscript>
        </>
      ) : null}
    </>
  );
}
