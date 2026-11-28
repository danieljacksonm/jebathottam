/**
 * Affiliate programmes still waiting on approval / keys.
 * Flip the matching env flag to 1 once Daniel confirms approval — do not invent credentials.
 *
 * AliExpress Portals: APPROVED (use ALIEXPRESS_AFF_SHORT_KEY from Portals deep-link tool).
 * Cuelinks: APPROVED (14 Oct 2026) — live merchants wrapped automatically (see CUELINKS_LIVE_HOSTS in lib/affiliate-links.ts).
 * Flipkart / Amazon / Myntra via EarnKaro: not used. EARNKARO_API_TOKEN is empty; referral links open a join page, not the product.
 * Flipkart via Cuelinks: NOT LIVE for our account — plain links until Cuelinks lists it LIVE.
 */
export type AffiliateProviderStatus = {
  id: "amazon" | "aliexpress" | "cuelinks" | "flipkart" | "earnkaro";
  label: string;
  status: "live" | "pending" | "configured";
  note: string;
};

export function affiliateProviderStatus(): AffiliateProviderStatus[] {
  const portalsKey = Boolean((process.env.ALIEXPRESS_AFF_SHORT_KEY || "").trim());
  const cuelinksOk = process.env.CUELINKS_DISABLED !== "1" && Boolean((process.env.NEXT_PUBLIC_CUELINKS_CID || "").trim());
  const earnKaroToken = Boolean((process.env.EARNKARO_API_TOKEN || "").trim());
  return [
    { id: "amazon", label: "Amazon Associates", status: "live", note: "IN tag ebenezerdigit-21, US tag ebenezerdig04-20 (CF-IPCountry)." },
    {
      id: "aliexpress",
      label: "AliExpress Portals",
      status: portalsKey ? "live" : "configured",
      note: portalsKey
        ? "Portals deep-link wrap active."
        : "Approved; add ALIEXPRESS_AFF_SHORT_KEY (and optional ALIEXPRESS_TRACKING_ID) to .env — links still open AliExpress without it.",
    },
    {
      id: "cuelinks",
      label: "Cuelinks",
      status: cuelinksOk ? "live" : "pending",
      note: cuelinksOk
        ? "Live for Tata CLiQ, Vijay Sales, boAt, Noise, Shopsy, realme, Bluehost, Domain.com, upGrad, OPPO India, Lenovo India, ASUS, BigRock and Coursera. Not live: Croma, Flipkart, Reliance Digital, Samsung India, Myntra, Amazon India, Hostinger, HostGator, HP, Dell, GoDaddy."
        : "Off (CUELINKS_DISABLED=1 or channel id missing).",
    },
    {
      id: "flipkart",
      label: "Flipkart (via Cuelinks)",
      status: "pending",
      note: "Not LIVE on Cuelinks for this account. Links stay plain until Cuelinks lists Flipkart as LIVE.",
    },
    {
      id: "earnkaro",
      label: "EarnKaro",
      status: earnKaroToken ? "configured" : "pending",
      note: earnKaroToken
        ? "API token present — use only after a successful convert test for Flipkart/Amazon/Myntra."
        : "EARNKARO_API_TOKEN is empty. Referral ID alone opens EarnKaro's join page, not merchant product pages, so product links are not wrapped.",
    },
  ];
}
