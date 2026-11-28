import type { SiteKind } from "@/lib/site-url";

const KIND_HOST: Record<SiteKind, string> = {
  studio: "ebenezerdigital.com",
  info: "ebenezerdigital.info",
  journal: "journal.ebenezerdigital.info",
  news: "news.ebenezerdigital.info",
  store: "ebenezerdigital.store",
  products: "products.ebenezerdigital.com",
  tools: "tools.ebenezerdigital.com",
  ai: "ai.ebenezerdigital.com",
  saas: "saas.ebenezerdigital.com",
  discover: "discover.ebenezerdigital.com",
  network: "ebenezerdigital.net",
};

const HOST_ALIASES: Record<string, string> = {
  "www.ebenezerdigital.com": "ebenezerdigital.com",
  "www.ebenezerdigital.info": "ebenezerdigital.info",
  "www.journal.ebenezerdigital.info": "journal.ebenezerdigital.info",
  "www.news.ebenezerdigital.info": "news.ebenezerdigital.info",
  "www.ebenezerdigital.store": "ebenezerdigital.store",
  "ebenezer.store": "ebenezerdigital.store",
  "www.ebenezer.store": "ebenezerdigital.store",
  "deals.ebenezerdigital.com": "tools.ebenezerdigital.com",
  "www.ebenezerdigital.net": "ebenezerdigital.net",
  "www.products.ebenezerdigital.com": "products.ebenezerdigital.com",
  "www.tools.ebenezerdigital.com": "tools.ebenezerdigital.com",
  "www.ai.ebenezerdigital.com": "ai.ebenezerdigital.com",
  "www.saas.ebenezerdigital.com": "saas.ebenezerdigital.com",
  "www.discover.ebenezerdigital.com": "discover.ebenezerdigital.com",
};

export function canonicalHost(host: string): string {
  const h = host.toLowerCase().split(":")[0];
  return HOST_ALIASES[h] || h;
}

/** True when href is http(s) and not the current Ebenezer host. Relative, hash, tel, and mailto stay in-tab. */
export function isOutboundHref(href: string, kind: SiteKind): boolean {
  if (typeof href !== "string") return false;
  const raw = href.trim();
  if (!raw || raw.startsWith("#") || raw.startsWith("/") || raw.startsWith("?") || raw.startsWith("mailto:") || raw.startsWith("tel:")) {
    return false;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  return canonicalHost(url.host) !== KIND_HOST[kind];
}

export function outboundAnchorProps(
  href: string,
  kind: SiteKind
): { target?: "_blank"; rel?: "noopener noreferrer" } {
  if (!isOutboundHref(href, kind)) return {};
  return { target: "_blank", rel: "noopener noreferrer" };
}
