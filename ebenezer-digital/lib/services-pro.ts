/**
 * Facts used by the services, pricing, quote and local pages. Only real work and real contact details here:
 * no invented clients, numbers or testimonials. Starting prices below were approved for the site; final price is always a written quote.
 */
export type WorkItem = {
  key: string;
  name: string;
  kind: "Client" | "Own product";
  what: string;
  summary: string;
  image: string;
  live: string;
  caseStudy?: string;
  tags: string[];
};

export const REAL_WORK: WorkItem[] = [
  {
    key: "ministry",
    name: "Jesus Is The Way Jebathottam",
    kind: "Client",
    what: "Ministry platform",
    summary: "Full ministry platform with blogs, events, gallery, media, prayer requests, team pages, an admin CMS and live chat.",
    image: "/work/hero/ministry.webp",
    live: "https://jesusisthewayjebathottam.com",
    caseStudy: "/work/jesus-is-the-way-jebathottam-jebathottam-ministry-platform",
    tags: ["web", "cms", "saas"],
  },
  {
    key: "krishna",
    name: "Sri Krishna Mobiles",
    kind: "Client",
    what: "Online store + counter POS",
    summary: "Spare-parts store with admin stock control and counter POS billing (cash, UPI, card, credit) for retail and wholesale.",
    image: "/work/hero/sri-krishna-mobiles.webp",
    live: "https://krishna.ebenezerdigital.com",
    caseStudy: "/work/sri-krishna-mobiles-sri-krishna-mobiles-shop-pos",
    tags: ["ecommerce", "software", "web"],
  },
  {
    key: "canaan",
    name: "Canaan Travel Hub",
    kind: "Client",
    what: "Travel website",
    summary: "Travel website with destination guides, curated packages, enquiry booking and pages in English, Tamil and Hindi.",
    image: "/work/hero/canaan.webp",
    live: "https://canaantravelhub.com",
    caseStudy: "/work/canaan-travel-hub-canaan-travel-hub",
    tags: ["web", "seo", "travel"],
  },
  {
    key: "raju",
    name: "Raju Stickers",
    kind: "Client",
    what: "E-commerce store",
    summary: "Online store for car stickers and wraps — chrome, metallic, matte and carbon fibre — with custom vinyl orders.",
    image: "/work/hero/raju-stickers.webp",
    live: "https://raju.ebenezerdigital.com",
    tags: ["ecommerce", "web", "design"],
  },
  {
    key: "traders",
    name: "Yegova Traders",
    kind: "Client",
    what: "GST billing system",
    summary: "GST billing and wholesale system with product categories, invoices, customer balances, dashboards and Android apps for shop use.",
    image: "/work/hero/yegova-traders.webp",
    live: "https://yegovatraders.ebenezerdigital.com",
    caseStudy: "/work/yegova-traders-yegova-traders-gst-billing-system",
    tags: ["software", "saas", "automation", "app"],
  },
  {
    key: "fusion",
    name: "Yegova Fusion Corner",
    kind: "Client",
    what: "Product catalogue + staff admin",
    summary: "Product and price list for a snacks and soft-drinks shop in Thoothukudi, with categories and a staff login to keep MRPs current.",
    image: "/work/hero/fusion-corner.webp",
    live: "https://yegovafusioncorner.ebenezerdigital.com",
    tags: ["web", "ecommerce", "design"],
  },
  {
    key: "eben-ai",
    name: "Eben AI",
    kind: "Own product",
    what: "AI assistant",
    summary: "Our own multilingual AI assistant — streaming chat in English, Tamil, Hindi and more, grounded in our own pages.",
    image: "/work/hero/eben-ai.webp",
    live: "https://ai.ebenezerdigital.com",
    tags: ["ai", "software", "automation"],
  },
  {
    key: "saas",
    name: "Ebenezer SaaS",
    kind: "Own product",
    what: "Billing software",
    summary: "Our own free GST billing software for Indian shops: bills, stock, due list (udhaar), quotes and reports in the shop's language.",
    image: "/work/hero/ebenezer-saas.webp",
    live: "https://saas.ebenezerdigital.com",
    tags: ["saas", "software"],
  },
];

/** Which work best shows each service (by REAL_WORK tags). */
export const SERVICE_WORK_TAGS: Record<string, string[]> = {
  "web-development": ["web"],
  "website-design": ["design", "web"],
  "ecommerce-development": ["ecommerce"],
  "saas-development": ["saas", "software"],
  "laravel-development": ["software", "web"],
  "nextjs-development": ["web"],
  "ai-solutions": ["ai"],
  "seo-services": ["seo", "web"],
  "business-automation": ["automation", "software"],
  "travel-booking": ["travel"],
  "data-entry": ["software"],
  "website-maintenance": ["web"],
  "facebook-instagram-ads": ["web"],
};

export function workForService(slug: string, n = 3): WorkItem[] {
  const tags = SERVICE_WORK_TAGS[slug] || ["web"];
  const scored = REAL_WORK.map((w) => ({ w, s: tags.reduce((a, t, i) => a + (w.tags.includes(t) ? 10 - i : 0), 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  return scored.slice(0, n).map((x) => x.w);
}

/** The six services most clients ask for, in the order shown on /services. */
export const FEATURED_SERVICES = [
  "website-design",
  "ecommerce-development",
  "saas-development",
  "facebook-instagram-ads",
  "ai-solutions",
  "seo-services",
  "business-automation",
];

export const SERVICE_SHORT: Record<string, string> = {
  "web-development": "Websites & web apps",
  "website-design": "Website design",
  "ecommerce-development": "E-commerce",
  "saas-development": "Custom software & SaaS",
  "laravel-development": "Laravel",
  "nextjs-development": "Next.js",
  "ai-solutions": "AI & chat assistants",
  "seo-services": "SEO",
  "business-automation": "Automation",
  "travel-booking": "Travel booking",
  "data-entry": "Data entry & admin",
  "website-maintenance": "Maintenance",
  "facebook-instagram-ads": "Facebook & Instagram Ads",
};

/** Engagement types with approved starting prices (2026-11-09). Final price is always a written quote. */
export type Package = {
  name: string;
  for: string;
  includes: string[];
  service: string;
  from: { inr: number; usd: number };
  /** Shown after the amount, e.g. "/month" or " setup + monthly plan". */
  priceSuffix?: string;
  /** Optional detail page or product URL. */
  detailHref?: string;
  detailLabel?: string;
  quoteService: string;
  featured?: boolean;
};
export const PACKAGES: Package[] = [
  {
    name: "Business Website",
    for: "Shops, clinics, schools, churches and service businesses that need a professional place online.",
    includes: [
      "Mobile-friendly site",
      "Contact / WhatsApp enquiry",
      "Basic SEO",
      "Domain & hosting setup help",
    ],
    service: "website-design",
    from: { inr: 9999, usd: 200 },
    quoteService: "Business website",
    featured: true,
  },
  {
    name: "Online Store",
    for: "Businesses that want to take product orders online or over WhatsApp.",
    includes: [
      "Product catalogue",
      "Cart/checkout or WhatsApp ordering",
      "Payment gateway setup",
    ],
    service: "ecommerce-development",
    from: { inr: 19999, usd: 400 },
    quoteService: "Online store",
  },
  {
    name: "Billing Software (Ebenezer billing)",
    for: "Shops and wholesalers that need billing, invoices and stock in one place.",
    includes: [
      "Billing and invoices",
      "Stock tracking",
      "Setup from ₹4,999 + monthly plan",
    ],
    service: "saas-development",
    from: { inr: 4999, usd: 100 },
    priceSuffix: " setup + monthly plan",
    detailHref: "https://saas.ebenezerdigital.com",
    detailLabel: "Open Ebenezer billing",
    quoteService: "Billing software (Ebenezer billing)",
  },
  {
    name: "Facebook & Instagram Ads",
    for: "Businesses ready to run paid ads that bring enquiries and sales.",
    includes: [
      "Campaign set-up and targeting",
      "Creatives support",
      "Monthly reporting",
      "Ad budget paid separately",
    ],
    service: "facebook-instagram-ads",
    from: { inr: 4999, usd: 100 },
    priceSuffix: "/month",
    detailHref: "/services/facebook-instagram-ads",
    detailLabel: "Ads service details",
    quoteService: "Facebook & Instagram Ads",
  },
  {
    name: "Website Maintenance",
    for: "Sites that need steady updates, backups, security and small changes.",
    includes: [
      "Updates and security checks",
      "Backups",
      "Small content or design changes",
    ],
    service: "website-maintenance",
    from: { inr: 999, usd: 20 },
    priceSuffix: "/month",
    quoteService: "Website maintenance",
  },
];

export function packagesForService(slug: string): Package[] {
  return PACKAGES.filter((p) => p.service === slug);
}

/** schema.org Offers: one per currency, so each price carries its own priceCurrency. */
export function packageOffers(pkgs: Package[], url: string) {
  return pkgs.flatMap((p) =>
    (["INR", "USD"] as const).map((c) => ({
      "@type": "Offer",
      name: p.name,
      url,
      priceCurrency: c,
      price: c === "INR" ? p.from.inr : p.from.usd,
      priceSpecification: {
        "@type": "PriceSpecification",
        priceCurrency: c,
        minPrice: c === "INR" ? p.from.inr : p.from.usd,
      },
      description: `Starting price for ${p.name.toLowerCase()}; final price agreed in a written quote.`,
    }))
  );
}

export const QUOTE_SERVICES = [
  "Business website",
  "Online store",
  "Billing software (Ebenezer billing)",
  "Facebook & Instagram Ads",
  "Website maintenance",
  "Custom software / SaaS",
  "AI assistant or automation",
  "SEO",
  "Mobile app",
  "Something else",
];

export const QUOTE_BUDGETS = ["Not sure yet", "Under ₹25,000", "₹25,000 – ₹75,000", "₹75,000 – ₹2,00,000", "Above ₹2,00,000"];

export const SERVICES_FAQ = [
  {
    q: "How much does a website cost?",
    a: "It depends on the number of pages, the features (online payments, booking, admin) and how much content you already have. We don't sell fixed templates, so we send a written quote after a short call. The quote is free.",
  },
  {
    q: "How long does a project take?",
    a: "A business website usually takes a few weeks; stores and custom software take longer. You get a timeline with the quote, and we share progress links while we build.",
  },
  {
    q: "Do you work with businesses outside Madurai?",
    a: "Yes. We are based in Madurai and work with clients across Tamil Nadu, India and abroad over phone, WhatsApp and video calls.",
  },
  {
    q: "Will I be able to update the site myself?",
    a: "Yes. Where it makes sense we add an admin panel so you can change products, prices, photos and posts without calling us.",
  },
  {
    q: "Do you provide hosting, domain and support?",
    a: "We can set up hosting, domain, business email and backups, and offer maintenance after launch. If you already have hosting, we can work with it.",
  },
  {
    q: "Can you build in Tamil or other Indian languages?",
    a: "Yes. Several of our sites run in English, Tamil and Hindi, with proper language tags so Google shows the right page to the right reader.",
  },
];
