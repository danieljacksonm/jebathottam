import Link from "next/link";
import { TOOLS_URL } from "@/lib/site-url";
import { ThemeShell } from "../../tools/_free/ThemeShell";
import { Directory } from "../../tools/_free/Directory";
import { ALL_FREE_TOOLS } from "../../tools/_free/registry-net";
import { netMetadata, netUrl } from "../../tools/_free/net-meta";
import { getNx } from "@/lib/network/i18n-server";
import "../../tools/_free/free-tools.css";

const N = ALL_FREE_TOOLS.length;

export function generateMetadata() {
  const { t } = getNx();
  return netMetadata({
    title: "All Free Online Tools — Image, PDF, QR, GST, EMI & Text Tools",
    description: t("{n} tools for images, PDFs, invoices, GST, EMI, code and everyday text work. They run in your browser, so your files stay on your device. No sign-up, no watermark.", { n: N }),
    path: "/tools",
  });
}

export default function NetAllTools() {
  const { t, locale, href } = getNx();
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: t("All free online tools"),
      url: netUrl("/tools"),
      itemListElement: ALL_FREE_TOOLS.map((tool, i) => ({ "@type": "ListItem", position: i + 1, url: netUrl(`/tools/${tool.slug}`), name: t(tool.name) })),
    },
  ];
  const prefix = locale && locale !== "en" ? `/${locale}` : "";
  return (
    <ThemeShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="ft-wrap" lang={locale}>
        <nav className="ft-crumbs" aria-label="Breadcrumb"><span><Link href={prefix || "/"}>{t("Free tools")}</Link> / {t("All tools")}</span></nav>
        <header className="ft-hero">
          <h1>{t("All free online tools")}</h1>
          <p>{t("{n} tools for images, PDFs, invoices, GST, EMI, code and everyday text work. They run in your browser, so your files stay on your device. No sign-up, no watermark.", { n: N })}</p>
        </header>
        <Directory />
        <section className="ft-sec ft-faq">
          <h2>{t("Questions")}</h2>
          <details open><summary>{t("Are these tools really free?")}</summary><p>{t("Yes. Every tool is free with no watermark, no account and no daily limit.")}</p></details>
          <details><summary>{t("Do you upload my files?")}</summary><p>{t("No. Images, PDFs and text are processed with JavaScript inside your browser, so they stay on your device.")}</p></details>
          <details><summary>{t("Looking for software reviews instead?")}</summary><p>{t("See our software picks with honest reviews and comparisons of business software.")} <a href={TOOLS_URL}>{t("software picks")}</a>.</p></details>
        </section>
      </main>
    </ThemeShell>
  );
}
