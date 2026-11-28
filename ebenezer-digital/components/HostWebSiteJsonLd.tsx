import type { SiteKind } from "@/lib/site-url";

/**
 * Superseded by RootJsonLd (root layout), which now emits Organization + WebSite on every
 * host. Kept as a no-op so existing section layouts that import it do not emit duplicates.
 */
export function HostWebSiteJsonLd(_props: { kind?: SiteKind } = {}) {
  return null;
}
