import type { Metadata } from "next";
import { NETWORK_URL } from "@/lib/site-url";
import { X_HANDLE } from "@/lib/social-profiles";

export const NET_BRAND = "Ebenezer Free Tools";

/** Absolute public URL on ebenezerdigital.net for a public path ("/", "/tools", "/tools/{slug}", "/{category}"). */
export const netUrl = (path: string) => `${NETWORK_URL}${path === "/" ? "" : path}`;

/** Metadata for free-tool pages on ebenezerdigital.net (self-canonical, English only). */
export function netMetadata({ title, description, path, keywords }: { title: string; description: string; path: string; keywords?: string[] }): Metadata {
  const url = netUrl(path);
  const full = title.includes(NET_BRAND) ? title : `${title} | ${NET_BRAND}`;
  return {
    metadataBase: new URL(NETWORK_URL),
    title: { absolute: full },
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: url, languages: { en: url, "x-default": url } },
    robots: { index: true, follow: true },
    openGraph: {
      title: full,
      description,
      url,
      siteName: NET_BRAND,
      type: "website",
      locale: "en_IN",
      images: [{ url: `${NETWORK_URL}/og-image.jpg`, width: 1200, height: 630, alt: NET_BRAND }],
    },
    twitter: { card: "summary_large_image", site: X_HANDLE, title: full, description, images: [`${NETWORK_URL}/og-image.jpg`] },
  };
}
