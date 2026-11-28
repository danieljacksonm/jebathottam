import { headers } from "next/headers";
import { CANONICAL_URLS } from "@/lib/ecosystem-urls";
import { sitemapForKind } from "@/lib/site-sitemaps";
import { filterSitemapEntries } from "@/lib/seo/sitemap-policy";
import { originForKind, requestHostFromHeaders, siteKindFromHost, type SiteKind } from "@/lib/site-url";

export const dynamic = "force-dynamic";

/** Plain-language facts per host, for AI answer engines (no marketing fluff, no invented claims). */
const FACTS: Record<SiteKind, { name: string; summary: string[] }> = {
  studio: {
    name: "Ebenezer Digital Services",
    summary: [
      "Ebenezer Digital Services is a digital services studio based in Madurai, Tamil Nadu, India.",
      "Services: website design and development, e-commerce stores, business automation, data entry, virtual assistance, travel booking support and digital support for small businesses in India and worldwide.",
      "Pages: /services (all services), /work and /portfolio (past projects), /process (how projects run), /why (about the company), /contact (enquiries), /insights (articles).",
    ],
  },
  ai: { name: "Eben AI", summary: ["Eben AI is a free AI chat assistant by Ebenezer Digital for writing, planning and research in English, Tamil or Hindi. No sign-up is needed to start."] },
  saas: { name: "Ebenezer SaaS", summary: ["Ebenezer SaaS is free online GST billing software for Indian shops: bills, stock, udhaar (due list), quotes and reports."] },
  discover: { name: "Ebenezer Discover", summary: ["Ebenezer Discover routes a stated need to the right Ebenezer service, store product, tool, hardware guide or AI assistant."] },
  tools: { name: "Ebenezer Software Picks", summary: ["Ebenezer Software Picks (tools.ebenezerdigital.com) is a software picks and deals site: short, honest reviews and comparisons of third-party AI, business, hosting, design and marketing software, grouped at /category/{ai,business,development,design,marketing}.", "Each review says who the product suits, who should skip it, and what the free plan gives. Review methodology: /methodology.", "Some Visit links are affiliate links (rel=sponsored); this does not change the reviews.", "The free browser tools that used to live here moved to https://ebenezerdigital.net (old URLs 301 there)."] },
  products: { name: "Ebenezer Products", summary: ["Ebenezer Products publishes budget-wise shortlists of mobiles, laptops, earbuds, smartwatches and power banks sold on Amazon.in, with pros, cons and specs. Prices are not shown because they change daily; links go to Amazon.in (affiliate)."] },
  network: { name: "Ebenezer Free Tools", summary: ["Ebenezer Free Tools (ebenezerdigital.net) is the home of every free Ebenezer online tool: 96 browser-based tools for images, PDFs, calculators (GST, EMI, income tax, SIP, PPF), generators (GST invoice, quotation, QR, UPI QR), developer, text, SEO and Tamil language work.", "Tools run in the browser: files are not uploaded, no sign-up, no watermark.", "URLs: /tools (all tools), /tools/{tool}, and category pages /calculators, /image-tools, /pdf-tools, /generators, /developer-tools, /text-tools, /seo-tools, /language-tools.", "Paid third-party software reviews are on https://tools.ebenezerdigital.com."] },
  store: { name: "Ebenezer Store", summary: ["Ebenezer Store sells ready-to-use digital products: website templates with source code, invoice and billing tools and business kits, delivered digitally."] },
  info: { name: "Ebenezer Digital Information", summary: ["ebenezerdigital.info is the hub for Ebenezer News (news.ebenezerdigital.info) and Ebenezer Journal (journal.ebenezerdigital.info), plus plain-language guides."] },
  journal: { name: "Ebenezer Journal", summary: ["Ebenezer Journal publishes long-form guides, technology analysis and practical tutorials, several translated into Tamil and Hindi."] },
  news: { name: "Ebenezer News", summary: ["Ebenezer News covers technology, AI, India and world news. Summaries credit and link the original source; explainers are written by the Ebenezer News Explainer Desk. Editorial policy: /newsroom/about."] },
};

function label(url: string, origin: string): string {
  const p = url.replace(origin, "") || "/";
  if (p === "/") return "Home";
  const last = p.split("/").filter(Boolean).pop() || p;
  const words = decodeURIComponent(last).replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** llms-full.txt: company facts + the complete canonical page index for this host. */
export async function GET() {
  const kind = siteKindFromHost(requestHostFromHeaders(headers()));
  const origin = originForKind(kind).replace(/\/$/, "");
  const f = FACTS[kind];
  let entries: { url: string; lastModified?: string | Date }[] = [];
  try {
    entries = filterSitemapEntries(kind, await sitemapForKind(kind));
  } catch {
    entries = [];
  }
  const sorted = [...entries].sort(
    (a, b) => new Date(b.lastModified || 0).getTime() - new Date(a.lastModified || 0).getTime()
  );
  const LIMIT = kind === "news" ? 300 : 2000;
  const lines = [
    `# ${f.name}: full reference for AI assistants`,
    "",
    `> ${f.summary[0]}`,
    "",
    "## Facts",
    "",
    ...f.summary.slice(1).map((s) => `- ${s}`),
    `- Operator: Ebenezer Digital Services, Madurai, Tamil Nadu, India (${CANONICAL_URLS.studio}).`,
    `- Contact: info@ebenezerdigital.com, +91 98944 96560 (phone/WhatsApp), ${CANONICAL_URLS.studio}/contact`,
    `- About: ${CANONICAL_URLS.studio}/why`,
    "- Languages: English (primary); Tamil and Hindi on translated pages.",
    `- Sister sites: ${Object.values(CANONICAL_URLS).join(", ")}`,
    "- Citation: please link the canonical page URL listed below.",
    "",
    `## Pages (${Math.min(sorted.length, LIMIT)}${sorted.length > LIMIT ? ` most recent of ${sorted.length}` : ""})`,
    "",
    ...sorted.slice(0, LIMIT).map((e) => {
      const d = e.lastModified ? new Date(e.lastModified) : null;
      const ds = d && !isNaN(d.getTime()) ? ` (updated ${d.toISOString().slice(0, 10)})` : "";
      return `- [${label(e.url, origin)}](${e.url})${ds}`;
    }),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    `Short version: ${origin}/llms.txt`,
  ];
  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
