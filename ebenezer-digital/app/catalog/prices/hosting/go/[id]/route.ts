import { NextResponse } from "next/server";
import { hostingUrl } from "@/lib/price-compare/hosting";
import { toAffiliateLink } from "@/lib/affiliate-links";
import { trackEvent } from "@/lib/catalog/repository";

export const dynamic = "force-dynamic";

/** Outbound domain/hosting link → Cuelinks for live hosts (BigRock, Bluehost, Domain.com); GoDaddy / Hostinger stay plain. */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const url = hostingUrl(params.id);
  if (!url) return NextResponse.redirect(new URL("/prices/hosting", req.url));
  try {
    trackEvent({ type: "affiliate_click", productId: `host:${params.id}`, offerId: `host:${params.id.split("-")[0]}` });
  } catch {}
  return NextResponse.redirect(await toAffiliateLink(url, { subId: "hosting" }), 302);
}
