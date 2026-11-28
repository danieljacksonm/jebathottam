import { loadCatalogStore } from "./repository";
import type { Offer } from "@/app/catalog/types";

export const AMAZON_TAG = "ebenezerdigit-21";

export function amazonDpUrl(asin: string): string {
  return `https://www.amazon.in/dp/${encodeURIComponent(asin)}?tag=${AMAZON_TAG}`;
}

/** Exact product page when we have an ASIN; otherwise the stored (search) link as fallback. */
export function resolveOutboundUrl(offer: Offer): string {
  if (offer.asin && /^[A-Z0-9]{10}$/.test(offer.asin)) return amazonDpUrl(offer.asin);
  return offer.affiliateUrl || offer.url;
}

export function buildAffiliateRedirectPath(offerId: string): string {
  return `/go/${encodeURIComponent(offerId)}`;
}

export function findOffer(offerId: string): Offer | undefined {
  return loadCatalogStore().offers.find((o) => o.id === offerId);
}

export function discloseAffiliate(): string {
  return "As an Amazon Associate we earn from qualifying purchases. Some other links on Ebenezer Products are affiliate links too; if you buy through them, we may earn a commission at no extra cost to you.";
}

export function merchantLabel(merchantId: string): string {
  return loadCatalogStore().merchants.find((m) => m.id === merchantId)?.name ?? merchantId;
}
