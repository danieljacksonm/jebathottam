import { headers } from "next/headers";
import { CANONICAL_URLS } from "@/lib/ecosystem-urls";
import { originForKind, requestHostFromHeaders, siteKindFromHost } from "@/lib/site-url";
import { SITE_BLOGS, SITE_BLOG_KINDS, listSiteBlogPosts, siteBlogUrl, type SiteBlogKind } from "@/lib/site-blog";

type LlmsBlock = {
  title: string;
  tagline: string;
  sections: Record<string, string[]>;
};

function block(origin: string, b: LlmsBlock): string {
  const lines = [`# ${b.title}`, "", `> ${b.tagline}`, ""];
  for (const [heading, items] of Object.entries(b.sections)) {
    lines.push(`## ${heading}`, "");
    for (const item of items) lines.push(`- ${item}`);
    lines.push("");
  }
  lines.push(`Site: ${origin}`);
  return lines.join("\n");
}

/** llms.txt — machine-readable site summary for AI crawlers (llmstxt.org convention). */
export const revalidate = 3600;

export async function GET() {
  const kind = siteKindFromHost(requestHostFromHeaders(headers()));
  const origin = originForKind(kind);

  const discovery = {
    Sitemaps: [
      `[XML Sitemap](${origin}/sitemap.xml)`,
      `[HTML Sitemap](${origin}/sitemap.html)`,
    ],
    "AI & feeds": [
      `[LLMs.txt](${origin}/llms.txt)`,
      `[LLMs-full.txt: facts + full page index](${origin}/llms-full.txt)`,
    ],
    "About & contact": [
      `[About Ebenezer Digital](${CANONICAL_URLS.studio}/why)`,
      `[Contact](${CANONICAL_URLS.studio}/contact): info@ebenezerdigital.com, +91 98944 96560 (phone/WhatsApp)`,
      ...(kind === "news" ? [`[About Ebenezer News and editorial policy](${CANONICAL_URLS.news}/newsroom/about)`] : []),
      ...(kind === "tools" ? [`[Review methodology](${CANONICAL_URLS.tools}/methodology)`] : []),
      "Ebenezer Digital Services, Madurai, Tamil Nadu, India. Languages: English, Tamil, Hindi.",
    ],
  };

  const ecosystem = {
    Ecosystem: Object.entries(CANONICAL_URLS).map(
      ([name, url]) => `[${name}](${url})`
    ),
  };

  const blocks: Record<string, LlmsBlock> = {
    studio: {
      title: "Ebenezer Digital Services",
      tagline:
        "Custom websites, software, Facebook & Instagram ads, data entry, travel support, and AI for businesses worldwide.",
      sections: {
        ...discovery,
        Contact: [`[Contact](${CANONICAL_URLS.studio}/contact)`],
        Services: [
          `[Services](${CANONICAL_URLS.studio}/services)`,
          `[Packages & pricing](${CANONICAL_URLS.studio}/pricing)`,
          `[Request a quote](${CANONICAL_URLS.studio}/quote)`,
          `[Facebook & Instagram Ads](${CANONICAL_URLS.studio}/services/facebook-instagram-ads)`,
        ],
        Products: [
          `[Store](${CANONICAL_URLS.store})`,
          `[SaaS billing](${CANONICAL_URLS.saas})`,
          `[Free tools](${CANONICAL_URLS.network})`,
          `[Software picks & deals](${CANONICAL_URLS.tools})`,
          `[AI assistant](${CANONICAL_URLS.ai})`,
        ],
        ...ecosystem,
      },
    },
    saas: {
      title: "Ebenezer SaaS (free GST billing software)",
      tagline:
        "Free cloud billing for Indian shops — GST invoices, stock, party ledger, thermal print, reports.",
      sections: {
        ...discovery,
        App: [
          `[Register](${CANONICAL_URLS.saas}/register)`,
          `[Sign in](${CANONICAL_URLS.saas}/login)`,
        ],
        Company: [`[Ebenezer Digital](${CANONICAL_URLS.studio})`],
        ...ecosystem,
      },
    },
    store: {
      title: "Ebenezer Store",
      tagline: "Ready-made digital products — templates, software kits, and tools with instant access.",
      sections: { ...discovery, ...ecosystem },
    },
    tools: {
      title: "Ebenezer Software Picks (tools.ebenezerdigital.com)",
      tagline:
        "Software picks and deals: short, honest reviews and comparisons of third-party AI, business, hosting, design and marketing software. Some Visit links are affiliate links. Free browser tools moved to ebenezerdigital.net.",
      sections: {
        ...discovery,
        Categories: [
          `[AI tools](${CANONICAL_URLS.tools}/category/ai)`,
          `[Business software](${CANONICAL_URLS.tools}/category/business)`,
          `[Hosting and developer tools](${CANONICAL_URLS.tools}/category/development)`,
          `[Design and website tools](${CANONICAL_URLS.tools}/category/design)`,
          `[Marketing tools](${CANONICAL_URLS.tools}/category/marketing)`,
          `[Comparisons](${CANONICAL_URLS.tools}/compare)`,
          `[Buying guides](${CANONICAL_URLS.tools}/guides)`,
        ],
        "Free tools": [`[Ebenezer Free Tools](${CANONICAL_URLS.network}): all free browser tools`],
        ...ecosystem,
      },
    },
    network: {
      title: "Ebenezer Free Tools (ebenezerdigital.net)",
      tagline:
        "Home of every free Ebenezer online tool: image, PDF, calculators (GST, EMI, income tax, SIP), generators (invoice, QR, UPI QR), developer, text, SEO and Tamil language tools. They run in the browser; no sign-up, nothing uploaded.",
      sections: {
        ...discovery,
        Tools: [
          `[All free tools](${CANONICAL_URLS.network}/tools)`,
          `[Calculators](${CANONICAL_URLS.network}/calculators)`,
          `[Image tools](${CANONICAL_URLS.network}/image-tools)`,
          `[PDF tools](${CANONICAL_URLS.network}/pdf-tools)`,
          `[Generators](${CANONICAL_URLS.network}/generators)`,
          `[Developer tools](${CANONICAL_URLS.network}/developer-tools)`,
          `[Text tools](${CANONICAL_URLS.network}/text-tools)`,
          `[SEO tools](${CANONICAL_URLS.network}/seo-tools)`,
          `[Language tools](${CANONICAL_URLS.network}/language-tools)`,
        ],
        "Paid software": [`[Ebenezer Software Picks](${CANONICAL_URLS.tools}): reviews of third-party software`],
        ...ecosystem,
      },
    },
    info: {
      title: "Ebenezer Digital Information",
      tagline: "News and journal hub for the Ebenezer ecosystem.",
      sections: { ...discovery, ...ecosystem },
    },
    journal: {
      title: "Ebenezer Journal",
      tagline: "Long-form stories, guides, and ideas.",
      sections: {
        ...discovery,
        Feeds: [`[RSS](${CANONICAL_URLS.journal}/api/blog/rss)`],
        ...ecosystem,
      },
    },
    news: {
      title: "Ebenezer News",
      tagline: "World news desk with regional coverage.",
      sections: {
        ...discovery,
        Feeds: [
          `[RSS](${CANONICAL_URLS.news}/api/news/rss)`,
          `[News XML sitemap](${CANONICAL_URLS.news}/api/news/sitemap)`,
        ],
        ...ecosystem,
      },
    },
    products: {
      title: "Ebenezer Products",
      tagline: "Compare phones, laptops and gadgets across Amazon, Flipkart, AliExpress, Croma and brand stores — India and global.",
      sections: { ...discovery, ...ecosystem },
    },
    ai: {
      title: "Ebenezer AI (Eben)",
      tagline: "AI assistant across the Ebenezer ecosystem.",
      sections: { ...discovery, ...ecosystem },
    },
    discover: {
      title: "Ebenezer Discover",
      tagline: "Intent router — find the right Ebenezer product for your goal.",
      sections: { ...discovery, ...ecosystem },
    },
  };

  const spec = blocks[kind];
  // Per-host blog (<host>/blog): hub + latest articles. Studio points at its /insights.
  if (spec && (SITE_BLOG_KINDS as string[]).includes(kind)) {
    const k = kind as SiteBlogKind;
    const c = SITE_BLOGS[k];
    spec.sections = {
      [`Blog: ${c.blogName}`]: [
        `[${c.blogName}](${siteBlogUrl(k)}): ${c.tagline}`,
        ...listSiteBlogPosts(k).slice(0, 15).map((p) => `[${p.title}](${siteBlogUrl(k, p.slug)})`),
        `[Ebenezer Journal](${CANONICAL_URLS.journal}): long-form articles across the network`,
      ],
      ...spec.sections,
    };
  } else if (spec && kind === "studio") {
    spec.sections = { "Blog: Insights": [`[Ebenezer Digital insights](${CANONICAL_URLS.studio}/insights): service guides (${CANONICAL_URLS.studio}/blog redirects here)`], ...spec.sections };
  }
  const body = spec
    ? block(origin, spec)
    : `# Ebenezer Digital\n\n> ${origin}\n\n## Sitemaps\n\n- [XML](${origin}/sitemap.xml)\n- [HTML](${origin}/sitemap.html)\n`;

  return new Response(`${body}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
