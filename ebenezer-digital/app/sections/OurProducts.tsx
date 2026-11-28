"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStudioSiteCopy } from "@/lib/i18n/use-shell-messages";

export type OurProduct = {
  id: string;
  name: string;
  line: string;
  category: "AI" | "SaaS" | "Marketplace" | "Tools" | "Discovery" | "Media";
  tags: string[];
  url: string;
  image: string;
  mobile: string;
};

export const OUR_PRODUCTS: OurProduct[] = [
  { id: "eben-ai", name: "Eben AI", line: "Our AI assistant studio — chat, writing and research. Read the Eben AI blog for plain how-tos.", category: "AI", tags: ["Next.js", "AI", "IndicTrans2"], url: "https://ai.ebenezerdigital.com", image: "/portfolio/eben-ai-desktop.webp", mobile: "/portfolio/eben-ai-mobile.webp" },
  { id: "ebenezer-saas", name: "Ebenezer SaaS", line: "Free GST billing software for shops — bills, items and customers in the browser.", category: "SaaS", tags: ["Next.js", "NestJS", "GST billing"], url: "https://saas.ebenezerdigital.com", image: "/portfolio/ebenezer-saas-desktop.webp", mobile: "/portfolio/ebenezer-saas-mobile.webp" },
  { id: "products", name: "Ebenezer Products", line: "Buying guides and product finder for laptops, phones and software.", category: "Marketplace", tags: ["Next.js", "AI search", "SEO"], url: "https://products.ebenezerdigital.com", image: "/portfolio/products-desktop.webp", mobile: "/portfolio/products-mobile.webp" },
  { id: "ebenezer-store", name: "Ebenezer Store", line: "Ready-to-use website templates and business tools, with live demos.", category: "Marketplace", tags: ["Next.js", "Digital products", "Templates"], url: "https://ebenezerdigital.store", image: "/portfolio/ebenezer-store-desktop.webp", mobile: "/portfolio/ebenezer-store-mobile.webp" },
  { id: "ebenezer-tools", name: "Ebenezer Software Picks", line: "Software picks and deals: honest short reviews of AI, business, hosting and marketing software.", category: "Tools", tags: ["Next.js", "Reviews", "Comparisons"], url: "https://tools.ebenezerdigital.com", image: "/portfolio/ebenezer-tools-desktop.webp", mobile: "/portfolio/ebenezer-tools-mobile.webp" },
  { id: "ebenezer-net", name: "Ebenezer Free Tools", line: "96 free online tools: image and PDF tools, GST, EMI and tax calculators, invoices, QR codes, developer and SEO tools.", category: "Tools", tags: ["Next.js", "Browser tools", "No sign-up"], url: "https://ebenezerdigital.net", image: "/portfolio/ebenezer-net-desktop.webp", mobile: "/portfolio/ebenezer-net-mobile.webp" },
  { id: "discover", name: "Ebenezer Discover", line: "Tell us what you need and get pointed to the right service, product, tool, guide or AI.", category: "Discovery", tags: ["Next.js", "Intent search", "Hardware guides"], url: "https://discover.ebenezerdigital.com", image: "/portfolio/discover-desktop.webp", mobile: "/portfolio/discover-mobile.webp" },
  { id: "ebenezer-info", name: "Ebenezer Digital Information", line: "Original articles, guides and news on the digital world — explained simply for everyone.", category: "Media", tags: ["Next.js", "Publishing", "Multilingual"], url: "https://ebenezerdigital.info", image: "/portfolio/ebenezer-info-desktop.webp", mobile: "/portfolio/ebenezer-info-mobile.webp" },
  { id: "ebenezer-news", name: "Ebenezer News", line: "Technology, AI and world news, updated continuously — fast for breaking news, clear enough to trust.", category: "Media", tags: ["Next.js", "News wire", "Multilingual"], url: "https://news.ebenezerdigital.info", image: "/portfolio/ebenezer-news-desktop.webp", mobile: "/portfolio/ebenezer-news-mobile.webp" },
  { id: "ebenezer-journal", name: "Ebenezer Journal", line: "Deep guides, technology analysis and practical tutorials written for professionals.", category: "Media", tags: ["Next.js", "Long-form", "SEO"], url: "https://journal.ebenezerdigital.info", image: "/portfolio/ebenezer-journal-desktop.webp", mobile: "/portfolio/ebenezer-journal-mobile.webp" },
];

const CHIPS = ["All", "AI", "SaaS", "Marketplace", "Tools", "Discovery", "Media"] as const;

type OurProductsCopy = {
  kicker?: string;
  title?: string;
  intro?: string;
  liveProducts?: string;
  technologies?: string;
  categories?: string;
  seeAll?: string;
  visit?: string;
  chips?: Record<string, string>;
  lines?: Record<string, string>;
};

export default function OurProducts({ limit, showAllLink = true }: { limit?: number; showAllLink?: boolean }) {
  const { home } = useStudioSiteCopy();
  const copy = ((home as { ourProducts?: OurProductsCopy }).ourProducts) || {};
  const chips = copy.chips || {};
  const lines = copy.lines || {};
  const [active, setActive] = useState<(typeof CHIPS)[number]>("All");
  const list = OUR_PRODUCTS.filter((p) => active === "All" || p.category === active).slice(0, limit);
  const techCount = new Set(OUR_PRODUCTS.flatMap((p) => p.tags)).size;

  return (
    <section id="our-products" className="border-t border-[var(--st-line)] bg-[#070708] px-4 py-20 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <p className="text-[10px] uppercase tracking-[0.22em] text-emerald-400">{copy.kicker || "Our Products"}</p>
        <h2 className="studio-display mt-3 text-4xl sm:text-5xl">{copy.title || "Products we build & run"}</h2>
        <p className="mt-4 max-w-2xl text-[var(--st-muted)]">
          {copy.intro || "Live platforms designed, built and operated by Ebenezer Digital Services, Madurai."}
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            [String(OUR_PRODUCTS.length), copy.liveProducts || "Live products"],
            [String(techCount), copy.technologies || "Technologies & capabilities"],
            [String(CHIPS.length - 1), copy.categories || "Categories"],
            ["24/7", "Online"],
          ].map(([v, l]) => (
            <div key={String(l)} className="rounded-xl border border-[var(--st-line)] bg-[#0c0c0e] px-4 py-3">
              <dt className="text-[10px] uppercase tracking-[0.18em] text-[var(--st-muted)]">{l}</dt>
              <dd className="mt-1 text-2xl font-semibold text-white">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={copy.categories || "Categories"}>
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActive(c)}
              aria-pressed={active === c}
              className={`rounded-full px-3 py-1.5 text-sm ${active === c ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-[var(--st-muted)]"}`}
            >
              {chips[c] || c}
            </button>
          ))}
        </div>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <li key={p.id} className="group overflow-hidden rounded-2xl border border-[var(--st-line)] bg-[#0c0c0e]">
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="block">
                <div className="relative aspect-[16/10] overflow-hidden bg-black/40">
                  <Image src={p.image} alt={p.name} fill className="object-cover transition duration-500 group-hover:scale-[1.03]" sizes="(max-width:768px) 100vw, 33vw" />
                </div>
                <div className="p-5">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-400">{chips[p.category] || p.category}</p>
                  <h3 className="mt-2 text-lg font-semibold text-white">{p.name}</h3>
                  <p className="mt-2 text-sm text-[var(--st-muted)]">{lines[p.id] || p.line}</p>
                  <span className="mt-4 inline-flex text-sm text-emerald-300">{copy.visit || "Visit"} →</span>
                </div>
              </a>
            </li>
          ))}
        </ul>

        {showAllLink ? (
          <p className="mt-10">
            <Link href="/portfolio" className="text-sm text-emerald-300 hover:underline">
              {copy.seeAll || "See all products"} →
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}
