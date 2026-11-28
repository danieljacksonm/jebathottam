/**
 * Official Amazon Creators API client (successor of PA-API 5, which Amazon retired on 15 May 2026).
 * Only used when credentials exist in .env — nothing here scrapes Amazon.
 *
 *   AMAZON_CREATORS_CREDENTIAL_ID      Associates Central → Tools → Creators API → Create credential
 *   AMAZON_CREATORS_CREDENTIAL_SECRET
 *   AMAZON_CREATORS_TOKEN_URL          token endpoint for your credential version (see Amazon "Using cURL" → Regional endpoints)
 *   AMAZON_CREATORS_MARKETPLACE        default www.amazon.in
 */
export type ApiItem = {
  asin: string;
  title: string;
  brand?: string;
  image?: string;
  url: string;
  features: string[];
  price?: number;
  available: boolean;
};

let token: { value: string; exp: number } | null = null;

export function creatorsApiConfigured(): boolean {
  return Boolean(
    process.env.AMAZON_CREATORS_CREDENTIAL_ID &&
      process.env.AMAZON_CREATORS_CREDENTIAL_SECRET &&
      process.env.AMAZON_CREATORS_TOKEN_URL
  );
}

const MARKET = () => process.env.AMAZON_CREATORS_MARKETPLACE || "www.amazon.in";
const BASE = "https://creatorsapi.amazon/catalog/v1";
const RESOURCES = [
  "itemInfo.title",
  "itemInfo.byLineInfo",
  "itemInfo.features",
  "images.primary.large",
  "offersV2.listings.price",
  "offersV2.listings.availability",
];

async function getToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const r = await fetch(process.env.AMAZON_CREATORS_TOKEN_URL!, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: process.env.AMAZON_CREATORS_CREDENTIAL_ID,
      client_secret: process.env.AMAZON_CREATORS_CREDENTIAL_SECRET,
      scope: "creatorsapi::default",
    }),
  });
  if (!r.ok) throw new Error(`creators token HTTP ${r.status}`);
  const j = (await r.json()) as { access_token: string; expires_in?: number };
  token = { value: j.access_token, exp: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return token.value;
}

async function call(op: "searchItems" | "getItems", body: Record<string, unknown>) {
  const r = await fetch(`${BASE}/${op}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await getToken()}`,
      "Content-Type": "application/json",
      "x-marketplace": MARKET(),
    },
    body: JSON.stringify({ ...body, marketplace: MARKET(), resources: RESOURCES }),
  });
  if (!r.ok) throw new Error(`creators ${op} HTTP ${r.status}`);
  return (await r.json()) as any;
}

function mapItem(it: any): ApiItem {
  const listing = it?.offersV2?.listings?.[0];
  const amount = listing?.price?.money?.amount ?? listing?.price?.amount;
  return {
    asin: it.asin,
    title: it?.itemInfo?.title?.displayValue ?? "",
    brand: it?.itemInfo?.byLineInfo?.brand?.displayValue,
    image: it?.images?.primary?.large?.url,
    url: it.detailPageURL,
    features: it?.itemInfo?.features?.displayValues ?? [],
    price: typeof amount === "number" ? amount : undefined,
    available: !listing?.availability?.type || !/OUT_?OF_?STOCK|UNAVAILABLE/i.test(listing.availability.type),
  };
}

export async function searchItems(keywords: string, partnerTag: string, count = 5): Promise<ApiItem[]> {
  const j = await call("searchItems", { keywords, partnerTag, itemCount: count });
  return (j?.searchResult?.items ?? j?.itemsResult?.items ?? []).map(mapItem);
}

/** Validity check via the API (max 10 ASINs per call). Missing ASINs = no longer offered. */
export async function getItems(asins: string[], partnerTag: string): Promise<ApiItem[]> {
  const j = await call("getItems", { itemIds: asins.slice(0, 10), partnerTag });
  return (j?.itemsResult?.items ?? []).map(mapItem);
}
