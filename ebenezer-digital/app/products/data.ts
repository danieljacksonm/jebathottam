import type { StoreProductType } from "./taxonomy";
import { productMatchesFilter } from "./taxonomy";
import { billingLoginUrl } from "@/lib/billing-url";

export type { StoreProductType } from "./taxonomy";
export {
  STORE_CATEGORIES,
  STORE_CATEGORY_PAGES,
  PRODUCT_TYPE_OPTIONS,
  productTypeLabel,
  productTypeShort,
  getCategoryPage,
  productMatchesCategoryPage,
  productMatchesFilter,
  normalizeCategory,
} from "./taxonomy";

const U = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1800&q=88`;

export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  story: string;
  category: string;
  productType: StoreProductType;
  price: number;
  compareAt?: number;
  badge?: "BEST SELLER" | "NEW" | "FREE" | "BUNDLE";
  image: string;
  gallery: string[];
  /** Real screenshots of the actual product (shown on the product page when present). */
  screenshots?: { src: string; alt: string }[];
  features: string[];
  includes: string[];
  compatibility: string[];
  license: string[];
  whoItIsFor?: string;
  downloadContentsPlan?: string[];
  /** Cloud software / web tool — open URL instead of ZIP download */
  isSoftware?: boolean;
  externalUrl?: string;
  externalCta?: string;
  previewUrl?: string;
  techStack?: string[];
  platforms?: string[];
  fileFormats?: string[];
  version?: string;
  updatePolicy?: string;
  setupRequirements?: string;
  accessMethod?: "download" | "web_app" | "external_link" | "docs";
  supportInfo?: string;
  tags?: string[];
  difficulty?: "beginner" | "intermediate" | "advanced";
  faq?: { q: string; a: string }[];
  /** Live demo URL (same as preview when HTML template) */
  demoUrl?: string;
  /** Type-specific admin/meta fields */
  canvaLink?: string;
  figmaLink?: string;
  nextjsVersion?: string;
  reactVersion?: string;
  nodeRequirement?: string;
  templateCount?: string;
  dimensions?: string;
  rating?: number;
  reviews?: number;
  isFree?: boolean;
  isBundle?: boolean;
  bundleItems?: string[];
  publishedAt: string;
  status: "draft" | "published";
  downloadFile?: string;
  fileName?: string;
  fileSize?: string;
  /** Supporting PDFs only — never the core paid product */
  pdfs?: { label: string; file: string }[];
  seoTitle?: string;
  seoDescription?: string;
};

export const FEATURED_ORDER = [
  "ebenezer-saas",
  "invoice-generator",
  "quotation-generator",
  "receipt-generator",
  "purchase-order-generator",
  "proposal-generator",
  "qr-menu-generator",
  "expense-tracker",
  "task-tracker",
  "saas-landing-website-template",
  "portfolio-website-template",
  "agency-website-template",
  "consulting-website-template",
  "real-estate-website-template",
  "clinic-website-template",
  "education-website-template",
  "photography-website-template",
  "cafe-website-template",
  "restaurant-website-template",
  "travel-agency-website-template",
  "church-website-template",
  "small-business-starter-bundle",
  "travel-business-system-bundle",
  "church-starter-bundle",
  "freelancer-starter-bundle",
  "whatsapp-business-kit",
  "invoice-receipt-templates",
  "creator-landing-kit",
  "social-media-caption-pack",
  "church-admin-kit",
  "creator-bundle",
  "shop-pos-starter-pack",
  "brand-kit-essentials",
  "digital-business-playbook",
  "travel-enquiry-pack",
  "free-enquiry-form-kit",
] as const;

const STORE_PRODUCTS_RAW: StoreProduct[] = [
  /* ── 1. Ebenezer SaaS ────────────────────────────────── */
  {
    id: "dp-yegova",
    slug: "ebenezer-saas",
    name: "Ebenezer SaaS — Billing Software for Global Shops",
    tagline: "Cloud billing, stock, and reports built for shop owners worldwide.",
    description:
      "Ebenezer SaaS is a cloud billing app for small and medium shops worldwide. Create invoices, quotations, and credit notes, track stock and customers, and print on A4, A5, or thermal printers. No installation needed — works from any browser on any device.",
    story:
      "Many small shops still bill on paper or in spreadsheets. Ebenezer SaaS is free to use today, so shop owners can try it before any paid plan launches.",
    category: "Software & Tools",
    productType: "software",
    price: 0,
    badge: "FREE",
    isFree: true,
    isSoftware: true,
    externalUrl: billingLoginUrl(),
    externalCta: "Open billing app",
    accessMethod: "web_app",
    techStack: ["Next.js", "NestJS"],
    platforms: ["Web browser"],
    fileFormats: ["Web app"],
    version: "1.0",
    updatePolicy: "Cloud updates. No install required.",
    setupRequirements: "Modern browser and an internet connection to create an account.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    image: U("photo-1556742049-0cfed4f6a45d"),
    gallery: [
      U("photo-1556742049-0cfed4f6a45d"),
      U("photo-1556740758-90de374c12ad"),
      U("photo-1460925895917-afdab827c52f"),
      U("photo-1554224155-6726b3ff858f"),
    ],
    features: [
      "Invoices, quotations, and credit notes — create in seconds",
      "Stock and inventory tracking with low-stock alerts",
      "Customer database with full purchase history",
      "Expense tracking with category summaries",
      "Print support for A4, A5, and 80mm thermal printers",
      "Team logins with role-based permissions",
      "Daily, weekly, and monthly sales reports",
    ],
    includes: [
      "Full access to the current free cloud billing app",
      "Invoices, quotations, credit notes, stock, and reports",
      "Print to A4, A5, and thermal printers",
      "Getting started guide PDF (documentation only)",
      "Feature sheet PDF (documentation only)",
      "Sample invoice PDF (example output)",
    ],
    compatibility: ["Any modern browser on desktop, laptop, tablet or phone"],
    license: ["Free Plan (current)", "Paid Starter Plan (coming soon)"],
    whoItIsFor:
      "Retail stores, traders, and shop owners worldwide who still bill on paper, Excel, or basic apps and want a fast, simple modern billing system.",
    downloadContentsPlan: [
      "Cloud web app — no download needed",
      "getting-started.pdf — step-by-step setup guide",
      "feature-sheet.pdf — all features explained",
      "sample-invoice.pdf — example invoice output",
    ],
    pdfs: [
      { label: "Getting started guide", file: "/downloads/pdfs/ebenezer-saas/getting-started.pdf" },
      { label: "Feature sheet", file: "/downloads/pdfs/ebenezer-saas/feature-sheet.pdf" },
      { label: "Sample invoice", file: "/downloads/pdfs/ebenezer-saas/sample-invoice.pdf" },
    ],
    publishedAt: "2026-08-12",
    status: "published",
    rating: 5,
    reviews: 0,
    fileName: undefined,
    fileSize: "Web app — no ZIP",
    seoTitle: "Ebenezer SaaS – Free Cloud Billing Software for Shops",
    seoDescription:
      "Ebenezer SaaS is free cloud billing software for shops — invoices, stock, customers, quotations, credit notes, and A4/A5/thermal printing. Start free today.",
  },

  /* ── 2. WhatsApp Business Kit (NEW — high earner) ───── */
  {
    id: "dp-wa-kit",
    slug: "whatsapp-business-kit",
    name: "WhatsApp Business Setup Kit",
    tagline: "Free starter scripts and setup notes for WhatsApp Business.",
    description:
      "A free starter kit with setup notes and message templates you can copy into WhatsApp Business. This is a supporting resource, not a software product. Open the PDFs, copy what you need, and paste into your WhatsApp Business app.",
    story:
      "Over 200 million small businesses use WhatsApp worldwide, but most look unprofessional: no profile photo, no bio, no catalogue, no auto-reply. This kit fixes all of that in one afternoon without any tech skill.",
    category: "Business",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1611162617213-7d7a39e9b1d7"),
    gallery: [
      U("photo-1611162617213-7d7a39e9b1d7"),
      U("photo-1556742502-ec7c0e9f34b6"),
      U("photo-1512941937669-90a1b58e7e9c"),
      U("photo-1522202176988-66273c2fd55f"),
    ],
    features: [
      "Step-by-step WhatsApp Business profile setup guide",
      "40+ message templates (greetings, replies, follow-ups, closing)",
      "Catalogue setup guide with product description formula",
      "Broadcast message templates for offers and announcements",
      "Auto-reply setup — away message, greeting message, quick replies",
      "Customer label and chat organisation system",
      "WhatsApp Status post ideas (30-day plan)",
      "Do's and don'ts to avoid being blocked",
    ],
    includes: [
      "Setup guide PDF",
      "Message templates PDF",
      "Broadcast message pack PDF",
      "30-day Status ideas PDF",
      "Do's and don'ts PDF",
    ],
    compatibility: ["WhatsApp Business (Android)", "WhatsApp Business (iPhone)", "WhatsApp Web"],
    license: ["Free personal and commercial use"],
    whoItIsFor:
      "Shop owners, salons, clinics, freelancers, home businesses, travel agents, and any small business using WhatsApp to talk to customers worldwide.",
    downloadContentsPlan: [
      "setup-guide.pdf",
      "message-templates.pdf",
      "broadcast-pack.pdf",
      "status-ideas.pdf",
      "dos-and-donts.pdf",
    ],
    pdfs: [
      { label: "Setup guide", file: "/downloads/pdfs/whatsapp-business-kit/setup-guide.pdf" },
      { label: "40+ message templates", file: "/downloads/pdfs/whatsapp-business-kit/message-templates.pdf" },
      { label: "Broadcast message pack", file: "/downloads/pdfs/whatsapp-business-kit/broadcast-pack.pdf" },
      { label: "30-day Status ideas", file: "/downloads/pdfs/whatsapp-business-kit/status-ideas.pdf" },
      { label: "Do's and don'ts guide", file: "/downloads/pdfs/whatsapp-business-kit/dos-and-donts.pdf" },
    ],
    publishedAt: "2026-08-19",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/whatsapp-business-kit.zip",
    fileName: "whatsapp-business-kit.zip",
    fileSize: "5 PDFs in ZIP",
    seoTitle: "WhatsApp Business Setup Kit – Free Starter Templates",
    seoDescription:
      "Free WhatsApp Business starter kit: setup notes, message templates, broadcast pack, and status ideas. Supporting PDFs you can copy into the app.",
  },

  /* ── 3. Invoice & Receipt Templates (NEW — top seller) ─ */
  {
    id: "dp-invoice",
    slug: "invoice-receipt-templates",
    name: "Invoice & Receipt Template Pack",
    tagline: "Free printable invoice and receipt PDF samples for small shops.",
    description:
      "A free PDF sample pack: service invoice, product invoice, thermal receipt, quotation, payment receipt, and GST invoice layouts. These are print-ready PDF samples, not Word/Excel files. For a live invoice you can fill and print, use the Invoice Generator in this store.",
    story:
      "Thousands of small businesses still write receipts by hand or use badly formatted spreadsheets. A professionally designed invoice builds trust and gets paid faster. This pack gives every business type a template that looks like it was designed by a professional.",
    category: "Business",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1554224155-6726b3ff858f"),
    gallery: [
      U("photo-1554224155-6726b3ff858f"),
      U("photo-1460925895917-afdab827c52f"),
      U("photo-1611532736597-de2d4265fba3"),
      U("photo-1450101499163-c8848c66ca85"),
    ],
    features: [
      "Service invoice PDF sample (A4)",
      "Product invoice PDF sample (A4)",
      "Thermal receipt PDF sample (80mm)",
      "Quotation PDF sample",
      "Payment receipt PDF sample",
      "GST invoice PDF sample",
    ],
    includes: [
      "Service invoice PDF",
      "Product invoice PDF",
      "Thermal receipt PDF",
      "Quotation template PDF",
      "Payment receipt PDF",
      "GST invoice PDF",
    ],
    compatibility: ["PDF", "Any printer", "A4", "80mm thermal"],
    license: ["Free personal and commercial use"],
    whoItIsFor:
      "Shops, freelancers, service providers, consultants, restaurants, clinics, event organizers, and any business that needs professional billing documents.",
    downloadContentsPlan: [
      "service-invoice.pdf",
      "product-invoice.pdf",
      "thermal-receipts.pdf",
      "quotation-template.pdf",
      "payment-receipt.pdf",
      "gst-invoice.pdf",
    ],
    pdfs: [
      { label: "Service invoice templates (A4)", file: "/downloads/pdfs/invoice-receipt-templates/service-invoice.pdf" },
      { label: "Product invoice templates (A4)", file: "/downloads/pdfs/invoice-receipt-templates/product-invoice.pdf" },
      { label: "Thermal receipt templates (80mm)", file: "/downloads/pdfs/invoice-receipt-templates/thermal-receipts.pdf" },
      { label: "Quotation template", file: "/downloads/pdfs/invoice-receipt-templates/quotation-template.pdf" },
      { label: "Payment receipt template", file: "/downloads/pdfs/invoice-receipt-templates/payment-receipt.pdf" },
      { label: "GST invoice template", file: "/downloads/pdfs/invoice-receipt-templates/gst-invoice.pdf" },
    ],
    publishedAt: "2026-08-19",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/invoice-receipt-templates.zip",
    fileName: "invoice-receipt-templates.zip",
    fileSize: "6 PDFs in ZIP",
    seoTitle: "Invoice & Receipt PDF Samples – Free Small Business Pack",
    seoDescription:
      "Free invoice and receipt PDF samples for shops. For a live fill-and-print invoice, use Ebenezer Invoice Generator.",
  },

  /* ── 4. Creator Landing Kit ──────────────────────────── */
  {
    id: "dp-landing",
    slug: "creator-landing-kit",
    name: "Creator Landing Page Kit",
    tagline: "Free planning notes for a landing page — not a coded template.",
    description:
      "A free planning pack: layout guide, copy templates, and a mobile checklist. This is documentation to help you plan a page. It does not include HTML, React, Next.js, Figma, or Canva files. For a real website you can edit and host, see our Website Templates.",
    story:
      "Most creators spend weeks 'designing' a landing page and never launch it. This kit removes every design decision and guessing moment. You fill in the blanks, place the sections in order, and publish — not design.",
    category: "Creator",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1507238691740-187a5b1d37b8"),
    gallery: [
      U("photo-1507238691740-187a5b1d37b8"),
      U("photo-1467232004584-a241de8bcf5d"),
      U("photo-1498050108023-c5249f4df085"),
      U("photo-1547658719-da2b51169166"),
      U("photo-1522542550221-31fd19575a2d"),
    ],
    features: [
      "Section-by-section layout guide (hero, offer, proof, pricing, FAQ, CTA)",
      "Fill-in-the-blank headline and tagline formulas",
      "Full copy template: hero, what you get, who it's for, pricing, FAQ, footer",
      "Mobile UX checklist — 22 items to check before publishing",
      "Conversion checklist — 18 things that make visitors buy",
      "Trust signal placement guide — where to put reviews, guarantees, logos",
      "Above-the-fold formula — what must appear in the first screen",
      "Launch checklist — everything to verify on go-live day",
    ],
    includes: [
      "Layout guide PDF — 7 sections explained with diagram and purpose",
      "Copy templates PDF — fill-in-the-blank for every section",
      "Mobile UX checklist PDF — 22-item check before publishing",
      "Conversion checklist PDF — 18 trust and conversion factors",
      "Above-the-fold formula PDF — first screen structure guide",
      "Launch day checklist PDF — 15-step go-live verification",
      "Headline formula sheet PDF — 12 proven headline structures with examples",
    ],
    compatibility: ["Framer", "Webflow", "WordPress", "Squarespace", "Wix", "Carrd", "HTML/CSS", "Figma", "Canva"],
    license: ["Personal License", "Commercial License — use for client projects"],
    whoItIsFor:
      "Coaches, consultants, course creators, freelancers, and service providers who need a landing page but do not want to hire a designer or spend weeks on it.",
    downloadContentsPlan: [
      "01-layout-guide.pdf — 7-section landing page structure",
      "02-copy-templates.pdf — fill-in-the-blank copy for every section",
      "03-mobile-ux-checklist.pdf — 22 items before publishing",
      "04-conversion-checklist.pdf — 18 trust and conversion factors",
      "05-above-the-fold-formula.pdf — first screen structure",
      "06-launch-checklist.pdf — go-live verification (15 steps)",
      "07-headline-formulas.pdf — 12 proven structures with examples",
    ],
    pdfs: [
      { label: "Layout guide", file: "/downloads/pdfs/creator-landing-kit/layout-guide.pdf" },
      { label: "Copy templates", file: "/downloads/pdfs/creator-landing-kit/copy-templates.pdf" },
      { label: "Mobile UX checklist", file: "/downloads/pdfs/creator-landing-kit/mobile-checklist.pdf" },
    ],
    publishedAt: "2026-08-11",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/creator-landing-kit.zip",
    fileName: "creator-landing-kit.zip",
    fileSize: "3 PDFs in ZIP",
    seoTitle: "Creator Landing Page Kit – Layout, Copy & Conversion Templates",
    seoDescription:
      "Free landing page kit for coaches, creators, and freelancers. Section layout guide, fill-in-the-blank copy, mobile checklist, and launch day checklist.",
  },

  /* ── 5. Social Media Caption Pack (NEW) ─────────────── */
  {
    id: "dp-social-captions",
    slug: "social-media-caption-pack",
    name: "Social Media Caption Pack",
    tagline: "365 ready-to-post captions for small businesses — sorted by industry and post type.",
    description:
      "A complete caption pack with 365 ready-to-use social media captions organised by industry, post type, and day of the week. Covers product shops, service businesses, restaurants, travel agents, salons, clinics, and general small businesses. Includes hashtag sets, bio formulas, and a 30-day posting plan you can repeat.",
    story:
      "Most small businesses skip social media because they do not know what to write. This pack removes the blank-page problem — open the sheet, pick a caption for today, paste and post. Built from studying what actually works for small business accounts worldwide.",
    category: "Creator",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1611162616305-c69b3fa7fbe0"),
    gallery: [
      U("photo-1611162616305-c69b3fa7fbe0"),
      U("photo-1562577309-4932fdd64cd1"),
      U("photo-1432888498266-38ffec3eaf0a"),
      U("photo-1504270997636-07ddfbd48945"),
    ],
    features: [
      "365 captions — one for every day of the year",
      "Sorted by 7 business types: shop, service, restaurant, travel, salon, clinic, general",
      "Post-type sorting: product, offer, tip, story, review request, festive",
      "Hashtag sets for each industry — researched and categorised by size",
      "Instagram and Facebook bio formula sheet",
      "30-day posting plan calendar — print or use in Google Calendar",
      "Emojis and tone guide — formal, friendly, and energetic versions",
      "How-to guide — personalising captions for your brand voice",
    ],
    includes: [
      "365 captions PDF — indexed by business type and post type",
      "Hashtag master list PDF — 200+ hashtags sorted by industry and size",
      "Instagram bio formula PDF — 6 proven formats with examples",
      "30-day posting plan PDF — printable calendar with content suggestions",
      "Caption personalisation guide PDF — making any caption fit your brand",
      "Festive caption pack PDF — 40+ captions for major holidays worldwide",
      "Quick-post idea list PDF — when you have nothing to post",
    ],
    compatibility: ["Instagram", "Facebook", "WhatsApp Status", "LinkedIn", "Threads", "Any social platform"],
    license: ["Personal License", "Commercial License — use for client accounts"],
    whoItIsFor:
      "Small shop owners, service providers, restaurants, salons, clinics, and any business that wants to stay active on social media without spending hours writing captions.",
    downloadContentsPlan: [
      "01-365-captions.pdf — full caption library by industry",
      "02-hashtag-master-list.pdf — 200+ hashtags by industry and size",
      "03-instagram-bio-formulas.pdf — 6 formats with examples",
      "04-30-day-posting-plan.pdf — printable content calendar",
      "05-personalisation-guide.pdf — make captions fit your brand",
      "06-festive-caption-pack.pdf — 40+ holiday captions worldwide",
      "07-quick-post-ideas.pdf — emergency post ideas when you're stuck",
    ],
    pdfs: [
      { label: "365 captions — full library", file: "/downloads/pdfs/social-media-caption-pack/365-captions.pdf" },
      { label: "Hashtag master list (200+)", file: "/downloads/pdfs/social-media-caption-pack/hashtag-master-list.pdf" },
      { label: "Instagram bio formulas", file: "/downloads/pdfs/social-media-caption-pack/instagram-bio-formulas.pdf" },
      { label: "30-day posting plan", file: "/downloads/pdfs/social-media-caption-pack/30-day-posting-plan.pdf" },
      { label: "Festive caption pack", file: "/downloads/pdfs/social-media-caption-pack/festive-caption-pack.pdf" },
    ],
    publishedAt: "2026-08-19",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/social-media-caption-pack.zip",
    fileName: "social-media-caption-pack.zip",
    fileSize: "7 PDFs in ZIP",
    seoTitle: "Social Media Caption Pack – 365 Captions for Small Businesses",
    seoDescription:
      "365 ready-to-post social media captions for shops, restaurants, salons, clinics, and service businesses. Hashtag sets, posting plan, and bio formulas included.",
  },

  /* ── 6. Church Admin Kit (NEW — great niche) ─────────── */
  {
    id: "dp-church-admin",
    slug: "church-admin-kit",
    name: "Church Admin & Communication Kit",
    tagline: "Notice sheets, letters, attendance forms, and announcement templates for churches.",
    description:
      "A complete admin and communication kit made specifically for churches, prayer groups, and faith communities. Contains weekly announcement sheet templates, letter formats (welcome, membership, condolence, congratulations), attendance and tithe forms, Sunday bulletin layouts, WhatsApp broadcast templates, and a church event planning checklist.",
    story:
      "Church administrators spend hours every week re-creating announcement sheets and letters from scratch. This kit provides a complete, dignified template set that any church of any size can use immediately, professionally, and for free.",
    category: "Church & Ministry",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1438032005730-c779502df39b"),
    gallery: [
      U("photo-1438032005730-c779502df39b"),
      U("photo-1523803326055-9729b9e02e5a"),
      U("photo-1505664194779-8beaceb5bf9b"),
      U("photo-1450101499163-c8848c66ca85"),
    ],
    features: [
      "Weekly announcement sheet / Sunday bulletin template",
      "10 letter templates — welcome, membership, condolence, birthday, and more",
      "Attendance register and tithe record form templates",
      "WhatsApp broadcast templates for service reminders and events",
      "Event planning checklist for services, conferences, and outreach",
      "Church newsletter one-page layout template",
      "Prayer request form template",
      "Volunteer and team roster form template",
    ],
    includes: [
      "Weekly announcement sheet PDF — A4 bulletin template (front + back, 2 layouts)",
      "10 letter templates PDF — full-text, formal church letters",
      "Attendance and tithe forms PDF — weekly + monthly register layouts",
      "WhatsApp broadcast scripts PDF — 20+ ready announcements",
      "Event planning checklist PDF — 40-item church event coordinator guide",
      "Church newsletter template PDF — 1-page and 2-page layouts",
      "Prayer request form PDF — printable and digital versions",
      "Volunteer roster template PDF — weekly and monthly formats",
    ],
    compatibility: ["PDF", "Microsoft Word", "Google Docs", "Any printer", "WhatsApp", "Email"],
    license: ["Free for any church or ministry — no commercial restrictions"],
    whoItIsFor:
      "Church administrators, pastors, deacons, and volunteers in any denomination who handle weekly admin, communication, and event coordination.",
    downloadContentsPlan: [
      "01-announcement-sheet.pdf — A4 Sunday bulletin (2 layouts)",
      "02-church-letters.pdf — 10 complete letter templates",
      "03-attendance-tithe-forms.pdf — register layouts weekly + monthly",
      "04-whatsapp-broadcasts.pdf — 20+ service and event announcements",
      "05-event-checklist.pdf — 40-item church event planning guide",
      "06-newsletter-template.pdf — 1-page and 2-page layouts",
      "07-prayer-request-form.pdf — printable + digital version",
      "08-volunteer-roster.pdf — weekly and monthly formats",
    ],
    pdfs: [
      { label: "Sunday announcement sheet (2 layouts)", file: "/downloads/pdfs/church-admin-kit/announcement-sheet.pdf" },
      { label: "10 church letter templates", file: "/downloads/pdfs/church-admin-kit/church-letters.pdf" },
      { label: "Attendance and tithe forms", file: "/downloads/pdfs/church-admin-kit/attendance-tithe-forms.pdf" },
      { label: "WhatsApp broadcast scripts (20+)", file: "/downloads/pdfs/church-admin-kit/whatsapp-broadcasts.pdf" },
      { label: "Event planning checklist (40 items)", file: "/downloads/pdfs/church-admin-kit/event-checklist.pdf" },
    ],
    publishedAt: "2026-08-19",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/church-admin-kit.zip",
    fileName: "church-admin-kit.zip",
    fileSize: "8 PDFs in ZIP",
    seoTitle: "Church Admin Kit – Announcement Sheets, Letters & Forms for Churches",
    seoDescription:
      "Complete church administration kit — Sunday bulletin templates, 10 letter formats, attendance forms, WhatsApp scripts, and event planning checklist. Free.",
  },

  /* ── 7. Shop + POS Starter Pack ─────────────────────── */
  {
    id: "dp-pos",
    slug: "shop-pos-starter-pack",
    name: "Shop + POS Starter Pack",
    tagline: "Free POS planning notes. For live billing, use Ebenezer SaaS.",
    description:
      "Planning documentation for a shop billing system: UI notes, invoice samples, and a buy-vs-build checklist. This is not POS software. For a working billing app, open Ebenezer SaaS.",
    story:
      "Made for shop owners and developers who need a clear, complete structure before committing to a POS system — so they know exactly what screens, flows, and formats they need before spending money or time.",
    category: "Business",
    productType: "documentation",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1556740738-b6a63e62c1d5"),
    gallery: [
      U("photo-1556740738-b6a63e62c1d5"),
      U("photo-1441986300917-64674bd600d8"),
      U("photo-1556742111-a301076d9d18"),
      U("photo-1556741533-6e6a62bd8b49"),
    ],
    features: [
      "Screen-by-screen UI blueprint — billing, stock, customers, reports",
      "Sample invoice, quotation, and receipt formats (A4 and thermal)",
      "Stock-in / stock-out process flow diagram",
      "Staff roles and permission structure guide",
      "Customer data fields and history flow",
      "End-of-day closing process checklist",
      "Buy vs build decision framework",
      "Top 10 POS software comparison guide",
    ],
    includes: [
      "UI blueprint PDF — 12 annotated screen diagrams with field labels",
      "Invoice and receipt samples PDF — A4 service, A4 product, 80mm thermal",
      "Stock flow diagram PDF — receiving, tracking, and alerting",
      "Staff roles guide PDF — owner, manager, cashier, stock clerk permissions",
      "Customer flow PDF — capture, history, credit, and loyalty tracking",
      "End-of-day process checklist PDF — 18-step daily closing guide",
      "Buy vs build checklist PDF — 24-question decision framework",
      "POS software guide PDF — 10 options compared (features and price)",
    ],
    compatibility: ["Any POS or billing platform", "No-code tools", "Custom software reference", "Figma", "PDF"],
    license: ["Personal License", "Commercial License — use for client projects"],
    whoItIsFor: "Shop owners planning to digitize billing, developers and students building a POS project, and consultants advising small retailers.",
    downloadContentsPlan: [
      "01-ui-blueprint.pdf — 12 screen diagrams annotated",
      "02-invoice-samples.pdf — A4 service, A4 product, 80mm thermal",
      "03-stock-flow.pdf — receive, track, alert process diagram",
      "04-staff-roles.pdf — permissions by role (owner to cashier)",
      "05-customer-flow.pdf — capture, history, credit tracking",
      "06-end-of-day-checklist.pdf — 18-step daily closing",
      "07-buy-vs-build.pdf — 24-question decision framework",
      "08-pos-comparison.pdf — 10 POS options compared",
    ],
    pdfs: [
      { label: "UI blueprint", file: "/downloads/pdfs/shop-pos-starter-pack/ui-blueprint.pdf" },
      { label: "Invoice + receipt samples", file: "/downloads/pdfs/shop-pos-starter-pack/invoice-samples.pdf" },
      { label: "POS selection checklist", file: "/downloads/pdfs/shop-pos-starter-pack/pos-selection-checklist.pdf" },
    ],
    publishedAt: "2026-08-10",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/shop-pos-starter-pack.zip",
    fileName: "shop-pos-starter-pack.zip",
    fileSize: "8 PDFs in ZIP",
    seoTitle: "Shop + POS Starter Pack – Billing System Blueprint for Small Shops",
    seoDescription:
      "Complete POS planning kit — UI blueprints, invoice formats, stock flow, staff roles, and buy-vs-build checklist. Free for shops, developers, and consultants.",
  },

  /* ── 8. Travel Enquiry Pack ──────────────────────────── */
  {
    id: "dp-travel",
    slug: "travel-enquiry-pack",
    name: "Travel Agent Enquiry & Lead Kit",
    tagline: "Free PDFs for forms, follow-ups, quotes, and lead tracking.",
    description:
      "A complete lead management kit for travel agents and tour operators worldwide. Contains detailed enquiry forms, WhatsApp follow-up message sequences, quotation formats, a lead tracker sheet, a customer information checklist, and a guide to closing tour bookings over WhatsApp and phone without pressure tactics.",
    story:
      "Most small travel agents lose 60–70% of their enquiries because there is no system to capture and follow up. Enquiries come in on WhatsApp, calls go unanswered, and leads get forgotten. This kit builds a simple system that any solo or small travel agent can run without software.",
    category: "Travel",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1488646953014-85cb44e25828"),
    gallery: [
      U("photo-1488646953014-85cb44e25828"),
      U("photo-1436491865332-7a61a109cc05"),
      U("photo-1503220317375-aaad61436b1b"),
      U("photo-1526772662000-3f88f10405ff"),
    ],
    features: [
      "Detailed travel enquiry form — 24 fields capturing trip requirements properly",
      "WhatsApp follow-up sequence — Day 1, Day 3, Day 7 messages",
      "Tour quotation format with terms, inclusions, and exclusions",
      "Lead tracker sheet — Google Sheets template with status tracking",
      "Customer information checklist — passport, ID, dietary, special needs",
      "Closing scripts — how to confirm a booking without pressure",
      "Deposit and payment confirmation message templates",
      "Post-trip review request scripts",
    ],
    includes: [
      "Travel enquiry form PDF — printable + Google Form field list (24 fields)",
      "WhatsApp follow-up sequence PDF — 9 messages across 3 follow-up stages",
      "Tour quotation template PDF — inclusions, exclusions, terms, payment",
      "Lead tracker sheet PDF — with CSV/Google Sheets import instructions",
      "Customer info checklist PDF — documents, dietary, special requirements",
      "Closing scripts PDF — 6 proven booking confirmation approaches",
      "Deposit confirmation message pack PDF — 5 payment confirmation templates",
      "Review request script PDF — post-trip feedback collection",
    ],
    compatibility: ["Google Forms", "Google Sheets", "Excel", "WhatsApp Business", "PDF", "Any phone"],
    license: ["Personal License", "Commercial License — use for your agency clients"],
    whoItIsFor: "Solo travel agents, small tour operators, and travel agency staff worldwide who take enquiries over WhatsApp, phone, or walk-in.",
    downloadContentsPlan: [
      "01-enquiry-form.pdf — 24-field travel enquiry form (printable + Google Form list)",
      "02-whatsapp-sequence.pdf — 9-message follow-up across 3 stages",
      "03-quotation-template.pdf — with inclusions, exclusions, terms",
      "04-lead-tracker.pdf — sheet with CSV import instructions",
      "05-customer-checklist.pdf — documents + dietary + special needs",
      "06-closing-scripts.pdf — 6 booking confirmation approaches",
      "07-deposit-confirmations.pdf — 5 payment message templates",
      "08-review-requests.pdf — post-trip feedback scripts",
    ],
    pdfs: [
      { label: "Travel enquiry form (24 fields)", file: "/downloads/pdfs/travel-enquiry-pack/enquiry-form.pdf" },
      { label: "WhatsApp follow-up sequence (9 messages)", file: "/downloads/pdfs/travel-enquiry-pack/whatsapp-scripts.pdf" },
      { label: "Tour quotation template", file: "/downloads/pdfs/travel-enquiry-pack/quotation-template.pdf" },
      { label: "Closing scripts (6 approaches)", file: "/downloads/pdfs/travel-enquiry-pack/whatsapp-scripts.pdf" },
      { label: "Review request scripts", file: "/downloads/pdfs/travel-enquiry-pack/quotation-template.pdf" },
    ],
    publishedAt: "2026-08-09",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/travel-enquiry-pack.zip",
    fileName: "travel-enquiry-pack.zip",
    fileSize: "8 PDFs in ZIP",
    seoTitle: "Travel Agent Enquiry Kit – Lead Forms, Follow-Up Scripts & Closing Templates",
    seoDescription:
      "Complete travel agent lead kit — 24-field enquiry form, WhatsApp follow-up sequences, tour quotation template, and closing scripts. Free download.",
  },

  /* ── 9. Digital Business Playbook ───────────────────── */
  {
    id: "dp-playbook",
    slug: "digital-business-playbook",
    name: "Digital Business Playbook",
    tagline: "The honest, practical guide to taking your small business online — no jargon.",
    description:
      "A comprehensive ebook for small business owners who want to start selling and promoting online but do not know where to start. Covers platform selection, pricing your offer for online, setting up WhatsApp Business, creating a basic social media plan, building trust online, handling online payments, and the most common costly mistakes to avoid. Written in plain language with real examples from small businesses in India, Africa, and Southeast Asia.",
    story:
      "Written because most 'go digital' advice online is either too advanced, too expensive, or written for Western businesses. This playbook is for the shop owner in Coimbatore, the tailor in Nairobi, the travel agent in Manila — people building real businesses in real markets.",
    category: "Free Resources",
    productType: "ebook",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1454165804606-c3d57bc86b40"),
    gallery: [
      U("photo-1454165804606-c3d57bc86b40"),
      U("photo-1434030216411-0b793f4b4173"),
      U("photo-1516321318423-f06f85e504b3"),
    ],
    features: [
      "Chapter 1 — Understanding the real opportunity (what digital means for your business)",
      "Chapter 2 — Choosing the right platform (WhatsApp, Instagram, website, or all three?)",
      "Chapter 3 — Pricing your product or service for online customers",
      "Chapter 4 — WhatsApp Business: the complete setup guide",
      "Chapter 5 — Your first 30 days on social media",
      "Chapter 6 — Building trust online (reviews, photos, communication)",
      "Chapter 7 — Online payments — which options to use and how to explain them",
      "Chapter 8 — 12 mistakes small businesses make and how to avoid them",
    ],
    includes: [
      "Full ebook PDF — 8 chapters, printable and phone-friendly",
      "7-day action checklist PDF — first week task list with daily priorities",
      "30-day social media plan PDF — content ideas for first month",
      "Platform comparison guide PDF — WhatsApp, Instagram, Facebook, website vs shop app",
      "Pricing for online guide PDF — how to adjust your prices for digital sales",
      "WhatsApp Business quick-setup card PDF — one-page step guide",
    ],
    compatibility: ["PDF on phone", "Tablet", "Computer", "Kindle", "Print"],
    license: ["Personal License", "Team/Business License — share with your staff"],
    whoItIsFor:
      "Small shop owners, service providers, home businesses, and first-time founders in any country who are ready to go online but do not know where to start.",
    downloadContentsPlan: [
      "01-digital-business-playbook.pdf — full 8-chapter ebook",
      "02-7-day-checklist.pdf — first week task list",
      "03-30-day-social-plan.pdf — content ideas for first month",
      "04-platform-comparison.pdf — WhatsApp vs Instagram vs website",
      "05-pricing-for-online.pdf — adjusting prices for digital",
      "06-whatsapp-quickstart.pdf — one-page setup card",
    ],
    pdfs: [
      { label: "Full ebook", file: "/downloads/pdfs/digital-business-playbook/digital-business-playbook.pdf" },
      { label: "7-day action checklist", file: "/downloads/pdfs/digital-business-playbook/7-day-checklist.pdf" },
      { label: "30-day social media plan", file: "/downloads/pdfs/digital-business-playbook/7-day-checklist.pdf" },
      { label: "Platform comparison guide", file: "/downloads/pdfs/digital-business-playbook/digital-business-playbook.pdf" },
    ],
    publishedAt: "2026-08-08",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/digital-business-playbook.zip",
    fileName: "digital-business-playbook.zip",
    fileSize: "6 PDFs in ZIP",
    seoTitle: "Digital Business Playbook – Guide for Small Businesses Going Online",
    seoDescription:
      "Honest, practical ebook for small business owners going digital. 8 chapters covering platforms, WhatsApp Business, pricing, social media, and common mistakes.",
  },

  /* ── 10. Brand Kit Essentials ────────────────────────── */
  {
    id: "dp-brand",
    slug: "brand-kit-essentials",
    name: "Brand Kit Essentials",
    tagline: "Free color guides, fonts, and logo rules.",
    description:
      "A complete starter brand kit that gives any small business a consistent, professional visual identity without hiring a designer. Covers everything from color palette selection to font pairing, logo placement rules, social media post templates, business card layout guide, and a brand consistency checklist you can hand to anyone who creates materials for your business.",
    story:
      "Most small businesses post with random fonts and mismatched colors on every platform, which makes them look unprofessional — even when their product is excellent. This kit gives any owner a simple, fixed system that makes everything look intentional and consistent.",
    category: "Creator",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1561070791-2526d30994b5"),
    gallery: [
      U("photo-1561070791-2526d30994b5"),
      U("photo-1558655146-d09347e92766"),
      U("photo-1618005182384-a83a8bd57fbe"),
      U("photo-1542744173-8eaa3c4c0bb1"),
    ],
    features: [
      "Color palette selection guide — primary, secondary, and neutral combinations",
      "Font pairing guide — 8 pairs that work for small businesses",
      "Logo placement and sizing rules — what to do and not do",
      "Social media post structure — 4 templates for Instagram and Facebook",
      "Business card layout guide — what to include and how to format",
      "Brand voice guide — how to write consistently for your business",
      "Brand consistency checklist — 20 things to check on any material",
      "Quick-reference brand card — one-page summary to share with anyone",
    ],
    includes: [
      "Brand guide PDF — colors, fonts, logo rules, voice, and examples",
      "Color palette selection guide PDF — step-by-step color choice for any business",
      "Font pairing guide PDF — 8 combinations with where to use each",
      "Social post templates PDF — 4 layouts for Instagram and Facebook",
      "Business card layout guide PDF — 3 formats for different business types",
      "Brand consistency checklist PDF — 20-item quality check",
      "Quick-reference brand card PDF — one-page summary to share with staff or designers",
    ],
    compatibility: ["Canva", "Figma", "Adobe Express", "Microsoft Word", "Google Slides", "Any print shop"],
    license: ["Personal License", "Commercial License — use for client brand projects"],
    whoItIsFor: "Small business owners, shop owners, service providers, freelancers, and creators who want a consistent brand without the cost of a designer.",
    downloadContentsPlan: [
      "01-brand-guide.pdf — colors, fonts, logo, voice",
      "02-color-palette-guide.pdf — color selection step-by-step",
      "03-font-pairing-guide.pdf — 8 combinations with usage guide",
      "04-social-templates.pdf — 4 Instagram and Facebook layouts",
      "05-business-card-guide.pdf — 3 formats for different businesses",
      "06-consistency-checklist.pdf — 20-item quality check",
      "07-brand-card.pdf — one-page summary for staff or designers",
    ],
    pdfs: [
      { label: "Brand guide", file: "/downloads/pdfs/brand-kit-essentials/brand-guide.pdf" },
      { label: "Color palette selection guide", file: "/downloads/pdfs/brand-kit-essentials/brand-guide.pdf" },
      { label: "Font pairing guide (8 combinations)", file: "/downloads/pdfs/brand-kit-essentials/brand-guide.pdf" },
      { label: "Social post templates (4 layouts)", file: "/downloads/pdfs/brand-kit-essentials/social-templates.pdf" },
      { label: "Brand consistency checklist", file: "/downloads/pdfs/brand-kit-essentials/social-templates.pdf" },
    ],
    publishedAt: "2026-08-07",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/brand-kit-essentials.zip",
    fileName: "brand-kit-essentials.zip",
    fileSize: "7 PDFs in ZIP",
    seoTitle: "Brand Kit Essentials – Starter Brand System for Small Businesses",
    seoDescription:
      "Free brand kit with color guide, font pairings, logo rules, social templates, and consistency checklist. Professional look without hiring a designer.",
  },

  /* ── 11. Free Enquiry Form Kit ───────────────────────── */
  {
    id: "dp-free-form",
    slug: "free-enquiry-form-kit",
    name: "Free Business Enquiry Form Kit",
    tagline: "A professional enquiry form any business can use — printable and digital versions included.",
    description:
      "A genuinely useful, free enquiry form kit for any small business. Contains a detailed printable form, a digital Google Form field list, a WhatsApp enquiry script, and a simple follow-up process guide. Works for any business type — shop, service, clinic, event, or freelance.",
    story:
      "Every business needs a way to properly capture what a customer wants. Most use a scrap of paper or a scattered WhatsApp chat. This form gives any business a professional, complete capture method — free, with no strings attached.",
    category: "Free Resources",
    productType: "free_resource",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    image: U("photo-1586281380349-632531db7ed4"),
    gallery: [
      U("photo-1586281380349-632531db7ed4"),
      U("photo-1450101499163-c8848c66ca85"),
      U("photo-1454165804606-c3d57bc86b40"),
    ],
    features: [
      "Detailed printable enquiry form — 18 fields covering any business type",
      "Google Form field list — paste directly into Google Forms",
      "WhatsApp enquiry script — how to ask the right questions on chat",
      "Follow-up process guide — what to do after you receive an enquiry",
      "Industry-specific field suggestions — shop, service, clinic, event, freelance",
    ],
    includes: [
      "Printable enquiry form PDF — 18-field universal form (A4)",
      "Google Forms field list PDF — copy-paste field labels and types",
      "WhatsApp enquiry script PDF — structured question sequence for chat",
      "Follow-up process guide PDF — simple 4-step enquiry response system",
      "Industry field suggestions PDF — extra fields for 5 business types",
    ],
    compatibility: ["PDF", "Google Forms", "Google Docs", "Microsoft Word", "Any printer", "WhatsApp"],
    license: ["Free — personal and commercial use, no restrictions"],
    whoItIsFor: "Any small business, freelancer, or service provider who needs a proper way to capture and understand customer enquiries.",
    downloadContentsPlan: [
      "01-enquiry-form.pdf — 18-field universal form",
      "02-google-form-fields.pdf — copy-paste into Google Forms",
      "03-whatsapp-script.pdf — structured chat question sequence",
      "04-follow-up-guide.pdf — 4-step response system",
      "05-industry-fields.pdf — extra fields for 5 business types",
    ],
    pdfs: [
      { label: "Printable enquiry form (18 fields)", file: "/downloads/pdfs/free-enquiry-form-kit/enquiry-form.pdf" },
      { label: "Google Forms field list", file: "/downloads/pdfs/free-enquiry-form-kit/digital-fields.pdf" },
      { label: "WhatsApp enquiry script", file: "/downloads/pdfs/free-enquiry-form-kit/digital-fields.pdf" },
      { label: "Follow-up process guide", file: "/downloads/pdfs/free-enquiry-form-kit/enquiry-form.pdf" },
    ],
    publishedAt: "2026-08-01",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/free-enquiry-form-kit.zip",
    fileName: "free-enquiry-form-kit.zip",
    fileSize: "5 PDFs in ZIP",
    seoTitle: "Free Business Enquiry Form Kit – Printable + Google Form + WhatsApp Script",
    seoDescription:
      "Free enquiry form kit for any small business. Printable A4 form, Google Forms field list, WhatsApp script, and follow-up guide. No cost, no signup.",
  },

  /* ── 12. Creator Bundle ──────────────────────────────── */
  {
    id: "dp-bundle",
    slug: "creator-bundle",
    name: "Creator Starter Bundle",
    tagline: "Free bundle of three starter resource packs (PDFs).",
    description:
      "Combines the Creator Landing planning pack, Brand Kit notes, and Digital Business Playbook. These are supporting PDFs, not coded websites or Canva files.",
    story:
      "Most people buy courses and tools before they have a basic, consistent online presence. This bundle gives you the three fundamentals first — free — so your next steps actually work.",
    category: "Bundles",
    productType: "bundle",
    accessMethod: "download",
    fileFormats: ["PDF", "ZIP"],
    version: "1.0",
    price: 0,
    badge: "FREE",
    isFree: true,
    isBundle: true,
    bundleItems: ["dp-landing", "dp-brand", "dp-playbook"],
    image: U("photo-1522202176988-66273c2fd55f"),
    gallery: [
      U("photo-1522202176988-66273c2fd55f"),
      U("photo-1507238691740-187a5b1d37b8"),
      U("photo-1561070791-2526d30994b5"),
      U("photo-1454165804606-c3d57bc86b40"),
    ],
    features: [
      "Creator Landing Page Kit — 7 PDFs covering layout, copy, and launch checklist",
      "Brand Kit Essentials — 7 PDFs covering colors, fonts, logo, and social templates",
      "Digital Business Playbook — 6 PDFs including full 8-chapter ebook",
      "20 total PDFs across all three kits",
      "Structured to be used in order: brand first, then landing page, then playbook",
      "All files open in your browser before download",
    ],
    includes: [
      "Everything in Creator Landing Page Kit (7 PDFs)",
      "Everything in Brand Kit Essentials (7 PDFs)",
      "Everything in Digital Business Playbook (6 PDFs)",
      "Bundle contents index PDF — what's inside and what order to read",
      "ZIP with all 20+ PDFs organised in folders",
    ],
    compatibility: ["Figma", "Canva", "HTML", "Webflow", "PDF", "Printable"],
    license: ["Personal License", "Commercial License — use for client projects"],
    whoItIsFor:
      "Creators, coaches, freelancers, and small business owners launching or growing their online presence who want a solid foundation before investing in tools.",
    downloadContentsPlan: [
      "00-bundle-index.pdf — contents and reading order",
      "creator-landing-kit/ — 7 PDFs (layout, copy, checklists)",
      "brand-kit-essentials/ — 7 PDFs (colors, fonts, templates)",
      "digital-business-playbook/ — 6 PDFs (ebook + guides)",
    ],
    pdfs: [
      { label: "Bundle contents index", file: "/downloads/pdfs/creator-bundle/bundle-contents.pdf" },
      { label: "Landing page layout guide", file: "/downloads/pdfs/creator-landing-kit/layout-guide.pdf" },
      { label: "Brand guide", file: "/downloads/pdfs/brand-kit-essentials/brand-guide.pdf" },
      { label: "Business playbook ebook", file: "/downloads/pdfs/digital-business-playbook/digital-business-playbook.pdf" },
    ],
    publishedAt: "2026-08-12",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/creator-bundle.zip",
    fileName: "creator-bundle.zip",
    fileSize: "Starter PDFs from 3 kits",
    seoTitle: "Creator Starter Bundle – Free Planning Packs",
    seoDescription:
      "Free bundle of landing planning notes, brand notes, and a digital business playbook. Supporting PDFs, not coded websites.",
  },

  /* ── 13. Invoice Generator (real web tool) ───────────── */
  {
    id: "dp-invoice-gen",
    slug: "invoice-generator",
    name: "Invoice Generator",
    tagline: "Fill, preview, and print a professional invoice in your browser.",
    description:
      "A live invoice tool for shops and freelancers. Add your business details, customer, tax, and line items. Totals calculate instantly. Print or save as PDF from your browser. This is a usable tool — not a PDF of tips.",
    story:
      "Most small shops still type invoices in Word. This generator gives a clean invoice in minutes, with GST-ready tax fields, without installing software.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web browser"],
    fileFormats: ["Print", "PDF (browser print)"],
    version: "1.0",
    updatePolicy: "Updated in the cloud. Open the same URL for the latest version.",
    setupRequirements: "Any modern browser. No account needed to try.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/invoice-generator",
    externalCta: "Open invoice generator",
    image: U("photo-1554224155-6726b3ff858f"),
    gallery: [
      U("photo-1554224155-6726b3ff858f"),
      U("photo-1460925895917-afdab827c52f"),
      U("photo-1450101499163-c8848c66ca85"),
    ],
    features: [
      "Live preview while you type",
      "Line items with quantity, rate, and tax",
      "Automatic subtotal, tax, and grand total",
      "Print / Save as PDF from the browser",
      "Works on phone and desktop",
    ],
    includes: [
      "Browser invoice generator (open instantly)",
      "Print-ready A4 layout",
      "GST/VAT tax field",
      "No install, no signup to start",
    ],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari", "Mobile browsers"],
    license: ["Free to use for your business invoices"],
    whoItIsFor: "Shops, freelancers, and service providers who need a clean invoice today.",
    faq: [
      {
        q: "Do I need an account?",
        a: "No. Open the tool and start typing. Print or save as PDF from your browser.",
      },
      {
        q: "Is my invoice data stored on your server?",
        a: "No. The form runs in your browser. Clear the page and the data is gone unless you printed it.",
      },
    ],
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Invoice Generator – Print GST Invoices in Browser",
    seoDescription:
      "Free online invoice generator for shops and freelancers. Add items, tax, and print or save as PDF. No install.",
  },

  /* ── 14. Quotation Generator ─────────────────────────── */
  {
    id: "dp-quote-gen",
    slug: "quotation-generator",
    name: "Quotation Generator",
    tagline: "Create a client quotation you can print or send today.",
    description:
      "A live quotation tool: company details, client, validity date, line items, and terms. Totals calculate as you type. Print or save as PDF. This is a usable generator, not a quotation-writing guide.",
    story:
      "Travel agents, contractors, and service businesses lose time remaking quotes in Word. This tool gives a professional quote layout in one screen.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web browser"],
    fileFormats: ["Print", "PDF (browser print)"],
    version: "1.0",
    updatePolicy: "Cloud updates on the same URL.",
    setupRequirements: "Any modern browser.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/quotation-generator",
    externalCta: "Open quotation generator",
    image: U("photo-1454165804606-c3d57bc86b40"),
    gallery: [
      U("photo-1454165804606-c3d57bc86b40"),
      U("photo-1556742049-0cfed4f6a45d"),
    ],
    features: [
      "Quote number and validity date",
      "Line items with tax",
      "Notes / terms block",
      "Print-ready layout",
    ],
    includes: [
      "Browser quotation generator",
      "Print / Save as PDF",
      "Terms and validity fields",
    ],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari", "Mobile browsers"],
    license: ["Free to use for your business quotations"],
    whoItIsFor: "Travel agents, contractors, agencies, and any business that sends quotes.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Quotation Generator – Print Client Quotes Online",
    seoDescription:
      "Free online quotation generator. Add items, validity, and terms, then print or save as PDF.",
  },

  /* ── 15. Restaurant website template ─────────────────── */
  {
    id: "dp-rest-site",
    slug: "restaurant-website-template",
    name: "Restaurant Website Template",
    tagline: "A complete 6-page restaurant site with a filterable menu, gallery, real photos and a working reservation form.",
    description:
      "A finished, multi-page restaurant website for bistros, cafés and neighbourhood restaurants. Home with tonight's dishes, a full menu page with Starters / Mains / Sweets filters, about page with opening hours, photo gallery, a reservation page with date, party size and validation, and a 404 page. Warm wine-and-cream editorial design, working mobile menu, 10 licensed photos stored locally, and a form that works with email or Formspree. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a starter skeleton that was not good enough, so we replaced it with a complete demo restaurant (Harbour & Hearth) you can rename, re-price and launch.",
    category: "Website Templates",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the restaurant name, dishes, prices and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["restaurant", "cafe", "menu", "reservation", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/restaurant-website-template/index.html",
    demoUrl: "/downloads/packs/restaurant-website-template/index.html",
    faq: [
      {
        q: "How do I change the menu and prices?",
        a: "Open menu.html. Each dish is one list item with a name, short description and price inside a Starters, Mains or Sweets block. Copy a line to add a dish; the filter buttons keep working automatically.",
      },
      {
        q: "How do reservations reach me?",
        a: "By default the reservation form opens the guest's email app with the booking details filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and bookings arrive in your inbox without leaving the page.",
      },
      {
        q: "Does it work on phones?",
        a: "Yes. Every page is responsive with a hamburger menu on phones and tablets. We tested it at phone and desktop widths with no broken links or console errors.",
      },
      {
        q: "Are the photos licensed?",
        a: "Yes. All 10 photos are from Unsplash under the Unsplash License, saved locally in the ZIP with credits in CREDITS.md. The restaurant, dishes and reviews are fictional demo content.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1517248135467-4c7edcad34c4"),
    gallery: [
      U("photo-1517248135467-4c7edcad34c4"),
      U("photo-1414235077428-338989a2e8c0"),
    ],
    features: [
      "6 pages: home, menu, about, gallery, reserve, 404",
      "Menu page with Starters / Mains / Sweets filter buttons",
      "Reservation form: date, party size, validation, email or Formspree delivery",
      "Responsive layout with a working hamburger menu",
      "Optional WhatsApp button, set in one config file",
      "10 licensed Unsplash photos stored locally (WebP)",
      "Accessible: contrast 4.5:1+, alt text, focus styles, skip link",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, menu, about, gallery, reserve and 404 pages",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 10 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "menu.html",
      "about.html",
      "gallery.html",
      "reserve.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (10 photos, icons, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host", "Netlify", "GitHub Pages", "cPanel", "Local browser"],
    license: ["Use for one website (yours or one client)"],
    whoItIsFor: "Restaurant, bistro, café and cloud-kitchen owners who want a finished website, not a guide.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/restaurant-website-template.zip",
    fileName: "restaurant-website-template.zip",
    fileSize: "740 KB ZIP",
    screenshots: [
      { src: "/store-previews/restaurant-website-template/home.webp", alt: "Restaurant template home page on desktop" },
      { src: "/store-previews/restaurant-website-template/mobile.webp", alt: "Restaurant template on a phone, showing the open mobile menu" },
      { src: "/store-previews/restaurant-website-template/menu.webp", alt: "Menu page with Starters, Mains and Sweets filter buttons" },
      { src: "/store-previews/restaurant-website-template/gallery.webp", alt: "Photo gallery page" },
      { src: "/store-previews/restaurant-website-template/reserve.webp", alt: "Reservation page with date, party size and validated form" },
    ],
    seoTitle: "Free Restaurant Website Template (6 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page restaurant website template in HTML, CSS and JS: filterable menu, gallery, reservation form, mobile menu, licensed photos and SEO files.",
  },

  /* ── 16. Travel agency website template ──────────────── */
  {
    id: "dp-travel-site",
    slug: "travel-agency-website-template",
    name: "Travel Agency Website Template",
    tagline: "A complete 10-page tour operator site with trip finder, day-by-day itineraries and a validated enquiry form.",
    description:
      "A finished, multi-page website for tour operators, travel agents and tailor-made trip planners. Home with a trip finder and traveller reviews, a trips page with Mountains / Coast / Culture / Adventure filters, four full trip pages with day-by-day itineraries, inclusions and a price card, destinations, about, an enquiry form (trip, start date, travellers, budget) with validation, and a 404 page. Photo-led ocean-blue and sunset-orange design, working mobile menu, 12 licensed photos stored locally. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a starter skeleton that was not good enough, so we replaced it with a complete demo agency (Northwind Journeys) you can rename, re-price and launch.",
    category: "Travel",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the agency name, trips, prices and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["travel", "tour operator", "itinerary", "enquiry", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/travel-agency-website-template/index.html",
    demoUrl: "/downloads/packs/travel-agency-website-template/index.html",
    faq: [
      {
        q: "How do I add a new trip?",
        a: "Copy one of the trip-*.html pages, edit the itinerary and price, add a card on trips.html and an option in the enquiry form. The README walks through it step by step.",
      },
      {
        q: "How do enquiries reach me?",
        a: "By default the enquiry form opens the traveller's email app with the trip, dates, group size and budget filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and enquiries arrive in your inbox without leaving the page. Trip pages pre-select the trip in the form.",
      },
      {
        q: "Can I keep WhatsApp as my main channel?",
        a: "Yes. Add your number in assets/js/config.js and a WhatsApp button appears on every page. Leave it empty and the button stays hidden.",
      },
      {
        q: "Are the photos licensed?",
        a: "Yes. All 12 photos are from Unsplash under the Unsplash License, saved locally in the ZIP with credits in CREDITS.md. Trips, prices and reviews are fictional demo content.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1488646953014-85cb44e25828"),
    gallery: [
      U("photo-1488646953014-85cb44e25828"),
      U("photo-1436491865332-7a61a109cc05"),
    ],
    features: [
      "10 pages: home, trips, 4 trip itineraries, destinations, about, enquire, 404",
      "Trip finder on the home page and Mountains / Coast / Culture / Adventure filters",
      "Trip pages with key facts, day-by-day itinerary, inclusions and price card",
      "Enquiry form: trip, start date, travellers, budget, with validation",
      "Responsive layout with a working hamburger menu",
      "Optional WhatsApp button, set in one config file",
      "12 licensed Unsplash photos stored locally (WebP)",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, trips, destinations, about, enquire and 404 pages",
      "4 trip pages (trip-*.html) with itineraries",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 12 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "trips.html",
      "trip-alpine-lakes.html, trip-coastal-villages.html, trip-castles-canals.html, trip-road-trip.html",
      "destinations.html",
      "about.html",
      "enquire.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (12 photos, icons, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host", "Netlify", "GitHub Pages", "cPanel"],
    license: ["Use for one website (yours or one client)"],
    whoItIsFor: "Travel agents, tour operators and trip planners who want a finished website they can edit.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/travel-agency-website-template.zip",
    fileName: "travel-agency-website-template.zip",
    fileSize: "1.1 MB ZIP",
    screenshots: [
      { src: "/store-previews/travel-agency-website-template/home.webp", alt: "Travel agency template home page with trip finder" },
      { src: "/store-previews/travel-agency-website-template/mobile.webp", alt: "Travel template on a phone, showing the open mobile menu" },
      { src: "/store-previews/travel-agency-website-template/trips.webp", alt: "Trips page with category filters and trip cards" },
      { src: "/store-previews/travel-agency-website-template/trip.webp", alt: "Trip page with day-by-day itinerary and price card" },
      { src: "/store-previews/travel-agency-website-template/enquire.webp", alt: "Enquiry form with trip, dates, travellers and budget" },
    ],
    seoTitle: "Free Travel Agency Website Template (10 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page travel agency website template in HTML, CSS and JS: trip finder, itineraries, enquiry form, mobile menu, licensed photos and SEO files.",
  },

  /* ── 17. Church website template ─────────────────────── */
  {
    id: "dp-church-site",
    slug: "church-website-template",
    name: "Church Website Template",
    tagline: "A complete 6-page church site with service times, beliefs, ministries, events calendar and a plan-a-visit form.",
    description:
      "A finished, multi-page website for churches and ministries. Home with this week's gatherings, welcome, ministries, a monthly verse and upcoming events; about page with story, beliefs and leadership; ministries page; events calendar with Worship / Prayer / Community / Youth filters; a plan-a-visit form with date, group size and validation; and a 404 page. Calm navy, ivory and gold design, working mobile menu, 9 licensed photos stored locally. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a starter skeleton that was not good enough, so we replaced it with a complete demo church (Grace Community Church) you can rename and launch.",
    category: "Church & Ministry",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the church name, service times, address, leaders and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["church", "ministry", "events", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/church-website-template/index.html",
    demoUrl: "/downloads/packs/church-website-template/index.html",
    faq: [
      {
        q: "How do I change service times and events?",
        a: "Service times sit in the home page bar and the footer. Each event on events.html is one block with a date, type, place and description; copy a block to add an event and the filters keep working.",
      },
      {
        q: "How do visit requests reach us?",
        a: "By default the plan-a-visit form opens the visitor's email app with their details filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and requests arrive in your inbox without leaving the page.",
      },
      {
        q: "Does it work on phones?",
        a: "Yes. Every page is responsive with a hamburger menu on phones and tablets. We tested it at phone and desktop widths with no broken links or console errors.",
      },
      {
        q: "Are the photos licensed?",
        a: "Yes. All 9 photos are from Unsplash under the Unsplash License, saved locally in the ZIP with credits in CREDITS.md. The church, leaders and events are fictional demo content.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1438032005730-c779502df39b"),
    gallery: [
      U("photo-1438032005730-c779502df39b"),
      U("photo-1505664194779-8beaceb5bf9b"),
    ],
    features: [
      "6 pages: home, about, ministries, events, plan a visit, 404",
      "Service-times bar and monthly verse block",
      "Beliefs and leadership sections",
      "Events calendar with Worship / Prayer / Community / Youth filters",
      "Plan-a-visit form: date, group size, interests, validation",
      "Responsive layout with a working hamburger menu",
      "9 licensed Unsplash photos stored locally (WebP)",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, about, ministries, events, visit and 404 pages",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 9 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "about.html",
      "ministries.html",
      "events.html",
      "visit.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (9 photos, icons, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host", "Netlify", "GitHub Pages", "cPanel"],
    license: ["Free for churches and ministries — one website"],
    whoItIsFor: "Churches, prayer groups and ministries that want a finished website they can edit.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/church-website-template.zip",
    fileName: "church-website-template.zip",
    fileSize: "1.1 MB ZIP",
    screenshots: [
      { src: "/store-previews/church-website-template/home.webp", alt: "Church template home page with service times" },
      { src: "/store-previews/church-website-template/mobile.webp", alt: "Church template on a phone, showing the open mobile menu" },
      { src: "/store-previews/church-website-template/about.webp", alt: "About page with beliefs and leadership" },
      { src: "/store-previews/church-website-template/events.webp", alt: "Events calendar with filter buttons" },
      { src: "/store-previews/church-website-template/visit.webp", alt: "Plan-a-visit form with date and group size" },
    ],
    seoTitle: "Free Church Website Template (6 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page church website template in HTML, CSS and JS: service times, beliefs, events calendar, plan-a-visit form, mobile menu and licensed photos.",
  },

  /* ── 18. QR Menu Generator ───────────────────────────── */
  {
    id: "dp-qr-menu",
    slug: "qr-menu-generator",
    name: "QR Menu Generator",
    tagline: "Build a digital restaurant menu and put a QR on every table.",
    description:
      "A live tool for cafes and restaurants: add categories and dishes, print a clean menu, and generate a QR code guests can scan. This is a working generator — not a PDF of menu tips.",
    story:
      "Paper menus go out of date every week. A QR menu lets you update prices once and reprint the code when needed.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web browser"],
    fileFormats: ["Print", "PDF (browser print)", "QR image"],
    version: "1.0",
    updatePolicy: "Cloud updates on the same URL.",
    setupRequirements: "Any modern browser. Optional: print QR on sticker paper.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["restaurant", "cafe", "qr", "menu", "hospitality"],
    difficulty: "beginner",
    demoUrl: "/tools/qr-menu-generator",
    faq: [
      {
        q: "Do I need an app on the phone?",
        a: "No. Guests use the camera QR scanner. You edit the menu in the browser.",
      },
      {
        q: "Where is my menu saved?",
        a: "The share link encodes the menu in the URL. For a long menu, use our restaurant website template and point the QR to that page.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/qr-menu-generator",
    externalCta: "Open QR menu tool",
    image: U("photo-1517248135467-4c7edcad34c4"),
    gallery: [U("photo-1517248135467-4c7edcad34c4"), U("photo-1559339352-11d035aa65de")],
    features: [
      "Categories and line items with prices",
      "Print / Save as PDF menu",
      "QR code for table stickers",
      "Copy shareable menu link",
    ],
    includes: ["Browser QR menu generator", "Print-ready menu layout", "QR image for tables"],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari", "Mobile browsers"],
    license: ["Free to use for your restaurant or cafe"],
    whoItIsFor: "Restaurants, cafes, bakeries, and food stalls that want a digital table menu.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free QR Menu Generator for Restaurants",
    seoDescription:
      "Build a digital restaurant menu, print it, and create a QR code for tables. Free browser tool from Ebenezer Store.",
  },

  /* ── 19. Expense Tracker ─────────────────────────────── */
  {
    id: "dp-expense",
    slug: "expense-tracker",
    name: "Expense Tracker",
    tagline: "Log shop expenses, see totals by category, export CSV.",
    description:
      "A browser expense tracker for small shops: date, category, note, and amount. Totals update live. Export CSV or print a report. Data stays on your device (localStorage).",
    story:
      "Many shop owners track expenses in a notebook and lose the picture at month end. This tool gives a clear total without installing software.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web"],
    fileFormats: ["CSV", "Print / PDF"],
    version: "1.0",
    updatePolicy: "Cloud updates on the same URL.",
    setupRequirements: "Any modern browser. Data is stored locally on the device.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["expenses", "shop", "accounting", "csv"],
    difficulty: "beginner",
    demoUrl: "/tools/expense-tracker",
    faq: [
      {
        q: "Is my data uploaded to a server?",
        a: "No. Expenses are saved in your browser only. Clearing site data will erase them — export CSV for backup.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/expense-tracker",
    externalCta: "Open expense tracker",
    image: U("photo-1554224154-26032ffc0d07"),
    gallery: [U("photo-1554224154-26032ffc0d07"), U("photo-1460925895917-afdab827c52f")],
    features: [
      "Categories with live totals",
      "CSV export",
      "Printable monthly-style report",
      "No account required",
    ],
    includes: ["Browser expense tracker", "CSV export", "Print report"],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari"],
    license: ["Free to use for your business"],
    whoItIsFor: "Shop owners, freelancers, and small teams tracking daily costs.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Expense Tracker – CSV Export in Browser",
    seoDescription:
      "Track shop expenses by category, export CSV, and print a report. Free browser tool. Data stays on your device.",
  },

  /* ── 20. SaaS landing template ───────────────────────── */
  {
    id: "dp-saas-land",
    slug: "saas-landing-website-template",
    name: "SaaS Landing Website Template",
    tagline: "A complete 9-page SaaS marketing site with pricing toggle, changelog, customer stories and a book-a-demo form.",
    description:
      "A finished, multi-page marketing website for software products and startups. Home with a product dashboard built in HTML (no fake screenshot), features, a pricing page with a monthly/yearly toggle, comparison table and FAQ, customer stories, a changelog with New / Improved / Fixed filters, about, a book-a-demo form with validation, privacy and 404 pages. Clean white-and-indigo design, working mobile menu, 5 licensed photos stored locally. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a four-page starter that was not good enough, so we replaced it with a complete demo product (Brightbook) you can rename, re-price and launch.",
    category: "Website Templates",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the demo name, text and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["saas", "startup", "landing page", "pricing", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/saas-landing-website-template/index.html",
    demoUrl: "/downloads/packs/saas-landing-website-template/index.html",
    faq: [
      {
        q: "How do I change the plans and prices?",
        a: "Open pricing.html. Each plan card has a monthly and yearly price in data attributes; the toggle switches between them. Edit the comparison table rows below to match.",
      },
      {
        q: "How do demo requests reach me?",
        a: "By default the form opens the visitor's email app with the details filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and requests arrive in your inbox without leaving the page.",
      },
      {
        q: "Is the dashboard on the home page an image?",
        a: "No. It is built with HTML and CSS, so it stays sharp on every screen and you can change the labels and numbers in a text editor.",
      },
      {
        q: "Are the photos and customers real?",
        a: "The 5 photos are from Unsplash under the Unsplash License, saved locally with credits in CREDITS.md. Brightbook, its customers and quotes are fictional demo content for you to replace.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1460925895917-afdab827c52f"),
    gallery: [U("photo-1460925895917-afdab827c52f"), U("photo-1551288049-bebda4e38f71")],
    features: [
      "9 pages: home, features, pricing, customers, changelog, about, contact, privacy, 404",
      "Pricing page with monthly / yearly toggle, comparison table and FAQ",
      "Changelog with New / Improved / Fixed filter buttons",
      "Book-a-demo form: company, team size, validation, email or Formspree delivery",
      "Responsive layout with a working hamburger menu",
      "Optional WhatsApp button, set in one config file",
      "5 licensed Unsplash photos stored locally (WebP)",
      "Accessible: contrast 4.5:1+, alt text, focus styles, skip link",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, features, pricing, customers, changelog, about, contact, privacy and 404 pages",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 5 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "features.html",
      "pricing.html",
      "customers.html",
      "changelog.html",
      "about.html",
      "contact.html",
      "privacy.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (5 photos, favicon.svg, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host", "Netlify", "GitHub Pages", "cPanel", "Local browser"],
    license: ["Use for one website (yours or one client)"],
    whoItIsFor: "Founders, product teams and freelancers who need a finished SaaS marketing site, not a starter.",
    publishedAt: "2026-10-09",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/saas-landing-website-template.zip",
    fileName: "saas-landing-website-template.zip",
    fileSize: "462 KB ZIP",
    screenshots: [
      { src: "/store-previews/saas-landing-website-template/home.webp", alt: "SaaS template home page with an HTML product dashboard" },
      { src: "/store-previews/saas-landing-website-template/mobile.webp", alt: "SaaS template on a phone, showing the open mobile menu" },
      { src: "/store-previews/saas-landing-website-template/pricing.webp", alt: "Pricing page with monthly and yearly toggle" },
      { src: "/store-previews/saas-landing-website-template/features.webp", alt: "Features page" },
      { src: "/store-previews/saas-landing-website-template/contact.webp", alt: "Book-a-demo form with validation" },
    ],
    seoTitle: "Free SaaS Landing Page Template (9 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page SaaS website template in HTML, CSS and JS: pricing toggle, changelog filter, customer stories, book-a-demo form, mobile menu and SEO files.",
  },

  /* ── 21. Portfolio template ──────────────────────────── */
  {
    id: "dp-portfolio",
    slug: "portfolio-website-template",
    name: "Portfolio Website Template",
    tagline: "A complete 12-page portfolio site with case studies, pricing, real photos and a working contact form.",
    description:
      "A complete, multi-page portfolio website for designers, developers, photographers and consultants. Home, work with filters, six case-study pages, services and pricing, about, contact and 404 pages. Fully responsive with a working mobile menu, accessible, SEO-ready, with 17 licensed photos and a contact form that works with email or Formspree. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a starter skeleton that was not good enough, so we replaced it with a finished site you can launch after changing the text and photos.",
    category: "Website Templates",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the demo text and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["portfolio", "freelancer", "creator", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/portfolio-website-template/index.html",
    demoUrl: "/downloads/packs/portfolio-website-template/index.html",
    faq: [
      {
        q: "Can I add my own projects and images?",
        a: "Yes. Each project is one card plus one case-study page. Copy them, swap the text and photos in assets/img, and the README shows exactly where to edit.",
      },
      {
        q: "How does the contact form send messages?",
        a: "By default it opens the visitor's email app with the message filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and messages arrive in your inbox without leaving the page.",
      },
      {
        q: "Does it work on phones?",
        a: "Yes. Every page is responsive and has a hamburger menu on phones and tablets. We tested it at 390 px and 1366 px widths with no layout overflow or console errors.",
      },
      {
        q: "Are the photos licensed?",
        a: "Yes. All 17 photos are from Unsplash under the Unsplash License, saved locally in the ZIP with credits in CREDITS.md. Demo names and numbers are fictional.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1498050108023-c5249f4df085"),
    gallery: [U("photo-1498050108023-c5249f4df085"), U("photo-1522542550221-31fd19575c2f")],
    features: [
      "12 pages: home, work, 6 case studies, services, about, contact, 404",
      "Responsive layout with a working hamburger menu",
      "Work filter (Branding / Product / Web)",
      "Contact form with validation, email or Formspree delivery",
      "Optional WhatsApp button, set in one config file",
      "17 licensed Unsplash photos stored locally (WebP)",
      "Accessible: contrast 4.5:1+, alt text, focus styles, skip link",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, work, services, about, contact and 404 pages",
      "6 case-study pages (project-*.html)",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 17 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "work.html",
      "project-mango-cafe.html … project-verdant.html (6 case studies)",
      "services.html",
      "about.html",
      "contact.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (17 photos, icons, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host"],
    license: ["Use for one website (yours or one client)"],
    whoItIsFor: "Freelancers, designers, photographers, and creators.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/portfolio-website-template.zip",
    fileName: "portfolio-website-template.zip",
    fileSize: "1.2 MB ZIP",
    screenshots: [
      { src: "/store-previews/portfolio-website-template/home.webp", alt: "Portfolio template home page on desktop" },
      { src: "/store-previews/portfolio-website-template/mobile.webp", alt: "Portfolio template on a phone, showing the open mobile menu and contact form" },
      { src: "/store-previews/portfolio-website-template/work.webp", alt: "Work page with project filter buttons and case-study cards" },
      { src: "/store-previews/portfolio-website-template/case-study.webp", alt: "Case-study page with project details and results" },
      { src: "/store-previews/portfolio-website-template/contact.webp", alt: "Contact page with validated form" },
    ],
    seoTitle: "Free Portfolio Website Template (12 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page portfolio website template in HTML, CSS and JS: case studies, pricing, contact form, mobile menu, licensed photos and SEO files.",
  },

  /* ── 22. Agency template ─────────────────────────────── */
  {
    id: "dp-agency",
    slug: "agency-website-template",
    name: "Agency Website Template",
    tagline: "A complete 9-page studio site with a filterable work grid, three case studies, services with budgets and a project brief form.",
    description:
      "A finished, multi-page website for design studios, creative agencies and freelance teams. Home with selected work and client list, a work page with Branding / Digital / Campaign filters, three full case studies with challenge, approach and results, services with starting budgets and FAQ, a studio page with the team, a project-brief form (project type, budget, start month) with validation, and a 404 page. Editorial paper-and-vermilion design with large type, working mobile menu, 13 licensed photos stored locally. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a starter skeleton that was not good enough, so we replaced it with a complete demo studio (Fieldwork) you can rename and fill with your own work.",
    category: "Website Templates",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the demo name, text and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["agency", "studio", "portfolio", "case study", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/agency-website-template/index.html",
    demoUrl: "/downloads/packs/agency-website-template/index.html",
    faq: [
      {
        q: "How do I add a new case study?",
        a: "Copy one of the case-*.html pages, replace the text and photos, then add a card to work.html with the right data-category so the filter picks it up. The README walks through it.",
      },
      {
        q: "How do project briefs reach me?",
        a: "By default the form opens the visitor's email app with the brief filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and briefs arrive in your inbox without leaving the page.",
      },
      {
        q: "Can I change the colours and fonts?",
        a: "Yes. The colours, fonts and spacing are variables at the top of assets/css/style.css. Change the accent colour once and the whole site follows.",
      },
      {
        q: "Are the photos and clients real?",
        a: "The 13 photos are from Unsplash under the Unsplash License, saved locally with credits in CREDITS.md. Fieldwork, its clients, projects and quotes are fictional demo content for you to replace.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1556761175-5973dc0f32e7"),
    gallery: [U("photo-1556761175-5973dc0f32e7"), U("photo-1542744173-8e2bd736161e")],
    features: [
      "9 pages: home, work, 3 case studies, services, studio, contact, 404",
      "Work page with Branding / Digital / Campaign filter buttons",
      "Three case-study pages with challenge, approach and results",
      "Project-brief form: type, budget, start month, validation, email or Formspree delivery",
      "Responsive layout with a working hamburger menu",
      "Optional WhatsApp button, set in one config file",
      "13 licensed Unsplash photos stored locally (WebP)",
      "Accessible: contrast 4.5:1+, alt text, focus styles, skip link",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, work, three case studies, services, about, contact and 404 pages",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 13 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "work.html",
      "case-monsoon-coffee.html, case-atlas-architects.html, case-loom-thread.html",
      "services.html",
      "about.html",
      "contact.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (13 photos, favicon.svg, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host", "Netlify", "GitHub Pages", "cPanel", "Local browser"],
    license: ["Use for one website (yours or one client)"],
    whoItIsFor: "Design studios, creative agencies and freelance teams who want a finished portfolio site to fill with their own work.",
    publishedAt: "2026-10-09",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/agency-website-template.zip",
    fileName: "agency-website-template.zip",
    fileSize: "1.1 MB ZIP",
    screenshots: [
      { src: "/store-previews/agency-website-template/home.webp", alt: "Agency template home page with large editorial headline" },
      { src: "/store-previews/agency-website-template/mobile.webp", alt: "Agency template on a phone, showing the open mobile menu" },
      { src: "/store-previews/agency-website-template/work.webp", alt: "Work page with Branding, Digital and Campaign filters" },
      { src: "/store-previews/agency-website-template/case.webp", alt: "Case study page with client, year and services" },
      { src: "/store-previews/agency-website-template/contact.webp", alt: "Project brief form with budget and start month" },
    ],
    seoTitle: "Free Agency Website Template (9 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page agency and studio website template in HTML, CSS and JS: filterable work grid, case studies, services, project brief form, mobile menu and licensed photos.",
  },

  /* ── 23. Small Business Starter Bundle ───────────────── */
  {
    id: "dp-smb-bundle",
    slug: "small-business-starter-bundle",
    name: "Small Business Starter Bundle",
    tagline: "No single download. Includes an existing website template with free invoice tools.",
    description:
      "A starter system for small shops: pick a website template (restaurant, travel, or SaaS landing), plus free invoice and quotation generators. Every item is a real tool or real HTML source — not tip PDFs.",
    story:
      "New businesses need a site and basic paperwork tools together. This bundle points you to the working pieces we already ship.",
    category: "Bundles",
    productType: "bundle",
    accessMethod: "web_app",
    isBundle: true,
    bundleItems: [
      "restaurant-website-template",
      "saas-landing-website-template",
      "invoice-generator",
      "quotation-generator",
      "expense-tracker",
    ],
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web", "Static hosting"],
    version: "1.0",
    updatePolicy: "Bundle members update when each product updates.",
    setupRequirements: "Open each linked tool or download each template ZIP.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["bundle", "small-business", "starter"],
    difficulty: "beginner",
    faq: [
      {
        q: "Is this one ZIP?",
        a: "No. You get access to each included product: download templates and open the live tools from their pages.",
      },
    ],
    price: 0,
    badge: "BUNDLE",
    isFree: true,
    isSoftware: true,
    externalUrl: "/products?cat=Bundles",
    externalCta: "See included products",
    image: U("photo-1556740749-887f6717d7e4"),
    gallery: [U("photo-1556740749-887f6717d7e4")],
    features: [
      "Real HTML website templates",
      "Live invoice generator",
      "Live quotation generator",
      "Expense tracker",
    ],
    includes: [
      "Restaurant or SaaS landing HTML template (choose what fits)",
      "Invoice Generator (web tool)",
      "Quotation Generator (web tool)",
      "Expense Tracker (web tool)",
    ],
    compatibility: ["Modern browsers", "Static hosts for HTML"],
    license: ["Free under each product's license"],
    whoItIsFor: "New small businesses that need a site plus basic business tools.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    seoTitle: "Small Business Starter Bundle – Free Tools & Templates",
    seoDescription:
      "Free small business bundle: HTML website templates plus invoice, quotation, and expense tools from Ebenezer Store.",
  },

  /* ── 24. Receipt Generator ───────────────────────────── */
  {
    id: "dp-receipt-gen",
    slug: "receipt-generator",
    name: "Receipt Generator",
    tagline: "Print a payment receipt in your browser in minutes.",
    description:
      "A live receipt tool for shops: business details, customer, payment mode, line items, and totals. Print or save as PDF. Usable software — not a receipt-writing guide.",
    story:
      "Cash and UPI sales still need a simple paper trail. This generator gives a clean receipt without Word templates.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web"],
    fileFormats: ["Print", "PDF (browser print)"],
    version: "1.0",
    updatePolicy: "Cloud updates on the same URL.",
    setupRequirements: "Any modern browser.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["receipt", "shop", "payment", "print"],
    difficulty: "beginner",
    demoUrl: "/tools/receipt-generator",
    faq: [
      {
        q: "Can I use this for GST?",
        a: "You can add tax % on lines and your GSTIN in business details. Confirm local compliance with your accountant.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/receipt-generator",
    externalCta: "Open receipt generator",
    image: U("photo-1556742049-0cfed4f6a45d"),
    gallery: [U("photo-1556742049-0cfed4f6a45d")],
    features: ["Payment mode field", "Line items + tax", "Print / Save as PDF"],
    includes: ["Browser receipt generator", "Print-ready layout"],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari"],
    license: ["Free to use for your business receipts"],
    whoItIsFor: "Shops and service businesses that need a quick payment receipt.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Receipt Generator – Print Payment Receipts Online",
    seoDescription: "Free online receipt generator for shops. Add items, payment mode, and print or save as PDF.",
  },

  /* ── 25. Proposal Generator ──────────────────────────── */
  {
    id: "dp-proposal-gen",
    slug: "proposal-generator",
    name: "Freelance Proposal Generator",
    tagline: "Build a client proposal with deliverables, price, and terms.",
    description:
      "A live proposal tool for freelancers: project summary, deliverables, timeline, price, and terms. Preview live and print or save as PDF.",
    story:
      "Freelancers lose deals waiting to format proposals in Word. This tool produces a clean proposal in one sitting.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web"],
    fileFormats: ["Print", "PDF (browser print)"],
    version: "1.0",
    updatePolicy: "Cloud updates on the same URL.",
    setupRequirements: "Any modern browser.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["freelancer", "proposal", "agency", "client"],
    difficulty: "beginner",
    demoUrl: "/tools/proposal-generator",
    faq: [
      {
        q: "Is this a contract?",
        a: "No. It is a proposal document. Add your own contract separately if needed.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/proposal-generator",
    externalCta: "Open proposal generator",
    image: U("photo-1454165804606-c3d57bc86b40"),
    gallery: [U("photo-1454165804606-c3d57bc86b40"), U("photo-1522202176988-66273c2fd55f")],
    features: ["Deliverables list", "Live preview", "Print-ready proposal"],
    includes: ["Browser proposal generator", "Print / Save as PDF"],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari"],
    license: ["Free to use for your client proposals"],
    whoItIsFor: "Freelancers, consultants, and small agencies.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Freelance Proposal Generator – Print Client Proposals",
    seoDescription:
      "Create a freelance project proposal with deliverables, timeline, and price. Print or save as PDF. Free.",
  },

  /* ── 26. Consulting website template ─────────────────── */
  {
    id: "dp-consult-site",
    slug: "consulting-website-template",
    name: "Consulting Website Template",
    tagline: "A complete 9-page advisory firm site with services, engagement timeline, articles and a consultation booking form.",
    description:
      "A finished, multi-page website for consultants, advisory firms, accountants and professional-services teams. Home with firm figures, services, approach and testimonial, a services page with engagement models, an approach page with a week-by-week timeline and FAQ, an insights page with Finance / Pricing / Operations / Growth filters and two full articles, an about page with partners, a consultation form (revenue band, topic, preferred date) with validation, and a 404 page. Crisp white, slate and deep-teal design, working mobile menu, 11 licensed photos stored locally. Pure HTML, CSS and JavaScript: no build step.",
    story:
      "Version 2.0 is a full rebuild. Version 1.0 was a starter skeleton that was not good enough, so we replaced it with a complete demo firm (Meridian Advisory) you can rename and launch.",
    category: "Website Templates",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "2.0",
    updatePolicy: "Latest ZIP on this product page.",
    setupRequirements: "Unzip, set your email in assets/js/config.js, replace the demo name, text and photos, then upload to any static host. A text editor is all you need.",
    supportInfo: "Email and WhatsApp support from Ebenezer Digital.",
    tags: ["consulting", "advisory", "accountant", "professional services", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/consulting-website-template/index.html",
    demoUrl: "/downloads/packs/consulting-website-template/index.html",
    faq: [
      {
        q: "How do I add an article?",
        a: "Copy one of the insight-*.html pages, write your article, then add a card to insights.html with the right data-category so the filter picks it up.",
      },
      {
        q: "How do consultation requests reach me?",
        a: "By default the form opens the visitor's email app with the details filled in. Paste a free Formspree (or similar) endpoint into assets/js/config.js and requests arrive in your inbox without leaving the page.",
      },
      {
        q: "Can I use it for a solo practice?",
        a: "Yes. Remove the partners you don't need on about.html and change \"we\" to \"I\" in the copy. The layout works with one person or twenty.",
      },
      {
        q: "Are the photos, figures and people real?",
        a: "The 11 photos are from Unsplash under the Unsplash License, saved locally with credits in CREDITS.md. Meridian Advisory, its partners, figures and quotes are fictional demo content, and the figures are labelled as demo on the page.",
      },
    ],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1552664730-d307ca884978"),
    gallery: [U("photo-1552664730-d307ca884978")],
    features: [
      "9 pages: home, services, approach, insights, 2 articles, about, contact, 404",
      "Insights page with Finance / Pricing / Operations / Growth filters and two full articles",
      "Approach page with an engagement timeline and FAQ",
      "Consultation form: revenue band, topic, preferred date, validation, email or Formspree delivery",
      "Responsive layout with a working hamburger menu",
      "Optional WhatsApp button, set in one config file",
      "11 licensed Unsplash photos stored locally (WebP)",
      "Accessible: contrast 4.5:1+, alt text, focus styles, skip link",
      "SEO: meta descriptions, Open Graph, sitemap.xml, robots.txt",
    ],
    includes: [
      "index, services, approach, insights, two articles, about, contact and 404 pages",
      "assets/css/style.css with colour and font variables",
      "assets/js/config.js and assets/js/main.js",
      "assets/img: 11 photos, favicon, social share image",
      "README.md, CREDITS.md, LICENSE.txt, sitemap.xml, robots.txt",
    ],
    downloadContentsPlan: [
      "index.html",
      "services.html",
      "approach.html",
      "insights.html",
      "insight-pricing.html, insight-cash-cycle.html",
      "about.html",
      "contact.html",
      "404.html",
      "assets/css/style.css",
      "assets/js/config.js, assets/js/main.js",
      "assets/img/ (11 photos, favicon.svg, og-image.jpg)",
      "sitemap.xml, robots.txt",
      "README.md, CREDITS.md, LICENSE.txt",
    ],
    compatibility: ["Any static host", "Netlify", "GitHub Pages", "cPanel", "Local browser"],
    license: ["Use for one website (yours or one client)"],
    whoItIsFor: "Consultants, advisory firms, accountants and professional-services teams who want a finished, credible website.",
    publishedAt: "2026-10-09",
    status: "published",
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/consulting-website-template.zip",
    fileName: "consulting-website-template.zip",
    fileSize: "800 KB ZIP",
    screenshots: [
      { src: "/store-previews/consulting-website-template/home.webp", alt: "Consulting template home page with firm figures" },
      { src: "/store-previews/consulting-website-template/mobile.webp", alt: "Consulting template on a phone, showing the open mobile menu" },
      { src: "/store-previews/consulting-website-template/services.webp", alt: "Services page with engagement models" },
      { src: "/store-previews/consulting-website-template/insight.webp", alt: "Article page with author and reading time" },
      { src: "/store-previews/consulting-website-template/contact.webp", alt: "Consultation booking form with preferred date" },
    ],
    seoTitle: "Free Consulting Website Template (9 Pages, HTML) | Ebenezer Store",
    seoDescription:
      "Free multi-page consulting and advisory firm website template in HTML, CSS and JS: services, engagement timeline, articles, consultation booking form and licensed photos.",
  },

  /* ── 27. Travel Business System Bundle ───────────────── */
  {
    id: "dp-travel-bundle",
    slug: "travel-business-system-bundle",
    name: "Travel Business System Bundle",
    tagline: "Travel website + quotation + invoice + enquiry resources.",
    description:
      "A starter system for travel agents: travel HTML website template, quotation generator, invoice generator, and the travel enquiry pack. Every included item is a real product we already ship.",
    story:
      "Travel agencies need a site and quote workflow together. This bundle links the working pieces.",
    category: "Bundles",
    productType: "bundle",
    accessMethod: "web_app",
    isBundle: true,
    bundleItems: [
      "travel-agency-website-template",
      "quotation-generator",
      "invoice-generator",
      "travel-enquiry-pack",
    ],
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web", "Static hosting"],
    version: "1.0",
    tags: ["travel", "bundle", "agency"],
    difficulty: "beginner",
    faq: [
      {
        q: "Is booking software included?",
        a: "No. You get a website template plus quote/invoice tools. Full booking systems come later as separate products.",
      },
    ],
    price: 0,
    badge: "BUNDLE",
    isFree: true,
    isSoftware: true,
    externalUrl: "/products/category/travel-templates",
    externalCta: "Browse travel products",
    image: U("photo-1488646953014-85cb44e25828"),
    gallery: [U("photo-1488646953014-85cb44e25828")],
    features: ["Travel HTML website", "Live quotation tool", "Live invoice tool", "Enquiry pack"],
    includes: [
      "Travel Agency Website Template (HTML ZIP)",
      "Quotation Generator (web tool)",
      "Invoice Generator (web tool)",
      "Travel Enquiry Pack (existing kit)",
    ],
    compatibility: ["Modern browsers", "Static hosts"],
    license: ["Free under each product's license"],
    whoItIsFor: "Travel agents and tour operators starting digitally.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    seoTitle: "Travel Business System Bundle – Free Starter Pack",
    seoDescription:
      "Free travel business bundle: HTML travel website, quotation and invoice tools, and enquiry resources.",
  },

  /* ── 28. Church Starter Bundle ───────────────────────── */
  {
    id: "dp-church-bundle",
    slug: "church-starter-bundle",
    name: "Church Starter Bundle",
    tagline: "Church website template + church admin kit together.",
    description:
      "For churches getting online: the free church HTML website template plus the church admin kit. Canva graphics are not included yet (listed separately as draft until files exist).",
    story:
      "Ministries often need a simple site before complex church software. This bundle starts there honestly.",
    category: "Bundles",
    productType: "bundle",
    accessMethod: "download",
    isBundle: true,
    bundleItems: ["church-website-template", "church-admin-kit"],
    techStack: ["HTML", "CSS", "JavaScript"],
    tags: ["church", "ministry", "bundle"],
    difficulty: "beginner",
    faq: [
      {
        q: "Does this include Canva packs?",
        a: "Not yet. Church Canva packs stay draft until editable Canva files are ready.",
      },
    ],
    price: 0,
    badge: "BUNDLE",
    isFree: true,
    image: U("photo-1438231916711-13934b91ea88"),
    gallery: [U("photo-1438231916711-13934b91ea88")],
    features: ["Church HTML website", "Church admin kit"],
    includes: ["Church Website Template (HTML ZIP)", "Church Admin Kit"],
    compatibility: ["Static hosts", "PDF readers for kit docs"],
    license: ["Free for churches and ministries under each product license"],
    whoItIsFor: "Churches and ministries starting their digital presence.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    seoTitle: "Church Starter Bundle – Website Template + Admin Kit",
    seoDescription:
      "Free church starter bundle with HTML website template and church admin kit from Ebenezer Store.",
  },

  /* ── 29. Freelancer Starter Bundle ───────────────────── */
  {
    id: "dp-freelancer-bundle",
    slug: "freelancer-starter-bundle",
    name: "Freelancer Starter Bundle",
    tagline: "Portfolio site + proposal + invoice + quotation tools.",
    description:
      "A freelancer starter system: portfolio HTML template, proposal generator, invoice generator, and quotation generator. All items are real tools or real source code.",
    story:
      "Freelancers need a portfolio and paperwork tools before fancy CRMs. This bundle covers that path.",
    category: "Bundles",
    productType: "bundle",
    accessMethod: "web_app",
    isBundle: true,
    bundleItems: [
      "portfolio-website-template",
      "proposal-generator",
      "invoice-generator",
      "quotation-generator",
    ],
    techStack: ["HTML", "CSS", "JavaScript"],
    tags: ["freelancer", "bundle", "portfolio"],
    difficulty: "beginner",
    faq: [
      {
        q: "Do I get one download?",
        a: "Open or download each included product from its own page. The bundle is the recommended set.",
      },
    ],
    price: 0,
    badge: "BUNDLE",
    isFree: true,
    isSoftware: true,
    externalUrl: "/products?type=digital_tool",
    externalCta: "See tools",
    image: U("photo-1522202176988-66273c2fd55f"),
    gallery: [U("photo-1522202176988-66273c2fd55f")],
    features: ["Portfolio HTML site", "Proposal tool", "Invoice + quotation tools"],
    includes: [
      "Portfolio Website Template",
      "Freelance Proposal Generator",
      "Invoice Generator",
      "Quotation Generator",
    ],
    compatibility: ["Modern browsers", "Static hosts"],
    license: ["Free under each product's license"],
    whoItIsFor: "Freelancers and solo consultants.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Freelancer Starter Bundle – Portfolio + Proposal Tools",
    seoDescription:
      "Free freelancer bundle: portfolio HTML template plus proposal, invoice, and quotation generators.",
  },

  {
    id: "dp-po-gen",
    slug: "purchase-order-generator",
    name: "Purchase Order Generator",
    tagline: "Create a supplier purchase order and print it today.",
    description:
      "Live purchase order tool for shops: supplier details, needed-by date, line items, and totals. Print or save as PDF from the browser.",
    story: "Shops still draft POs in Word. This generator gives a clean order form in minutes.",
    category: "Software & Tools",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web"],
    fileFormats: ["Print", "PDF (browser print)"],
    version: "1.0",
    tags: ["purchase-order", "shop", "supplier", "inventory"],
    difficulty: "beginner",
    demoUrl: "/tools/purchase-order-generator",
    faq: [{ q: "Is stock deducted automatically?", a: "No. This prints a PO. Connect stock in Ebenezer SaaS separately if needed." }],
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/purchase-order-generator",
    externalCta: "Open purchase order tool",
    image: U("photo-1586528116311-ad8dd3c8310d"),
    gallery: [U("photo-1586528116311-ad8dd3c8310d")],
    features: ["Supplier fields", "Needed-by date", "Print / Save as PDF"],
    includes: ["Browser purchase order generator"],
    compatibility: ["Chrome", "Edge", "Firefox", "Safari"],
    license: ["Free to use for your business"],
    whoItIsFor: "Retail shops and wholesalers ordering from suppliers.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Purchase Order Generator – Print Supplier POs",
    seoDescription: "Create and print purchase orders for suppliers in your browser. Free tool from Ebenezer Store.",
  },

  {
    id: "dp-task-tracker",
    slug: "task-tracker",
    name: "Task Tracker",
    tagline: "Simple to-do list with due dates in your browser.",
    description:
      "A lightweight task tracker saved on your device. Add tasks, mark done, set due dates. No account required.",
    story: "Teams and freelancers need a fast checklist without installing another app.",
    category: "Productivity",
    productType: "digital_tool",
    accessMethod: "web_app",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Web"],
    version: "1.0",
    tags: ["productivity", "task", "todo"],
    difficulty: "beginner",
    demoUrl: "/tools/task-tracker",
    faq: [{ q: "Where is data stored?", a: "In your browser localStorage only. Export is not required for basic use." }],
    price: 0,
    badge: "NEW",
    isFree: true,
    isSoftware: true,
    externalUrl: "/tools/task-tracker",
    externalCta: "Open task tracker",
    image: U("photo-1484480974693-6ca0a78fb36b"),
    gallery: [U("photo-1484480974693-6ca0a78fb36b")],
    features: ["Due dates", "Done / open counts", "Device-local save"],
    includes: ["Browser task tracker"],
    compatibility: ["Modern browsers"],
    license: ["Free to use"],
    whoItIsFor: "Freelancers, students, and small teams.",
    publishedAt: "2026-08-20",
    status: "published",
    rating: 5,
    reviews: 0,
    seoTitle: "Free Task Tracker – Browser To-Do List",
    seoDescription: "Free browser task tracker with due dates. Data stays on your device.",
  },

  {
    id: "dp-re-site",
    slug: "real-estate-website-template",
    name: "Real Estate Website Template",
    tagline: "HTML site for agencies: listings, about, and enquiry CTA.",
    description: "Real HTML/CSS/JS real estate marketing site with listings grid and WhatsApp contact. Download source — not screenshots only.",
    story: "Agents need a fast listing site before custom CRM builds.",
    category: "Real Estate",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    fileFormats: ["HTML", "CSS", "JS", "ZIP"],
    version: "1.0",
    tags: ["real-estate", "property", "agent", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/real-estate-website-template/index.html",
    demoUrl: "/downloads/packs/real-estate-website-template/index.html",
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1560518883-ce09059eeffa"),
    gallery: [U("photo-1560518883-ce09059eeffa")],
    features: ["Listings page", "About + contact", "WhatsApp CTA"],
    includes: ["index.html, listings.html, about.html, contact.html", "styles.css, script.js", "README.md, LICENSE.txt"],
    downloadContentsPlan: ["index.html", "listings.html", "about.html", "contact.html", "styles.css", "script.js", "README.md", "LICENSE.txt"],
    compatibility: ["Any static host"],
    license: ["Personal and commercial use for agency sites"],
    whoItIsFor: "Real estate agents and property brokers.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/real-estate-website-template.zip",
    fileName: "real-estate-website-template.zip",
    fileSize: "HTML + CSS + JS source",
    seoTitle: "Free Real Estate Website Template – HTML Download",
    seoDescription: "Free real estate website template with listings and contact pages. Real HTML source.",
  },

  {
    id: "dp-clinic-site",
    slug: "clinic-website-template",
    name: "Clinic Website Template",
    tagline: "Healthcare clinic site with services, doctors, and booking CTA.",
    description: "HTML clinic website: services, doctors, and WhatsApp booking. Editable source included.",
    story: "Clinics need a trustworthy web presence with a clear book path.",
    category: "Healthcare",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    version: "1.0",
    tags: ["clinic", "healthcare", "dental", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/clinic-website-template/index.html",
    demoUrl: "/downloads/packs/clinic-website-template/index.html",
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1519494026892-80bbd2d6fd0d"),
    gallery: [U("photo-1519494026892-80bbd2d6fd0d")],
    features: ["Services + doctors pages", "Booking CTA", "No build step"],
    includes: ["index.html, services.html, doctors.html, contact.html", "styles.css, script.js", "README + LICENSE"],
    downloadContentsPlan: ["index.html", "services.html", "doctors.html", "contact.html", "styles.css", "script.js", "README.md", "LICENSE.txt"],
    compatibility: ["Any static host"],
    license: ["Personal and commercial use for clinics"],
    whoItIsFor: "Clinics, dental practices, and small hospitals.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/clinic-website-template.zip",
    fileName: "clinic-website-template.zip",
    fileSize: "HTML + CSS + JS source",
    seoTitle: "Free Clinic Website Template – HTML Download",
    seoDescription: "Free healthcare clinic website template with services, doctors, and booking pages.",
  },

  {
    id: "dp-edu-site",
    slug: "education-website-template",
    name: "Education Website Template",
    tagline: "Course and institute landing site in HTML.",
    description: "Education marketing site with courses, about, and enroll CTA. Real source files.",
    story: "Coaches and institutes need a clean enroll page before LMS complexity.",
    category: "Education",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    version: "1.0",
    tags: ["education", "course", "school", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/education-website-template/index.html",
    demoUrl: "/downloads/packs/education-website-template/index.html",
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1523050854058-8df90110c9f1"),
    gallery: [U("photo-1523050854058-8df90110c9f1")],
    features: ["Courses page", "Enroll CTA", "WhatsApp helper"],
    includes: ["index.html, courses.html, about.html, contact.html", "styles.css, script.js", "README + LICENSE"],
    downloadContentsPlan: ["index.html", "courses.html", "about.html", "contact.html", "styles.css", "script.js", "README.md", "LICENSE.txt"],
    compatibility: ["Any static host"],
    license: ["Personal and commercial use for education sites"],
    whoItIsFor: "Coaches, tutors, and small institutes.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/education-website-template.zip",
    fileName: "education-website-template.zip",
    fileSize: "HTML + CSS + JS source",
    seoTitle: "Free Education Website Template – HTML Download",
    seoDescription: "Free education and course website template with enroll CTA. Real HTML source.",
  },

  {
    id: "dp-photo-site",
    slug: "photography-website-template",
    name: "Photography Website Template",
    tagline: "Photographer portfolio with gallery cards and booking CTA.",
    description: "HTML photography site: work grid, about, and book shoot. Download real source.",
    story: "Photographers need a portfolio that converts enquiries without WordPress.",
    category: "Creator",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    version: "1.0",
    tags: ["photography", "portfolio", "creator", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/photography-website-template/index.html",
    demoUrl: "/downloads/packs/photography-website-template/index.html",
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1452587925148-ce544e77e70d"),
    gallery: [U("photo-1452587925148-ce544e77e70d")],
    features: ["Gallery cards", "About + book pages", "WhatsApp CTA"],
    includes: ["index.html, about.html, contact.html", "styles.css, script.js", "README + LICENSE"],
    downloadContentsPlan: ["index.html", "about.html", "contact.html", "styles.css", "script.js", "README.md", "LICENSE.txt"],
    compatibility: ["Any static host"],
    license: ["Personal and commercial use for photographer sites"],
    whoItIsFor: "Photographers and visual creators.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/photography-website-template.zip",
    fileName: "photography-website-template.zip",
    fileSize: "HTML + CSS + JS source",
    seoTitle: "Free Photography Website Template – HTML Download",
    seoDescription: "Free photographer portfolio website template with gallery and booking pages.",
  },

  {
    id: "dp-cafe-site",
    slug: "cafe-website-template",
    name: "Cafe Website Template",
    tagline: "Cafe site with menu page — pairs with QR Menu Generator.",
    description: "HTML cafe website with menu, about, and visit CTA. Use with our QR menu tool for tables.",
    story: "Cafes need a simple menu site and table QR path.",
    category: "Restaurant",
    productType: "website_template",
    accessMethod: "download",
    techStack: ["HTML", "CSS", "JavaScript"],
    platforms: ["Static hosting"],
    version: "1.0",
    tags: ["cafe", "restaurant", "menu", "html"],
    difficulty: "beginner",
    previewUrl: "/downloads/packs/cafe-website-template/index.html",
    demoUrl: "/downloads/packs/cafe-website-template/index.html",
    faq: [{ q: "Does this include a QR code?", a: "Use the free QR Menu Generator product for table QR links." }],
    price: 0,
    badge: "NEW",
    isFree: true,
    image: U("photo-1501339847302-ac426a4a7cbb"),
    gallery: [U("photo-1501339847302-ac426a4a7cbb")],
    features: ["Menu page", "Visit CTA", "WhatsApp helper"],
    includes: ["index.html, menu.html, about.html, contact.html", "styles.css, script.js", "README + LICENSE"],
    downloadContentsPlan: ["index.html", "menu.html", "about.html", "contact.html", "styles.css", "script.js", "README.md", "LICENSE.txt"],
    compatibility: ["Any static host"],
    license: ["Personal and commercial use for cafes"],
    whoItIsFor: "Cafes, bakeries, and small restaurants.",
    publishedAt: "2026-08-20",
    status: "draft", // hidden 2026-10-08: quality audit, pending rebuild
    rating: 5,
    reviews: 0,
    downloadFile: "/downloads/cafe-website-template.zip",
    fileName: "cafe-website-template.zip",
    fileSize: "HTML + CSS + JS source",
    seoTitle: "Free Cafe Website Template – HTML Menu Site",
    seoDescription: "Free cafe website template with menu page. Pair with QR Menu Generator for tables.",
  },

  /* ── Next.js SaaS Starter (DRAFT — no repo yet) ──── */
  {
    id: "dp-next-saas-draft",
    slug: "nextjs-saas-starter",
    name: "Next.js SaaS Starter",
    tagline: "Auth + dashboard boilerplate for SaaS (coming soon).",
    description:
      "Planned Next.js starter with auth shell and dashboard layout. Listed as draft until a real GitHub/ZIP source repo is ready. We will not sell screenshots as code.",
    story:
      "Demand for Next.js SaaS starters is high. We ship only when real source exists.",
    category: "Website Templates",
    productType: "code_template",
    accessMethod: "download",
    techStack: ["Next.js", "React", "Tailwind CSS"],
    tags: ["nextjs", "saas", "draft"],
    difficulty: "intermediate",
    nextjsVersion: "14",
    reactVersion: "18",
    nodeRequirement: "18+",
    price: 79,
    image: U("photo-1555066931-4365d14bab8c"),
    gallery: [U("photo-1555066931-4365d14bab8c")],
    features: ["Auth shell (planned)", "Dashboard layout (planned)", "Tailwind UI (planned)"],
    includes: ["Source ZIP when published", "README setup guide when published"],
    compatibility: ["Node 18+"],
    license: ["Commercial license (when published)"],
    whoItIsFor: "Developers building SaaS products (after launch).",
    publishedAt: "2026-08-20",
    status: "draft",
    seoTitle: "Next.js SaaS Starter (Coming Soon)",
    seoDescription: "Draft listing for a Next.js SaaS starter. Not available until real source code is ready.",
  },

  /* ── 31. Church Canva pack (DRAFT — no file yet) ─────── */
  {
    id: "dp-church-canva-draft",
    slug: "church-social-canva-pack",
    name: "Church Social Media Canva Pack",
    tagline: "Editable Canva templates for church announcements (coming soon).",
    description:
      "Planned editable Canva system for Sunday announcements, youth events, and prayer meetings. Not for sale yet — listed as draft until real Canva templates exist.",
    story:
      "Churches ask for ready social graphics. We will publish this only when editable Canva files are ready.",
    category: "Creator",
    productType: "canva_template",
    accessMethod: "external_link",
    tags: ["church", "canva", "ministry", "draft"],
    difficulty: "beginner",
    price: 29,
    badge: "NEW",
    image: U("photo-1438231916711-13934b91ea88"),
    gallery: [U("photo-1438231916711-13934b91ea88")],
    features: ["Instagram posts", "Stories", "Event posters", "Livestream covers"],
    includes: ["Editable Canva templates (when published)", "Setup notes"],
    compatibility: ["Canva Free or Pro"],
    license: ["Church / ministry use"],
    whoItIsFor: "Churches and ministries (after launch).",
    publishedAt: "2026-08-20",
    status: "draft",
    seoTitle: "Church Social Media Canva Pack (Coming Soon)",
    seoDescription:
      "Draft listing for an editable church Canva pack. Not available until real Canva templates are ready.",
  },
];

export const STORE_PRODUCTS: StoreProduct[] = STORE_PRODUCTS_RAW.map((p) => {
  // Stock photos are not the product. Use the real mark. Hide unsourced 5-star ratings.
  const cover = "/brand/eben-mark.svg";
  return {
    ...p,
    image: cover,
    gallery: [cover],
    rating: undefined,
    reviews: undefined,
  };
});

export function orderedProducts(): StoreProduct[] {
  const map = new Map(STORE_PRODUCTS.map((p) => [p.slug, p]));
  const ordered = FEATURED_ORDER.map((slug) => map.get(slug)).filter(Boolean) as StoreProduct[];
  const rest = STORE_PRODUCTS.filter((p) => !FEATURED_ORDER.includes(p.slug as (typeof FEATURED_ORDER)[number]));
  return [...ordered, ...rest].filter((p) => p.status === "published");
}

export function getProduct(slug: string): StoreProduct | undefined {
  return STORE_PRODUCTS.find((p) => p.slug === slug && p.status === "published");
}

export function getPublishedProducts(): StoreProduct[] {
  return orderedProducts();
}

export function searchProducts(query: string, products: StoreProduct[] = orderedProducts()): StoreProduct[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter((p) => {
    const hay = [
      p.name,
      p.tagline,
      p.description,
      p.category,
      p.productType,
      ...(p.techStack || []),
      ...(p.tags || []),
      ...(p.platforms || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

export type StoreSort = "featured" | "newest" | "price-asc" | "price-desc" | "name";

export function sortProducts(products: StoreProduct[], sort: StoreSort): StoreProduct[] {
  const list = [...products];
  if (sort === "newest") {
    return list.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
  }
  if (sort === "price-asc") return list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") return list.sort((a, b) => b.price - a.price);
  if (sort === "name") return list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

export type StoreDiscoveryFilters = {
  query?: string;
  category?: string;
  productType?: string;
  technology?: string;
  difficulty?: string;
  price?: "all" | "free" | "paid";
  sort?: StoreSort;
};

export function filterDiscoverProducts(
  products: StoreProduct[],
  filters: StoreDiscoveryFilters
): StoreProduct[] {
  let list = products;
  if (filters.query) list = searchProducts(filters.query, list);
  if (filters.category && filters.category !== "ALL") {
    list = list.filter((p) => productMatchesFilter(p, filters.category!));
  }
  if (filters.productType && filters.productType !== "all") {
    list = list.filter((p) => p.productType === filters.productType);
  }
  if (filters.technology && filters.technology !== "all") {
    const tech = filters.technology.toLowerCase();
    list = list.filter((p) => (p.techStack || []).some((t) => t.toLowerCase().includes(tech)));
  }
  if (filters.difficulty && filters.difficulty !== "all") {
    list = list.filter((p) => p.difficulty === filters.difficulty);
  }
  if (filters.price === "free") list = list.filter((p) => p.isFree || p.price === 0);
  if (filters.price === "paid") list = list.filter((p) => !p.isFree && p.price > 0);
  return sortProducts(list, filters.sort || "featured");
}

export function collectTechOptions(products: StoreProduct[] = orderedProducts()): string[] {
  const set = new Set<string>();
  for (const p of products) for (const t of p.techStack || []) set.add(t);
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function formatMoney(amount: number): string {
  if (amount === 0) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const formatINR = formatMoney;
