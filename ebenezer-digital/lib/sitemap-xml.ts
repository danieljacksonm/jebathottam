import type { MetadataRoute } from "next";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

type Entry = MetadataRoute.Sitemap[number];

function safeIsoDate(value: Date | string | number | undefined): string | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Build GSC-safe urlset with xhtml hreflang cluster.
 * Prefer explicit alternates.languages.en / x-default when present so locale
 * sitemaps can keep <loc> on /ta|/hi while en + x-default stay unprefixed English.
 * Fall back to self-referencing <loc> only when en is missing (English chunks).
 */
export function buildUrlsetXml(entries: Entry[]): string {
  const urls = entries
    .filter((entry) => typeof entry.url === "string" && entry.url.length > 0)
    .map((entry) => {
    const loc = escapeXml(entry.url);
    const langs = entry.alternates?.languages;
    const en =
      typeof langs?.en === "string" && langs.en.length > 0 ? langs.en : entry.url;
    const xDefault =
      typeof langs?.["x-default"] === "string" && langs["x-default"].length > 0
        ? langs["x-default"]
        : en;

    const extraLocales = langs
      ? (Object.entries(langs).filter(
          (pair): pair is [string, string] =>
            pair[0] !== "en" &&
            pair[0] !== "x-default" &&
            typeof pair[1] === "string" &&
            pair[1].length > 0
        ) as [string, string][])
      : [];

    const links = [
      `<xhtml:link rel="alternate" hreflang="en" href="${escapeXml(en)}" />`,
      ...extraLocales.map(
        ([code, href]) =>
          `<xhtml:link rel="alternate" hreflang="${escapeXml(code)}" href="${escapeXml(href)}" />`
      ),
      `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(xDefault)}" />`,
    ];

    const iso = safeIsoDate(entry.lastModified);
    const lastmod = iso ? `<lastmod>${iso}</lastmod>` : "";
    const changefreq = entry.changeFrequency
      ? `<changefreq>${entry.changeFrequency}</changefreq>`
      : "";
    const priority =
      typeof entry.priority === "number" ? `<priority>${entry.priority}</priority>` : "";

    return `<url>
<loc>${loc}</loc>
${links.join("\n")}
${lastmod}
${changefreq}
${priority}
</url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

export function buildSitemapIndexXml(locs: string[]): string {
  const body = locs
    .map(
      (loc) => `<sitemap>
<loc>${escapeXml(loc)}</loc>
<lastmod>${new Date().toISOString()}</lastmod>
</sitemap>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>
`;
}

export const SITEMAP_CHUNK_SIZE = 900;

/** Valid empty urlset — use instead of 404/500 so Search Console can fetch. */
export const EMPTY_URLSET_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>
`;

export function xmlSitemapHeaders(cacheControl: string): Record<string, string> {
  return {
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": cacheControl,
  };
}
