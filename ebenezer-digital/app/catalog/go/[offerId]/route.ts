import { NextResponse } from "next/server";
import { findOffer, resolveOutboundUrl } from "@/lib/catalog/affiliate";
import { trackEvent } from "@/lib/catalog/repository";
import { amazonForVisitor, toAffiliateLink } from "@/lib/affiliate-links";
import { getProductById } from "@/lib/catalog/query";
import { logGoClick } from "@/lib/go-click-log";

type Params = { params: { offerId: string } };

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: Params) {
  const offer = findOffer(params.offerId);
  if (!offer) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  trackEvent({
    type: "affiliate_click",
    productId: offer.productId,
    offerId: offer.id,
  });
  logGoClick(req, "catalog", offer.id);
  // Amazon keeps tag=ebenezerdigit-21; Flipkart/Myntra/Ajio/etc. go through Cuelinks (falls back to original).
  const raw = resolveOutboundUrl(offer);
  let target: string;
  if (/^https:\/\/(www\.)?amazon\.in\//.test(raw)) {
    // Geo: India → amazon.in (ebenezerdigit-21); US/others → amazon.com search for the exact model (ebenezerdig04-20).
    const p = getProductById(offer.productId);
    target = amazonForVisitor(req.headers, raw, p ? p.name : "");
  } else target = await toAffiliateLink(raw, { subId: "catalog" });
  return NextResponse.redirect(target, 302);
}
