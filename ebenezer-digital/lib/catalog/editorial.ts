/**
 * Hand-written buyer-intent copy for products.ebenezerdigital.com.
 * Kept in code (not data/catalog-best-pages.json, which the autopilot rewrites).
 * Every spec quoted here comes from data/catalog.json; no ratings, tests or quotes are invented.
 */

export type BestEditorial = {
  realityCheck: string;
  whoShouldBuy: string;
  verdict: string;
  /** Product ids named in the verdict, linked under it. */
  verdictPicks: string[];
};

export const BEST_EDITORIAL: Record<string, BestEditorial> = {
  "smartphones-under-15k": {
    realityCheck:
      "Under ₹15,000 almost every phone here uses an LCD panel, and several are HD+ rather than Full HD+. If an AMOLED screen matters to you, plan for closer to ₹20,000.",
    whoShouldBuy:
      "Students, parents and anyone after a dependable 5G phone for calls, UPI, WhatsApp and YouTube who cares more about battery than camera.",
    verdict:
      "For battery and screen, the POCO M7 Plus 5G (7000mAh, 144Hz Full HD+) is the pick. If you play games, the iQOO Z10x 5G has the faster Dimensity 7300 chip. If you hate ads and bloatware, get the Motorola G45 5G, but know it charges at only 18W.",
    verdictPicks: ["az-poco-m7-plus-5g-6gb-128gb", "az-iqoo-z10x-5g-6gb-128gb", "az-motorola-g45-5g-8gb-128gb"],
  },
  "smartphones-under-20k": {
    realityCheck:
      "Prices in this band move a lot during sales, so a phone can drop under ₹15,000 or rise above ₹20,000. Some models (for example the Galaxy M36) ship without a charger, so check the box contents before you pay.",
    whoShouldBuy:
      "People who want an AMOLED screen, an OIS camera or a faster chip without paying mid-range prices, and who plan to keep the phone for 2–3 years.",
    verdict:
      "For performance, the POCO X6 5G (Snapdragon 7s Gen 2, 1.5K AMOLED, 67W) gives the most per rupee. For photos and outdoor visibility, the Redmi Note 14 5G pairs a bright AMOLED panel with a 50MP OIS camera. If you prefer Samsung software and service, the Galaxy M36 5G is the safe choice.",
    verdictPicks: ["az-poco-x6-5g-8gb-256gb", "az-redmi-note-14-5g-6gb-128gb", "az-samsung-galaxy-m36-5g-6gb-128gb"],
  },
};

export type ComparePage = {
  slug: string;
  title: string;
  description: string;
  categoryId: string;
  /** Matching /best guide for internal links. */
  bestSlug?: string;
  a: string;
  b: string;
  summary: string;
  realityCheck: string;
  whoA: string;
  whoB: string;
  verdict: string;
  winner?: string;
  updatedAt: string;
};

const U = "2026-10-20T00:00:00.000Z";

export const COMPARE_PAGES: ComparePage[] = [
  {
    slug: "redmi-note-14-5g-vs-samsung-galaxy-m36-5g",
    title: "Redmi Note 14 5G vs Samsung Galaxy M36 5G: which to buy under ₹20,000",
    description:
      "Redmi Note 14 5G vs Galaxy M36 5G compared on chip, display, camera, battery and charging. Specs from the listings, honest pros and cons, and a clear verdict.",
    categoryId: "smartphones",
    bestSlug: "smartphones-under-20k",
    a: "az-redmi-note-14-5g-6gb-128gb",
    b: "az-samsung-galaxy-m36-5g-6gb-128gb",
    summary:
      "Both have 6GB/128GB, a 120Hz AMOLED screen and a 50MP OIS main camera, so they are closer than the brands suggest. The real differences are charging (45W vs 25W, and the M36 has no charger in the box) and software (Xiaomi HyperOS vs Samsung One UI).",
    realityCheck:
      "Neither is a gaming phone: the Dimensity 7025 Ultra and Exynos 1380 handle everyday apps and casual games fine, but the Redmi can warm up in long gaming sessions.",
    whoA: "Buy the Redmi Note 14 5G if you are outdoors a lot (2100-nit panel) and want fast 45W charging with a charger included.",
    whoB: "Buy the Galaxy M36 5G if you value Samsung's software, Gorilla Glass Victus+ and service network, and already own a fast charger.",
    verdict:
      "For most buyers the Redmi Note 14 5G is better value: it is brighter, charges faster and includes the charger. Pick the M36 only if Samsung's software and service matter more to you than charging speed.",
    winner: "az-redmi-note-14-5g-6gb-128gb",
    updatedAt: U,
  },
  {
    slug: "motorola-g64-5g-vs-poco-x6-5g",
    title: "Motorola G64 5G vs POCO X6 5G: memory or performance under ₹20,000?",
    description:
      "Motorola G64 5G (12GB/256GB) vs POCO X6 5G (8GB/256GB): chip, display, battery and charging compared from listing specs, with pros, cons and a verdict.",
    categoryId: "smartphones",
    bestSlug: "smartphones-under-20k",
    a: "az-motorola-g64-5g-12gb-256gb",
    b: "az-poco-x6-5g-8gb-256gb",
    summary:
      "The G64 gives you 12GB RAM, a 6000mAh battery and clean Motorola software. The X6 gives you the faster Snapdragon 7s Gen 2, a 1.5K AMOLED screen and 67W charging. Both have 256GB storage.",
    realityCheck:
      "More RAM does not make the G64 faster. The X6's chip and AMOLED panel make the bigger day-to-day difference. The G64's LCD is fine indoors but less punchy outdoors.",
    whoA: "Buy the Motorola G64 5G if you keep many apps open, want the biggest battery and dislike pre-installed apps.",
    whoB: "Buy the POCO X6 5G if you game, watch a lot of video, or want the phone to charge quickly. Expect some ads and bloatware in the software.",
    verdict:
      "The POCO X6 5G is the better phone overall thanks to its chip, screen and charging. Choose the G64 only for its battery life and cleaner software.",
    winner: "az-poco-x6-5g-8gb-256gb",
    updatedAt: U,
  },
  {
    slug: "motorola-g45-5g-vs-realme-narzo-80x-5g",
    title: "Motorola G45 5G vs realme NARZO 80x 5G: best 5G phone under ₹15,000?",
    description:
      "Motorola G45 5G vs realme NARZO 80x 5G: Snapdragon 6s Gen 3 vs Dimensity 6400, HD+ vs FHD+, 5000 vs 6000mAh and IP69. Honest comparison and verdict.",
    categoryId: "smartphones",
    bestSlug: "smartphones-under-15k",
    a: "az-motorola-g45-5g-8gb-128gb",
    b: "az-realme-narzo-80x-5g-6gb-128gb",
    summary:
      "The G45 has 8GB RAM and near-stock Android, but an HD+ screen and 18W charging. The NARZO 80x has a Full HD+ screen, a 6000mAh battery with 45W charging and IP69 water and dust protection.",
    realityCheck:
      "Both use 120Hz LCD panels, so neither has an AMOLED screen. The G45's 18W charging means a full charge takes noticeably longer than on the NARZO.",
    whoA: "Buy the Motorola G45 5G if clean, ad-free software and the extra RAM matter more to you than screen sharpness or charging speed.",
    whoB: "Buy the realme NARZO 80x 5G if you work outdoors or are rough on phones (IP69), or want the bigger battery and faster charging.",
    verdict:
      "For most people the NARZO 80x 5G is the better buy: sharper screen, bigger battery, much faster charging and better water resistance. The G45 is for buyers who put software first.",
    winner: "az-realme-narzo-80x-5g-6gb-128gb",
    updatedAt: U,
  },
  {
    slug: "poco-m7-plus-5g-vs-iqoo-z10x-5g",
    title: "POCO M7 Plus 5G vs iQOO Z10x 5G: battery or speed under ₹15,000?",
    description:
      "POCO M7 Plus 5G (7000mAh, 144Hz) vs iQOO Z10x 5G (Dimensity 7300, 6500mAh): specs from the listings, pros and cons, and who should buy which.",
    categoryId: "smartphones",
    bestSlug: "smartphones-under-15k",
    a: "az-poco-m7-plus-5g-6gb-128gb",
    b: "az-iqoo-z10x-5g-6gb-128gb",
    summary:
      "Both have 6GB/128GB and Full HD+ LCD screens. The POCO has the bigger 7000mAh battery and a 6.9-inch 144Hz panel. The iQOO has the faster 4nm Dimensity 7300, UFS 3.1 storage and 44W charging.",
    realityCheck:
      "The POCO M7 Plus is large and heavy, which matters if you have small hands. On some iQOO Z10x variants there is no headphone jack, so check the listing if you use wired earphones.",
    whoA: "Buy the POCO M7 Plus 5G if you watch a lot of video, want the biggest battery in this budget and don't mind a big phone.",
    whoB: "Buy the iQOO Z10x 5G if you play games or want the snappiest phone in this budget.",
    verdict:
      "It's a close call that depends on your priority. The iQOO Z10x 5G is the better all-rounder thanks to its faster chip and storage. The POCO M7 Plus wins only if battery and screen size come first.",
    winner: "az-iqoo-z10x-5g-6gb-128gb",
    updatedAt: U,
  },
  {
    slug: "samsung-galaxy-a35-5g-vs-oneplus-nord-ce6",
    title: "Samsung Galaxy A35 5G vs OnePlus Nord CE6: which is better under ₹35,000?",
    description:
      "Galaxy A35 5G vs OnePlus Nord CE6 compared: Exynos 1380 vs Snapdragon 7s Gen 4, 5000 vs 8000mAh, 25W vs 80W, IP67 vs IP69. Honest pros, cons and verdict.",
    categoryId: "smartphones",
    a: "az-samsung-galaxy-a35-5g-8gb-128gb",
    b: "az-oneplus-nord-ce6-8gb-128gb",
    summary:
      "Both have 8GB/128GB and AMOLED screens. The A35 offers a premium glass build, IP67, an OIS camera and Samsung software. The Nord CE6 offers a much bigger 8000mAh battery, 80W charging, a 144Hz 1.5K panel and IP69.",
    realityCheck:
      "On paper the Nord CE6 is ahead on almost every spec. The A35's 25W charging and 5000mAh battery are its weak points. The Nord CE6 can cost more than ₹30,000, so compare live prices.",
    whoA: "Buy the Galaxy A35 5G if build quality, Samsung's update and service network, and a familiar One UI matter more than raw specs.",
    whoB: "Buy the OnePlus Nord CE6 if you are a heavy user or gamer, travel a lot, or want the phone to charge fast.",
    verdict:
      "The OnePlus Nord CE6 is the stronger phone for the money: bigger battery, much faster charging, better screen and better water protection. Choose the A35 for Samsung's ecosystem and build.",
    winner: "az-oneplus-nord-ce6-8gb-128gb",
    updatedAt: U,
  },
  {
    slug: "hp-15-core-5-vs-dell-15-core-ultra-5",
    title: "HP 15 (Intel Core 5) vs Dell 15 (Core Ultra 5 225U): best office laptop?",
    description:
      "HP 15 Intel Core 5 vs Dell 15 Core Ultra 5 225U, both 16GB/512GB, compared on CPU, display, weight and extras such as Office 2024 and the fingerprint reader.",
    categoryId: "laptops",
    a: "az-hp-15-intel-core-5-16gb-512gb",
    b: "az-dell-15-core-ultra-5-225u",
    summary:
      "Both are 15.6-inch Full HD laptops with 16GB RAM, a 512GB SSD, a backlit keyboard and integrated graphics. The HP includes Office 2024 and an FHD webcam with a privacy shutter. The Dell uses the newer Core Ultra 5 225U with an NPU and adds a fingerprint reader.",
    realityCheck:
      "Neither is a gaming or video-editing laptop, because both use integrated graphics. For office work, college and browsing, both will feel similar in daily use.",
    whoA: "Buy the HP 15 if you need Microsoft Office anyway (Office 2024 is included) and value a better webcam for calls. It's also slightly lighter at 1.59kg.",
    whoB: "Buy the Dell 15 if you want the newer Core Ultra chip, fingerprint login and a 300-nit screen.",
    verdict:
      "If you would otherwise pay for Office, the HP 15 is better value. If you already have Office or use Google Docs, the Dell 15 has the more modern processor.",
    updatedAt: U,
  },
];

export function getComparePage(slug: string): ComparePage | undefined {
  return COMPARE_PAGES.find((c) => c.slug === slug);
}

export function comparePagesFor(categoryId: string): ComparePage[] {
  return COMPARE_PAGES.filter((c) => c.categoryId === categoryId);
}
