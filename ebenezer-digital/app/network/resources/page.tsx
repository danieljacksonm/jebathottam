import Link from "next/link";
import type { Metadata } from "next";
import { JOURNAL_URL, TOOLS_URL, AI_URL } from "@/lib/site-url";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { tx } from "@/lib/network/i18n";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/resources",
    title: t("Resources"),
    description: t("Curated AI, development, SEO and productivity resources."),
  });
}

const RESOURCES = [
  {
    category: tx("AI"),
    items: [
      { title: tx("Ask Ebenezer AI"), href: AI_URL, external: true, note: tx("Companion assistant for explanations and planning.") },
      { title: tx("AI Prompt Generator"), href: "/network/tools/ai-prompt-generator", note: tx("Structure clearer prompts.") },
      { title: tx("Compare AI coding tools"), href: `${TOOLS_URL}/compare?ids=github-copilot,cursor`, external: true, note: tx("Affiliate discovery directory.") },
    ],
  },
  {
    category: tx("Development"),
    items: [
      { title: tx("Developer Hub"), href: "/network/developers", note: tx("All developer utilities.") },
      { title: tx("JSON Formatter"), href: "/network/tools/json-formatter", note: tx("Everyday API debugging.") },
      { title: tx("JWT Decoder"), href: "/network/tools/jwt-decoder", note: tx("Inspect tokens locally.") },
    ],
  },
  {
    category: tx("SEO"),
    items: [
      { title: tx("Meta Tag Generator"), href: "/network/tools/meta-tag-generator", note: tx("Titles, descriptions, OG basics.") },
      { title: tx("Robots.txt Generator"), href: "/network/tools/robots-txt-generator", note: tx("Crawl rules + sitemap line.") },
      { title: tx("SEO guides"), href: "/network/guides", note: tx("Practical how-tos.") },
    ],
  },
  {
    category: tx("Business"),
    items: [
      { title: tx("GST Calculator"), href: "/network/tools/gst-calculator", note: tx("India GST math helper.") },
      { title: tx("QR Code Generator"), href: "/network/tools/qr-code-generator", note: tx("Links and text to PNG.") },
      { title: tx("Ebenezer Journal"), href: JOURNAL_URL, external: true, note: tx("Longer educational articles.") },
    ],
  },
];

export default function ResourcesPage() {
  const { t, href } = getNx();
  return (
    <div className="nx-page py-10">
      <h1 className="text-3xl font-bold tracking-tight">{t("Resources")}</h1>
      <p className="mt-2 max-w-2xl text-[var(--nx-muted)]">
        {t("Useful starting points — not affiliate spam. External links are labeled by purpose.")}
      </p>
      <div className="mt-10 space-y-10">
        {RESOURCES.map((block) => (
          <section key={block.category}>
            <h2 className="text-xl font-bold">{t(block.category)}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {block.items.map((item) =>
                item.external ? (
                  <a
                    key={item.title}
                    href={item.href}
                    className="nx-card p-4 block no-underline text-inherit"
                    {...outboundAnchorProps(item.href, "network")}
                  >
                    <p className="font-semibold">{t(item.title)} ↗</p>
                    <p className="mt-1 text-sm text-[var(--nx-muted)]">{t(item.note)}</p>
                  </a>
                ) : (
                  <Link key={item.title} href={href(item.href)} className="nx-card p-4 block no-underline text-inherit">
                    <p className="font-semibold">{t(item.title)}</p>
                    <p className="mt-1 text-sm text-[var(--nx-muted)]">{t(item.note)}</p>
                  </Link>
                )
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
