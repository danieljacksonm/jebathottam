import type { Metadata } from "next";
import Hero from "./sections/Hero";
import Services from "./sections/Services";
import Packages from "./sections/Packages";
import Portfolio, { type PortfolioSource } from "./sections/Portfolio";
import { db } from "@/lib/db";
import OurProducts from "./sections/OurProducts";
import Contact from "./sections/Contact";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { loadMessages } from "@/lib/i18n/load-messages";
import { SERVICE_LANDINGS } from "@/lib/services-catalog";
import { getLocalizedService } from "@/lib/i18n/localize-service";

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveRequestLocale();
  const messages = loadMessages(locale);
  return pageMetadata({
    title: messages.home.metaTitle,
    description: messages.home.metaDescription,
    path: "/",
    locale,
  });
}

export default async function Home() {
  const locale = resolveRequestLocale();
  const messages = loadMessages(locale);
  const homeServiceSlugs = [
    ...SERVICE_LANDINGS.slice(0, 4).map((s) => s.slug),
    "facebook-instagram-ads",
  ];
  const featuredServices = homeServiceSlugs
    .map((slug) => getLocalizedService(slug, locale))
    .filter((s): s is NonNullable<typeof s> => !!s);

  let portfolio: PortfolioSource[] = [];
  try {
    portfolio = ((await db.getPortfolio(true)) as unknown as PortfolioSource[]).map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      techStack: p.techStack,
      coverImage: p.coverImage,
      liveUrl: p.liveUrl,
      projectPhase: p.projectPhase,
      clientName: p.clientName,
      coverAlt: p.coverAlt,
    }));
  } catch {
    portfolio = [];
  }

  return (
    <main className="min-h-screen bg-[#070708]">
      <Hero home={messages.home} />
      <Services featuredServices={featuredServices} sectionsLabel={messages.sections.services} servicesIntro={messages.studio.servicesIntro} />
      <Packages
        copy={{
          kicker: messages.sections.packages || "Packages",
          title: messages.home.packagesTitle || "Clear starting prices.",
          intro: messages.home.packagesIntro || "Pick the package closest to what you need. Final price depends on your requirements — message us for a free quote. Prices are in INR; international clients get a quote in their currency.",
          startingFrom: messages.home.packagesStartingFrom || "Starting from",
          getQuote: messages.home.packagesGetQuote || "Get a quote",
          whatsapp: messages.home.packagesWhatsapp || "WhatsApp",
          note: messages.home.packagesNote || "Final price depends on your requirements. Message us for a free quote. Prices are in INR; international clients get a quote in their currency.",
          viewAll: messages.home.packagesViewAll || "All packages & pricing",
        }}
      />
      <Portfolio initialItems={portfolio} />
      <OurProducts />
      <Contact />
    </main>
  );
}
