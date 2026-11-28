/**
 * The Ebenezer sites Discover can send people to. Images are real screenshots of each
 * site's home page (public/discover/sites/*.webp), refreshed by hand when a site changes.
 */
import {
  AI_URL,
  JOURNAL_URL,
  NETWORK_URL,
  PRODUCTS_URL,
  SAAS_URL,
  SITE_URL,
  STORE_URL,
  TOOLS_URL,
  INFO_URL,
} from "@/lib/site-url";

export type DirectoryGoal = "build" | "buy" | "compare" | "learn" | "free";

export const DIRECTORY_GOALS: { id: DirectoryGoal | "all"; label: string }[] = [
  { id: "all", label: "All sites" },
  { id: "build", label: "Get something built" },
  { id: "buy", label: "Buy" },
  { id: "compare", label: "Compare" },
  { id: "learn", label: "Learn" },
  { id: "free", label: "Free to use" },
];

export type DirectoryEntry = {
  id: string;
  name: string;
  domain: string;
  href: string;
  image: string;
  summary: string;
  examples: string[];
  goals: DirectoryGoal[];
  keywords: string;
};

const host = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

export const DIRECTORY: DirectoryEntry[] = [
  {
    id: "services",
    name: "Ebenezer Digital",
    domain: host(SITE_URL),
    href: `${SITE_URL}/`,
    image: "/discover/sites/services.webp",
    summary: "The studio. Custom websites, web apps and business software, built to order.",
    examples: ["Business website", "Online store", "Custom software"],
    goals: ["build"],
    keywords: "hire agency developer website web app ecommerce custom software quote studio services build",
  },
  {
    id: "store",
    name: "Ebenezer Store",
    domain: host(STORE_URL),
    href: `${STORE_URL}/`,
    image: "/discover/sites/store.webp",
    summary: "Ready-made website templates, invoice kits and business bundles you can buy and download.",
    examples: ["HTML templates", "Invoice kits", "Bundles"],
    goals: ["buy"],
    keywords: "template templates kit ui figma bundle download buy digital product landing page",
  },
  {
    id: "saas",
    name: "Ebenezer SaaS",
    domain: host(SAAS_URL),
    href: `${SAAS_URL}/`,
    image: "/discover/sites/saas.webp",
    summary: "Billing for small shops: GST invoices, stock and daily reports, in a web app.",
    examples: ["GST billing", "Stock register", "Shop reports"],
    goals: ["buy", "free"],
    keywords: "billing invoice gst pos shop stock inventory software app retail",
  },
  {
    id: "hardware",
    name: "Ebenezer Products",
    domain: host(PRODUCTS_URL),
    href: `${PRODUCTS_URL}/`,
    image: "/discover/sites/hardware.webp",
    summary: "Phone, laptop and accessory picks sorted by budget, chosen from what is selling now.",
    examples: ["Phones under ₹15,000", "Laptops", "Earbuds"],
    goals: ["compare", "buy"],
    keywords: "phone smartphone laptop pc monitor earbuds headphones tablet router hardware electronics budget under rupees buy",
  },
  {
    id: "picks",
    name: "Software Picks",
    domain: host(TOOLS_URL),
    href: `${TOOLS_URL}/`,
    image: "/discover/sites/picks.webp",
    summary: "Short, honest reviews of AI, business, hosting, design and marketing software.",
    examples: ["AI writing tools", "Hosting", "CRM"],
    goals: ["compare"],
    keywords: "software saas ai tool chatgpt hosting crm canva notion compare review alternative vs which best",
  },
  {
    id: "freetools",
    name: "Ebenezer Free Tools",
    domain: host(NETWORK_URL),
    href: `${NETWORK_URL}/`,
    image: "/discover/sites/freetools.webp",
    summary: "Browser tools that need no sign-up: GST and EMI calculators, PDF, image and SEO tools.",
    examples: ["GST calculator", "Compress PDF", "QR code"],
    goals: ["free"],
    keywords: "free tool tools calculator gst emi income tax pdf merge compress image resize qr seo word count converter",
  },
  {
    id: "journal",
    name: "Ebenezer Journal",
    domain: host(JOURNAL_URL),
    href: `${JOURNAL_URL}/`,
    image: "/discover/sites/journal.webp",
    summary: "Practical guides on online safety, money, AI and running a small business in India.",
    examples: ["UPI scam safety", "Google Maps listing", "WhatsApp Business"],
    goals: ["learn", "free"],
    keywords: "guide guides learn how to tutorial article blog safety scam phishing upi bank money small business google maps",
  },
  {
    id: "info",
    name: "Ebenezer Info",
    domain: host(INFO_URL),
    href: `${INFO_URL}/`,
    image: "/discover/sites/info.webp",
    summary: "Technology explained plainly, with the Journal and the News desk in one place.",
    examples: ["Explainers", "News", "Search"],
    goals: ["learn", "free"],
    keywords: "info explainers technology news learn read research",
  },
  {
    id: "ai",
    name: "Ebenezer AI",
    domain: host(AI_URL),
    href: `${AI_URL}/`,
    image: "/discover/sites/ai.webp",
    summary: "Ask questions and draft text in English, Tamil or Hindi.",
    examples: ["Ask a question", "Write a caption", "Explain a topic"],
    goals: ["learn", "free"],
    keywords: "ai ask chat assistant question write tamil hindi help",
  },
];

/** Plain text match over name, summary, examples and keywords. Any meaningful word can match. */
export function matchesDirectory(entry: DirectoryEntry, text: string): boolean {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9₹\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  if (words.length === 0) return true;
  const hay = `${entry.name} ${entry.summary} ${entry.examples.join(" ")} ${entry.keywords}`.toLowerCase();
  return words.some((w) => hay.includes(w.replace(/s$/, "")));
}

const STOP = new Set([
  "the", "and", "for", "need", "want", "with", "find", "show", "help", "how", "can", "what", "who", "you",
  "your", "our", "get", "buy", "best", "under", "from", "into", "that", "this", "some", "any", "make", "use",
]);

