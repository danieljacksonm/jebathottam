import { NextResponse } from "next/server";
import { AMAZON_TAG, amazonForVisitor, toAffiliateLink } from "@/lib/affiliate-links";
import { searchLabel, searchSlug } from "@/lib/catalog/world-search";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["amazon", "flipkart", "croma", "tatacliq", "vijaysales", "shopsy"]);

function storeUrl(store: string, label: string): string {
  const q = encodeURIComponent(label);
  if (store === "amazon") return `https://www.amazon.in/s?k=${q}&tag=${AMAZON_TAG}`;
  if (store === "flipkart") return `https://www.flipkart.com/search?q=${q}`;
  if (store === "croma") return `https://www.croma.com/searchB?q=${q}%3Arelevance`;
  if (store === "tatacliq") return `https://www.tatacliq.com/search/?searchCategory=all&text=${q}`;
  if (store === "vijaysales") return `https://www.vijaysales.com/search-listing?q=${q}`;
  if (store === "shopsy") return `https://www.shopsy.in/search?q=${q}`;
  return "";
}

type Params = { params: { store: string } };

export async function GET(req: Request, { params }: Params) {
  const store = params.store;
  const slug = searchSlug(new URL(req.url).searchParams.get("q") || "");
  if (!ALLOWED.has(store) || !slug) return NextResponse.redirect(new URL("/", req.url));
  const label = searchLabel(slug);
  const raw = storeUrl(store, label);
  const target = store === "amazon"
    ? amazonForVisitor(req.headers, raw, label)
    : await toAffiliateLink(raw, { subId: "world-search" });
  return NextResponse.redirect(target, 302);
}
