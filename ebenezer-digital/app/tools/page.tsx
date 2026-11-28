import Link from "next/link";
import { ArrowUpRight, Bot, Briefcase, Code, Megaphone, Palette, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getHighlightedTools, TOOLS } from "./data";
import { resolveToolImage } from "@/lib/affiliate/images";
import { AffiliateMedia } from "@/components/AffiliateMedia";
import { ToolsHeader } from "./ToolsHeader";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { NETWORK_URL, TOOLS_URL } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { toolsShellCopy, toolsShellFmt } from "@/lib/i18n/tools-shell";
import { SoftwareDirectory, domainFromUrl } from "./SoftwareDirectory";
import { SOFTWARE_GROUP_META, TOOL_CATEGORY_GROUPS, toolsInGroup } from "./software-groups";
import { AMAZON_TAG, VISIT_REL } from "./affiliate-links";
import "./_free/free-tools.css";

const GROUP_ICON: Record<string, LucideIcon> = { ai: Bot, business: Briefcase, development: Code, design: Palette, marketing: Megaphone };

const COMPARISONS = [
  { slug: "chatgpt-vs-claude", label: "ChatGPT vs Claude" },
  { slug: "cursor-vs-github-copilot", label: "Cursor vs GitHub Copilot" },
  { slug: "canva-vs-adobe-express", label: "Canva vs Adobe Express" },
  { slug: "zoho-invoice-vs-quickbooks", label: "Zoho Invoice vs QuickBooks" },
  { slug: "notion-vs-asana", label: "Notion vs Asana" },
];

export default function SoftwarePicksHome() {
  const locale = resolveRequestLocale();
  const copy = toolsShellCopy(locale);
  const catMeta: Record<string, { h1: string; blurb: string }> = {
    ai: { h1: (copy as any).catAiH1 || "AI tools", blurb: (copy as any).catAiBlurb || "" },
    business: { h1: (copy as any).catBizH1 || "Business software", blurb: (copy as any).catBizBlurb || "" },
    development: { h1: (copy as any).catDevH1 || "Hosting and developer tools", blurb: (copy as any).catDevBlurb || "" },
    design: { h1: (copy as any).catDesignH1 || "Design and website tools", blurb: (copy as any).catDesignBlurb || "" },
    marketing: { h1: (copy as any).catMktH1 || "Marketing tools", blurb: (copy as any).catMktBlurb || "" },
  };
  const prefix = locale && locale !== "en" ? `/${locale}` : "";

  const highlighted = getHighlightedTools().slice(0, 6);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Ebenezer Software Picks",
      url: `${TOOLS_URL}/`,
      publisher: { "@type": "Organization", name: "Ebenezer Digital", url: "https://ebenezerdigital.com" },
      potentialAction: { "@type": "SearchAction", target: `${TOOLS_URL}/?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Software picks and reviews",
      url: `${TOOLS_URL}/`,
      hasPart: TOOL_CATEGORY_GROUPS.map((g) => ({ "@type": "CollectionPage", name: SOFTWARE_GROUP_META[g.id].h1, url: `${TOOLS_URL}/category/${g.id}` })),
    },
  ];
  return (
    <div className="ft th" data-theme="light" lang={locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ToolsHeader />

      <section className="th-hero">
        <div className="ft-wrap">
          <h1>{copy.heroH1}</h1>
          <p className="th-lead">
            {toolsShellFmt(copy.heroLead, { n: TOOLS.length })}
          </p>
          <form className="th-search" action="/" method="get" role="search">
            <Search width={20} height={20} strokeWidth={1.75} aria-hidden="true" />
            <input type="search" name="q" placeholder={copy.searchPh} aria-label={copy.searchAria} autoComplete="off" />
            <button type="submit" className="ft-btn primary">{copy.searchBtn}</button>
          </form>
          <p className="th-quick">
            <span>{copy.popular}</span>
            <Link href="/chatgpt">ChatGPT</Link>
            <Link href="/canva">Canva</Link>
            <Link href="/zoho-invoice">Zoho Invoice</Link>
            <Link href="/hostinger">Hostinger</Link>
            <Link href="/wati">WATI</Link>
          </p>
        </div>
      </section>

      <main className="ft-wrap th-main">
        <section className="ft-sec" aria-labelledby="cats-h" id="categories">
          <div className="ft-sechead"><h2 id="cats-h">{copy.browseCats}</h2><Link href="#all">{toolsShellFmt(copy.allProducts, { n: TOOLS.length })}</Link></div>
          <div className="th-cats">
            {TOOL_CATEGORY_GROUPS.map((g) => {
              const I = GROUP_ICON[g.id] || Briefcase;
              return (
                <Link key={g.id} href={`/category/${g.id}`} className="th-cat">
                  <span className="ic"><I width={20} height={20} strokeWidth={1.75} aria-hidden="true" /></span>
                  <span className="tx">
                    <b>{(catMeta[g.id]?.h1) || SOFTWARE_GROUP_META[g.id].h1}</b>
                    <span>{(catMeta[g.id]?.blurb) || SOFTWARE_GROUP_META[g.id].blurb}</span>
                  </span>
                  <small>{toolsInGroup(g.id).length}</small>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="ft-sec th-software" aria-labelledby="pick-h">
          <div className="ft-sechead">
            <div>
              <h2 id="pick-h">{copy.editorsPicks}</h2>
              <p className="ft-muted">{copy.editorsNote} <Link href={`${prefix}/methodology`}>{copy.howWeReview}</Link></p>
            </div>
          </div>
          <div className="th-picks">
            {highlighted.map((t) => (
              <Link key={t.id} href={`/${t.id}`} className="th-pick">
                <AffiliateMedia image={resolveToolImage({ name: t.name, logoImg: t.logoImg, domain: t.domain || domainFromUrl(t.url) })} size="thumb" />
                <span className="tx">
                  <small>{t.badge || "Editor pick"}</small>
                  <b>{t.name}</b>
                  <span>{t.tagline}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="ft-sec" aria-labelledby="cmp-h">
          <div className="ft-sechead"><h2 id="cmp-h">{copy.headToHead}</h2><Link href="/compare">{copy.compareAny}</Link></div>
          <ul className="sw-cmp">
            {COMPARISONS.map((c) => (
              <li key={c.slug}><Link href={`/compare/${c.slug}`}>{c.label}</Link></li>
            ))}
            <li><Link href="/guides">{copy.buyingGuides}</Link></li>
          </ul>
        </section>

        <section className="ft-sec th-software" aria-labelledby="sw-h" id="all">
          <div className="ft-sechead">
            <div>
              <h2 id="sw-h">{copy.allSoftwareH2}</h2>
              <p className="ft-muted">Filter by group or search. &ldquo;Visit&rdquo; opens the official site; some are affiliate links.</p>
            </div>
          </div>
          <SoftwareDirectory />
        </section>

        <section className="ft-sec th-partners" aria-labelledby="partner-tools-heading">
          <div>
            <h2 id="partner-tools-heading">{copy.partnerLinks}</h2>
            <p className="ft-muted">{copy.partnerNote}</p>
            <div className="th-partner-grid">
              <article className="th-partner">
                <p className="th-partner-k">WATI</p>
                <p className="th-partner-n">WhatsApp Business API platform</p>
                <a href="https://affiliates.wati.io/9fv871plw9du" target="_blank" rel={VISIT_REL} className="ft-btn sm">Try WATI</a>
              </article>
              <article className="th-partner">
                <p className="th-partner-k">Amazon.in</p>
                <p className="th-partner-n">Laptops, software and accessories</p>
                <a href={`https://www.amazon.in/?tag=${AMAZON_TAG}`} target="_blank" rel={VISIT_REL} className="ft-btn sm">Shop on Amazon.in</a>
              </article>
              <article className="th-partner">
                <p className="th-partner-k">Razorpay</p>
                <p className="th-partner-n">Accept UPI, card and net-banking payments online</p>
                <a href="https://rzp.io/rzp/xXtjt4M" target="_blank" rel={VISIT_REL} className="ft-btn sm">Sign up for Razorpay</a>
              </article>
              <article className="th-partner">
                <p className="th-partner-k">RazorpayX</p>
                <p className="th-partner-n">Business banking, payouts and payroll</p>
                <a href="https://rzp.io/rzp/0LNulPQ" target="_blank" rel={VISIT_REL} className="ft-btn sm">Sign up for RazorpayX</a>
              </article>
            </div>
          </div>
        </section>

        <section className="ft-sec">
          <div className="ft-band">
            <div>
              <h2>{copy.lookingFree}</h2>
              <p className="ft-muted">{copy.lookingFreeNote}</p>
            </div>
            <a href={NETWORK_URL} className="ft-btn">{copy.openFree} <ArrowUpRight width={16} height={16} aria-hidden="true" /></a>
          </div>
        </section>

        <footer className="th-disclosure">
          <p>
            Some links on Ebenezer Software Picks are affiliate links: if you buy, we may earn a commission at no extra cost
            to you. It does not change our reviews. Ratings are editorial, not user reviews. <Link href="/affiliate-disclosure">Affiliate disclosure</Link>.
          </p>
          <SiteLegalLinks className="th-legal" linkClassName="" />
        </footer>
      </main>
    </div>
  );
}
