import { headers } from "next/headers";
import { SITE_EMAIL } from "@/lib/site-contact";
import { originForKind, requestHostFromHeaders, siteKindFromHost, SITE_URL, type SiteKind } from "@/lib/site-url";
import { ldJson, ORG_ADDRESS, ORG_ID, ORG_PHONE, organizationNode, websiteNode } from "@/lib/seo/org-schema";

/** Per-host WebSite names (studio handled separately with LocalBusiness). */
const HOST_SITE: Record<Exclude<SiteKind, "studio">, { name: string; description: string }> = {
  ai: { name: "Eben AI", description: "Free AI assistant by Ebenezer Digital, Madurai — write, plan and research in English, Tamil or Hindi." },
  saas: { name: "Ebenezer SaaS", description: "Free online GST billing software for Indian shops." },
  discover: { name: "Ebenezer Discover", description: "Find the right Ebenezer service, product, tool or guide for your need." },
  info: { name: "Ebenezer Digital Information", description: "News, stories and useful ideas for the digital world." },
  journal: { name: "Ebenezer Journal", description: "Deep guides, technology analysis and practical tutorials." },
  news: { name: "Ebenezer News", description: "Technology, AI, India and world news with explainers." },
  store: { name: "Ebenezer Store", description: "Ready-to-use digital products: website templates, billing software and business tools." },
  products: { name: "Ebenezer Products", description: "Compare phones, laptops and gadgets across Amazon, Flipkart, AliExpress, Croma and brand stores." },
  tools: { name: "Ebenezer Tools", description: "Compare AI tools, SaaS and software with honest pros, cons and pricing notes." },
  network: { name: "Ebenezer Digital Network", description: "Free online tools for developers, creators and businesses." },
};

/**
 * Site-wide JSON-LD on every host: one shared Organization (sameAs, Madurai address) + a
 * per-host WebSite (with SearchAction where real on-site search exists). Studio also gets
 * ProfessionalService (LocalBusiness) for Madurai.
 */
export function RootJsonLd() {
  const kind = siteKindFromHost(requestHostFromHeaders(headers()));
  const graph: unknown[] = [organizationNode()];

  if (kind === "studio") {
    const base = SITE_URL.replace(/\/$/, "");
    graph.push(
      {
        "@type": "ProfessionalService",
        "@id": `${base}/#localbusiness`,
        name: "Ebenezer Digital Services",
        url: base,
        image: `${base}/og-image.jpg`,
        logo: `${base}/brand/eben-logo-512.png`,
        description:
          "Professional web development, e-commerce, automation, data entry, virtual assistance and digital support from Madurai, Tamil Nadu. Clear communication and on-time delivery.",
        email: SITE_EMAIL,
        telephone: ORG_PHONE,
        address: ORG_ADDRESS,
        areaServed: [
          { "@type": "City", name: "Madurai" },
          { "@type": "State", name: "Tamil Nadu" },
          { "@type": "Country", name: "India" },
        ],
        priceRange: "₹₹",
        parentOrganization: { "@id": ORG_ID },
      },
      websiteNode("studio", base, "Ebenezer Digital Services", "Web development, automation and digital services from Madurai, India.")
    );
  } else {
    const site = HOST_SITE[kind];
    graph.push(websiteNode(kind, originForKind(kind).replace(/\/$/, ""), site.name, site.description));
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: ldJson({ "@context": "https://schema.org", "@graph": graph }) }}
    />
  );
}
