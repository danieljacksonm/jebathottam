import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { TOOLS_URL } from "@/lib/site-url";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { ALL_FREE_TOOLS } from "../tools/_free/registry-net";
import { CATEGORY_META, POPULAR_SLUGS, NEW_SLUGS } from "../tools/_free/categories";
import { CategoryIcon, ToolCard } from "../tools/_free/icons";
import { FreeHeader } from "../tools/_free/FreeHeader";
import { netMetadata, netUrl } from "../tools/_free/net-meta";
import { getNx } from "@/lib/network/i18n-server";
import "../tools/_free/free-tools.css";

const ALL = ALL_FREE_TOOLS;
const pick = (slugs: string[]) => slugs.map((s) => ALL.find((t) => t.slug === s)).filter(Boolean) as typeof ALL;

export const metadata = netMetadata({
  title: "Free Online Tools — PDF, Image, GST, EMI, QR & Developer Tools | Ebenezer Free Tools",
  description: `${ALL.length} free tools in your browser: compress images, merge PDFs, GST and EMI calculators, invoices, QR codes, JSON and SEO tools. No sign-up, nothing uploaded.`,
  path: "/",
});

export default function NetFreeHome() {
  const { t } = getNx();
  const popular = pick(POPULAR_SLUGS);
  const fresh = pick(NEW_SLUGS);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Ebenezer Free Tools",
      url: netUrl("/"),
      publisher: { "@type": "Organization", name: "Ebenezer Digital", url: "https://ebenezerdigital.com" },
      potentialAction: { "@type": "SearchAction", target: `${netUrl("/tools")}?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Free online tools",
      url: netUrl("/"),
      hasPart: CATEGORY_META.map((m) => ({ "@type": "CollectionPage", name: m.label, url: netUrl(`/${m.slug}`) })),
    },
  ];
  return (
    <div className="ft th" data-theme="light">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <FreeHeader />

      <section className="th-hero">
        <div className="ft-wrap">
          <h1>{t("Free online tools for everyday work")}</h1>
          <p className="th-lead">
            {t("Compress images, merge PDFs, work out GST and EMI, make invoices and QR codes, format JSON. {n} tools that run in your browser, with nothing to install and no sign-up.", { n: ALL.length })}
          </p>
          <form className="th-search" action="/tools" method="get" role="search">
            <Search width={20} height={20} strokeWidth={1.75} aria-hidden="true" />
            <input type="search" name="q" placeholder={t("Search tools: compress PDF, GST, QR")} aria-label={t("Search free tools")} autoComplete="off" />
            <button type="submit" className="ft-btn primary">{t("Search")}</button>
          </form>
          <p className="th-quick">
            <span>{t("Popular:")}</span>
            <Link href="/tools/image-compressor">{t("Compress image")}</Link>
            <Link href="/tools/pdf-merge">{t("Merge PDF")}</Link>
            <Link href="/tools/gst-calculator">{t("GST calculator")}</Link>
            <Link href="/tools/income-tax-calculator">{t("Income tax")}</Link>
            <Link href="/tools/invoice-generator">{t("GST invoice")}</Link>
          </p>
        </div>
      </section>

      <main className="ft-wrap th-main">
        <section className="ft-sec" aria-labelledby="cats-h">
          <div className="ft-sechead"><h2 id="cats-h">{t("Browse by category")}</h2><Link href="/tools">{t("All {n} tools →", { n: ALL.length })}</Link></div>
          <div className="th-cats">
            {CATEGORY_META.map((m) => (
              <Link key={m.slug} href={`/${m.slug}`} className="th-cat">
                <span className="ic"><CategoryIcon category={m.category} size={20} /></span>
                <span className="tx">
                  <b>{t(m.label)}</b>
                  <span>{t(m.blurb)}</span>
                </span>
                <small>{ALL.filter((t) => t.category === m.category).length}</small>
              </Link>
            ))}
          </div>
        </section>

        <section className="ft-sec" aria-labelledby="pop-h">
          <div className="ft-sechead"><h2 id="pop-h">{t("Most used")}</h2></div>
          <div className="ft-cards">{popular.map((t) => <ToolCard key={t.slug} t={t} />)}</div>
        </section>

        <section className="ft-sec" aria-labelledby="new-h">
          <div className="ft-sechead"><h2 id="new-h">{t("Recently added")}</h2></div>
          <div className="ft-cards">{fresh.map((t) => <ToolCard key={t.slug} t={t} />)}</div>
        </section>

        <section className="ft-sec" aria-labelledby="why-h">
          <div className="ft-sechead"><h2 id="why-h">{t("How these tools work")}</h2></div>
          <ul className="ft-why">
            <li><b>{t("Your files stay with you")}</b><span>{t("Images, PDFs and text are processed in your browser. Nothing is uploaded or stored.")}</span></li>
            <li><b>{t("Free, no account")}</b><span>{t("No sign-up, no watermark and no daily limit on any tool.")}</span></li>
            <li><b>{t("Built for India")}</b><span>{t("GST, income tax, EPF, PPF, UPI QR, IFSC and Tamil typing follow Indian rules and formats.")}</span></li>
          </ul>
        </section>

        <section className="ft-sec">
          <div className="ft-band">
            <div>
              <h2>{t("Need paid software instead?")}</h2>
              <p className="ft-muted">{t("Our software picks compare ChatGPT, Canva, Zoho, HubSpot, hosting and more, with honest pros and cons.")}</p>
            </div>
            <a href={TOOLS_URL} className="ft-btn">{t("See software picks")} <ArrowUpRight width={16} height={16} aria-hidden="true" /></a>
          </div>
        </section>

        <footer className="th-disclosure">
          <p>
            Ebenezer Free Tools is run by Ebenezer Digital Services, Madurai, India. Some tool pages show a clearly labelled
            partner link; it never changes how a tool works. Read our <Link href="/guides">guides</Link> and <Link href="/developers">developer notes</Link>.
          </p>
          <SiteLegalLinks className="th-legal" linkClassName="" />
        </footer>
      </main>
    </div>
  );
}
