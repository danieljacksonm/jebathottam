import { NextResponse } from "next/server";
import { getPcProducts } from "@/lib/price-compare/data";
import { allStores } from "@/lib/price-compare/offers";
import { amazonForVisitor, aliexpressPortalsLink, toAffiliateLink } from "@/lib/affiliate-links";
import { trackEvent } from "@/lib/catalog/repository";
import { logGoClick } from "@/lib/go-click-log";
import type { StoreId } from "@/lib/price-compare/types";

export const dynamic = "force-dynamic";

/** Outbound "Buy" → Amazon geo tags; AliExpress via Portals; other stores via Cuelinks when approved (else original URL). */
export async function GET(req: Request, { params }: { params: { id: string; store: string } }) {
  const p = getPcProducts().find((x) => x.id === params.id);
  const link = p ? allStores(p)[params.store as StoreId] : undefined;
  if (!p || !link) return NextResponse.redirect(new URL("/prices", req.url));
  logGoClick(req, "prices", p.id, params.store);
  try {
    trackEvent({ type: "affiliate_click", productId: `pc:${p.id}`, offerId: `pc:${params.store}` });
  } catch {}
  // Amazon: India → amazon.in (ebenezerdigit-21); US/others → amazon.com (ebenezerdig04-20), exact-model search unless a US ASIN is known.
  // Browser-side region (timezone) cookie wins over headers: "intl" → amazon.com, "in" → amazon.in.
  const geo = (req.headers.get("cookie") || "").match(/(?:^|;\s*)ed_geo=(in|intl)\b/)?.[1];
  const h = geo ? { get: (n: string) => (n.toLowerCase() === "x-country" ? (geo === "in" ? "IN" : "US") : null) } : req.headers;
  const target =
    params.store === "amazon"
      ? amazonForVisitor(h, link.url, `${p.name} ${p.variant || ""}`.replace(/\s*\/\s*/g, " ").trim(), (link as { usAsin?: string }).usAsin)
      : params.store === "aliexpress"
        ? aliexpressPortalsLink(link.url)
        : await toAffiliateLink(link.url, { subId: "prices" });
  return NextResponse.redirect(target, 302);
}
