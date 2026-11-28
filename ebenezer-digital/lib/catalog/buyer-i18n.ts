/**
 * Tamil (and later other) overlays for /best and /compare buyer pages.
 * File: data/i18n/buyer-<locale>.json, written by scripts/translate-buyer-pages.ts.
 * An overlay is used only while its sourceHash matches the current English text,
 * so an autopilot rewrite of the English intro falls back to English (not stale Tamil).
 */
import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import type { BestPage } from "@/lib/catalog/autopilot";
import { BEST_EDITORIAL, type ComparePage } from "@/lib/catalog/editorial";

export const BUYER_LOCALES = ["ta", "hi"] as const;
export type BuyerLocale = (typeof BUYER_LOCALES)[number];

export type BestTa = { title: string; description: string; intro: string; checklist: string[]; realityCheck?: string; whoShouldBuy?: string; verdict?: string; sourceHash: string };
export type CompareTa = { title: string; short: string; description: string; summary: string; realityCheck: string; whoA: string; whoB: string; verdict: string; sourceHash: string };
export type ProductTa = { shortDescription?: string; verdict?: string; pros: string[]; cons: string[]; bestFor?: string[]; notIdealFor?: string[]; sourceHash: string };
export type BuyerOverlay = { best: Record<string, BestTa>; compare: Record<string, CompareTa>; products: Record<string, ProductTa> };

export const hashOf = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
export const bestSource = (p: BestPage) => {
  const e = BEST_EDITORIAL[p.slug];
  return { title: p.title, intro: p.intro, checklist: p.checklist, realityCheck: e?.realityCheck, whoShouldBuy: e?.whoShouldBuy, verdict: e?.verdict };
};
export const compareSource = (c: ComparePage) => ({ title: c.title, description: c.description, summary: c.summary, realityCheck: c.realityCheck, whoA: c.whoA, whoB: c.whoB, verdict: c.verdict });
export const productSource = (p: {
  shortDescription?: string;
  verdict?: string;
  pros: string[];
  cons: string[];
  bestFor?: string[];
  notIdealFor?: string[];
}) => ({
  shortDescription: (p.shortDescription || "").slice(0, 220),
  verdict: p.verdict,
  pros: p.pros.slice(0, 4),
  cons: p.cons.slice(0, 3),
  bestFor: (p.bestFor || []).slice(0, 4),
  notIdealFor: (p.notIdealFor || []).slice(0, 3),
});

export const overlayFile = (loc: string) => path.join(process.cwd(), "data", "i18n", `buyer-${loc}.json`);
let cache: { loc: string; mtime: number; data: BuyerOverlay } | null = null;
export function loadBuyerOverlay(loc: string): BuyerOverlay | null {
  if (!(BUYER_LOCALES as readonly string[]).includes(loc)) return null;
  try {
    const f = overlayFile(loc);
    const m = fs.statSync(f).mtimeMs;
    if (cache && cache.loc === loc && cache.mtime === m) return cache.data;
    const data = JSON.parse(fs.readFileSync(f, "utf8")) as BuyerOverlay;
    cache = { loc, mtime: m, data };
    return data;
  } catch {
    return null;
  }
}
export function bestTa(p: BestPage, loc: string): BestTa | null {
  const o = loadBuyerOverlay(loc)?.best[p.slug];
  return o && o.sourceHash === hashOf(bestSource(p)) ? o : null;
}
export function compareTa(c: ComparePage, loc: string): CompareTa | null {
  const o = loadBuyerOverlay(loc)?.compare[c.slug];
  return o && o.sourceHash === hashOf(compareSource(c)) ? o : null;
}
export function productTa(p: { id: string; shortDescription?: string; verdict?: string; pros: string[]; cons: string[]; bestFor?: string[]; notIdealFor?: string[] }, loc: string): ProductTa | null {
  const o = loadBuyerOverlay(loc)?.products[p.id];
  return o && o.sourceHash === hashOf(productSource(p)) ? o : null;
}

const UI_EN = {
  products: "Products", guides: "Buying guides", updated: "Updated",
  bestNote: "Budget bands, not live prices. Price may change, check store. As an Amazon Associate we earn from qualifying purchases.",
  compareNote: "Specs from the product listings. Price may change, check store. As an Amazon Associate we earn from qualifying purchases.",
  reality: "Reality check:", who: "Who should buy:", verdict: "Verdict", checkList: "Check these on the Amazon listing",
  picks: "Our picks", pros: "Pros", cons: "Cons", buy: "Buy on Amazon", details: "Details →", checkPrice: "Check price on Amazon",
  bestDisc: "As an Amazon Associate we earn from qualifying purchases. Picks are chosen on listing facts and popularity; we don't accept payment for placement. Prices change often — the price on Amazon.in at checkout is final.",
  compareDisc: "As an Amazon Associate we earn from qualifying purchases. We don't accept payment for placement. Price may change, check store: the price at checkout is final.",
  topPick: "Top pick:", h2h: "Head-to-head comparisons", more: "More buying guides", specs: "Specs side by side", spec: "Spec",
  related: "Related", priceShort: "price", stickyDisc: "Affiliate links — we may earn a commission. Price may change, check store.",
  tamilNote: "",
  // Product detail (/p)
  pdVerdict: "Ebenezer verdict", pdProsCons: "Pros & cons", pdLike: "What we like", pdWatch: "Watch out for",
  pdWho: "Who should buy it?", pdGreat: "Great for", pdNotIdeal: "Not ideal for", pdSpecs: "Full specifications",
  pdBrand: "Brand", pdModel: "Model", pdFaq: "FAQ", pdPrice: "Price", pdBand: "Budget band:",
  pdAffiliateFine: "Affiliate link · same price for you", pdNoMerchant: "No merchant link yet.",
  pdSoldVia: "Sold & delivered via", pdSeeOffers: "See live offers, EMI & exchange on Amazon",
  pdWarrantyFallback: "Manufacturer warranty",
  pdDisc: "As an Amazon Associate we earn from qualifying purchases. Price is the same for you.",
  pdSimilar: "Similar", pdSeeAll: "See all →", pdLastReviewed: "Last reviewed",
  pdStickySub: "Check price on Amazon", pdStickyDisc: "Affiliate link — we may earn a commission.",
  pdInStock: "In stock when checked", pdSpecsFine: "Specs from the brand / Amazon listing. Variants and colours differ — confirm on Amazon before ordering.",
  pdYes: "Yes", pdNo: "No",
};
const UI_TA: typeof UI_EN = {
  products: "பொருட்கள்", guides: "வாங்கும் வழிகாட்டிகள்", updated: "புதுப்பித்தது",
  bestNote: "இது பட்ஜெட் வரம்பு மட்டும், நேரடி விலை அல்ல. விலை மாறலாம், கடையில் சரிபாருங்கள். Amazon Associate ஆக, தகுதியான வாங்குதல்களில் நாங்கள் கமிஷன் பெறுகிறோம்.",
  compareNote: "விவரக்குறிப்புகள் பொருள் பட்டியலில் இருந்து எடுக்கப்பட்டவை. விலை மாறலாம், கடையில் சரிபாருங்கள். Amazon Associate ஆக, தகுதியான வாங்குதல்களில் நாங்கள் கமிஷன் பெறுகிறோம்.",
  reality: "உண்மை நிலை:", who: "யார் வாங்கலாம்:", verdict: "எங்கள் முடிவு", checkList: "Amazon பக்கத்தில் இவற்றைச் சரிபாருங்கள்",
  picks: "எங்கள் தேர்வுகள்", pros: "நன்மைகள்", cons: "குறைகள்", buy: "Amazon-ல் வாங்க", details: "விவரங்கள் →", checkPrice: "Amazon-ல் விலையைப் பாருங்கள்",
  bestDisc: "Amazon Associate ஆக, தகுதியான வாங்குதல்களில் நாங்கள் கமிஷன் பெறுகிறோம். பட்டியல் தகவல்களும் பிரபலமும் வைத்தே தேர்வு செய்கிறோம்; இடம் தர பணம் வாங்குவதில்லை. விலை அடிக்கடி மாறும் — Amazon.in-ல் பணம் செலுத்தும்போது உள்ள விலையே இறுதி.",
  compareDisc: "Amazon Associate ஆக, தகுதியான வாங்குதல்களில் நாங்கள் கமிஷன் பெறுகிறோம். இடம் தர பணம் வாங்குவதில்லை. விலை மாறலாம், கடையில் சரிபாருங்கள்: பணம் செலுத்தும்போது உள்ள விலையே இறுதி.",
  topPick: "முதல் தேர்வு:", h2h: "நேருக்கு நேர் ஒப்பீடுகள்", more: "மேலும் வாங்கும் வழிகாட்டிகள்", specs: "விவரக்குறிப்புகள் பக்கம் பக்கமாக", spec: "அம்சம்",
  related: "தொடர்புடையவை", priceShort: "விலை", stickyDisc: "இவை affiliate இணைப்புகள் — நாங்கள் கமிஷன் பெறலாம். விலை மாறலாம், கடையில் சரிபாருங்கள்.",
  tamilNote: "மாடல் பெயர்களும் சில எண்களும் ஆங்கிலத்திலேயே இருக்கும் — அவை மாற்றப்படவில்லை.",
  pdVerdict: "எபேனேசர் முடிவு", pdProsCons: "நன்மைகள் & குறைகள்", pdLike: "எங்களுக்குப் பிடித்தது", pdWatch: "கவனிக்க வேண்டியவை",
  pdWho: "யார் வாங்கலாம்?", pdGreat: "இதற்கு நல்லது", pdNotIdeal: "இதற்கு ஏற்றதல்ல", pdSpecs: "முழு விவரக்குறிப்புகள்",
  pdBrand: "பிராண்ட்", pdModel: "மாடல்", pdFaq: "அடிக்கடி கேட்கும் கேள்விகள்", pdPrice: "விலை", pdBand: "பட்ஜெட் வரம்பு:",
  pdAffiliateFine: "Affiliate இணைப்பு · உங்களுக்கு விலை மாறாது", pdNoMerchant: "இன்னும் கடை இணைப்பு இல்லை.",
  pdSoldVia: "விற்பனை & டெலிவரி", pdSeeOffers: "Amazon-ல் தற்போதைய சலுகை, EMI, எக்ஸ்சேஞ்ச் பாருங்கள்",
  pdWarrantyFallback: "உற்பத்தியாளர் உத்தரவாதம்",
  pdDisc: "Amazon Associate ஆக, தகுதியான வாங்குதல்களில் நாங்கள் கமிஷன் பெறுகிறோம். உங்களுக்கு விலை அதேதான்.",
  pdSimilar: "ஒத்த", pdSeeAll: "அனைத்தும் →", pdLastReviewed: "கடைசியாக பார்த்தது",
  pdStickySub: "Amazon-ல் விலையைப் பாருங்கள்", pdStickyDisc: "Affiliate இணைப்பு — நாங்கள் கமிஷன் பெறலாம்.",
  pdInStock: "பார்த்தபோது ஸ்டாக்கில் இருந்தது", pdSpecsFine: "விவரங்கள் பிராண்ட் / Amazon பட்டியலில் இருந்து. வேரியண்ட், நிறம் மாறலாம் — ஆர்டர் செய்யும் முன் Amazon-ல் உறுதிப்படுத்துங்கள்.",
  pdYes: "ஆம்", pdNo: "இல்லை",
};

const UI_HI: typeof UI_EN = {
  products: "प्रोडक्ट्स", guides: "खरीदारी गाइड", updated: "अपडेट",
  bestNote: "यह बजट बैंड है, लाइव कीमत नहीं। कीमत बदल सकती है — स्टोर पर जाँचें। Amazon Associate के रूप में योग्य खरीद पर हमें कमीशन मिल सकता है।",
  compareNote: "स्पेक लिस्टिंग से हैं। कीमत बदल सकती है — स्टोर पर जाँचें। Amazon Associate के रूप में योग्य खरीद पर हमें कमीशन मिल सकता है।",
  reality: "असलियत:", who: "किसे खरीदना चाहिए:", verdict: "हमारा फैसला", checkList: "Amazon लिस्टिंग पर ये जाँचें",
  picks: "हमारी पसंद", pros: "फायदे", cons: "नुकसान", buy: "Amazon पर खरीदें", details: "विवरण →", checkPrice: "Amazon पर कीमत देखें",
  bestDisc: "Amazon Associate के रूप में योग्य खरीद पर हमें कमीशन मिल सकता है। हम लिस्टिंग तथ्यों और लोकप्रियता से चुनते हैं; प्लेसमेंट के लिए पैसे नहीं लेते। कीमत अक्सर बदलती है — checkout पर Amazon.in की कीमत अंतिम है।",
  compareDisc: "Amazon Associate के रूप में योग्य खरीद पर हमें कमीशन मिल सकता है। प्लेसमेंट के लिए पैसे नहीं लेते। कीमत बदल सकती है — checkout की कीमत अंतिम है।",
  topPick: "टॉप पिक:", h2h: "सीधे तुलना", more: "और खरीदारी गाइड", specs: "स्पेक साथ-साथ", spec: "स्पेक",
  related: "संबंधित", priceShort: "कीमत", stickyDisc: "अफिलिएट लिंक — हमें कमीशन मिल सकता है। कीमत बदल सकती है, स्टोर पर जाँचें।",
  tamilNote: "मॉडल नाम और कुछ नंबर अंग्रेज़ी में ही रहेंगे — वे बदले नहीं गए।",
  pdVerdict: "एबेनेज़र फैसला", pdProsCons: "फायदे और नुकसान", pdLike: "हमें क्या पसंद", pdWatch: "ध्यान रखें",
  pdWho: "किसे खरीदना चाहिए?", pdGreat: "इसके लिए अच्छा", pdNotIdeal: "इसके लिए ठीक नहीं", pdSpecs: "पूरी स्पेसिफिकेशन",
  pdBrand: "ब्रांड", pdModel: "मॉडल", pdFaq: "अक्सर पूछे जाने वाले सवाल", pdPrice: "कीमत", pdBand: "बजट बैंड:",
  pdAffiliateFine: "अफिलिएट लिंक · आपके लिए कीमत वही", pdNoMerchant: "अभी कोई स्टोर लिंक नहीं।",
  pdSoldVia: "बिक्री और डिलीवरी", pdSeeOffers: "Amazon पर लाइव ऑफर, EMI और एक्सचेंज देखें",
  pdWarrantyFallback: "निर्माता वारंटी",
  pdDisc: "Amazon Associate के रूप में योग्य खरीद पर हमें कमीशन मिल सकता है। आपके लिए कीमत वही रहती है।",
  pdSimilar: "मिलते-जुलते", pdSeeAll: "सभी देखें →", pdLastReviewed: "आखिरी समीक्षा",
  pdStickySub: "Amazon पर कीमत देखें", pdStickyDisc: "अफिलिएट लिंक — हमें कमीशन मिल सकता है।",
  pdInStock: "जाँचते समय स्टॉक में", pdSpecsFine: "स्पेक ब्रांड / Amazon लिस्टिंग से। वेरिएंट और रंग अलग हो सकते हैं — ऑर्डर से पहले Amazon पर पुष्टि करें।",
  pdYes: "हाँ", pdNo: "नहीं",
};
export const buyerUi = (loc: string) => (loc === "ta" ? UI_TA : loc === "hi" ? UI_HI : UI_EN);
export const SPEC_LABELS_HI: Record<string, string> = {
  network: "नेटवर्क", chipset: "चिपसेट", cpu: "प्रोसेसर", ram_gb: "RAM", storage_gb: "स्टोरेज",
  display: "डिस्प्ले", refresh_hz: "रिफ्रेश रेट", battery_mah: "बैटरी", charging_w: "वायर्ड चार्जिंग",
  main_camera_mp: "मेन कैमरा", ip_rating: "पानी/धूल सुरक्षा", ois: "OIS", os_updates: "सॉफ़्टवेयर अपडेट",
  headphone_jack: "3.5mm हेडफ़ोन जैक", capacity_mah: "क्षमता", output_w: "अधिकतम आउटपुट",
  playback_hours: "कुल प्लेबैक", latency_ms: "लो-लेटेंसी", water_resistance: "पानी प्रतिरोध",
  anc: "ANC", cable_included: "बॉक्स में केबल", weight: "वज़न", capacity_gb: "क्षमता",
  vram_gb: "VRAM", display_inches: "स्क्रीन साइज़", weight_kg: "वज़न", battery_wh: "बैटरी",
};
export const SPEC_LABELS_TA: Record<string, string> = {
  network: "நெட்வொர்க்",
  chipset: "சிப்செட்",
  cpu: "பிராசசர்",
  ram_gb: "RAM",
  storage_gb: "ஸ்டோரேஜ்",
  display: "டிஸ்ப்ளே",
  refresh_hz: "ரெஃப்ரெஷ் ரேட்",
  battery_mah: "பேட்டரி",
  charging_w: "வயர் சார்ஜிங்",
  main_camera_mp: "மெயின் கேமரா",
  ip_rating: "நீர்/தூசு பாதுகாப்பு",
  ois: "OIS",
  os_updates: "சாஃப்ட்வேர் அப்டேட்",
  headphone_jack: "3.5mm ஹெட்போன் ஜாக்",
  capacity_mah: "கொள்ளளவு",
  output_w: "அதிகபட்ச வெளியீடு",
  playback_hours: "மொத்த பிளேபேக்",
  latency_ms: "லோ-லேட்டன்சி",
  water_resistance: "நீர் எதிர்ப்பு",
  anc: "ANC",
  cable_included: "பாக்ஸில் கேபிள்",
  weight: "எடை",
  capacity_gb: "கொள்ளளவு",
  vram_gb: "VRAM",
  display_inches: "ஸ்கிரீன் அளவு",
  weight_kg: "எடை",
  battery_wh: "பேட்டரி",
};

/** Spec label for product detail; falls back to a cleaned English key. */
export function specLabelLocalized(k: string, loc: string): string {
  if (loc === "ta" && SPEC_LABELS_TA[k]) return SPEC_LABELS_TA[k];
  if (loc === "hi" && SPEC_LABELS_HI[k]) return SPEC_LABELS_HI[k];
  const EN: Record<string, string> = {
    network: "Network", chipset: "Processor", ram_gb: "RAM", storage_gb: "Storage", display: "Display",
    refresh_hz: "Refresh rate", battery_mah: "Battery", charging_w: "Wired charging", main_camera_mp: "Main camera",
    ip_rating: "Water / dust rating", ois: "Optical image stabilisation", os_updates: "Software updates",
    headphone_jack: "3.5mm headphone jack", capacity_mah: "Capacity", output_w: "Max output",
    playback_hours: "Total playback", latency_ms: "Low-latency mode", water_resistance: "Water resistance",
    anc: "Active noise cancellation", cable_included: "Cable in box",
  };
  return EN[k] || k.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}



/** Catalog homepage + nav chrome (products.ebenezerdigital.com/). */
const HOME_EN = {
  title: "Ebenezer Products — Every digital product, every store, one place",
  description: "Phones, laptops and gadgets compared across Amazon, Flipkart, AliExpress, Croma and brand stores. Honest picks by budget from Ebenezer Digital, Madurai.",
  kickerPrefix: "Updated",
  h1: "Every digital product, every store, one place.",
  sub: "Phones, laptops, PC parts, accessories, software, domains and hosting. We put Amazon, Flipkart, Croma, Tata CLiQ and the brand stores side by side, so you can see who has it, at what price, before you buy. Not sure where to start? Pick a phone budget below.",
  ctaCompare: "Compare prices across stores",
  ctaHosting: "Domains & hosting",
  tag: "Honest picks · Madurai",
  searchLabel: "Search products",
  searchPh: "Search any product, for example Poco X3",
  searchBtn: "Search",
  compare: "Compare",
  topPicks: "Top picks",
  guide: "Guide",
  vs: "VS",
  rising: "High interest right now",
  risingNote: "These move to the front because people on this site are opening them and clicking through to buy. A buy click ranks higher than a page view.",
  pricesChecking: "Prices people are checking",
  under15: "Top picks under ₹15,000",
  shopByCat: "Shop by category",
  earbuds: "Earbuds & smartwatches",
  laptops: "Laptops for college & office",
  addons: "Small things worth adding to the cart",
  howChoose: "How we choose",
  buyingGuides: "Buying guides",
  seeAll: "See all →",
  nav: {
    "Price compare": "Price compare",
    Mobiles: "Mobiles",
    "Under ₹15k": "Under ₹15k",
    Earbuds: "Earbuds",
    Smartwatches: "Smartwatches",
    Laptops: "Laptops",
    Tablets: "Tablets",
    "Power banks": "Power banks",
    Chargers: "Chargers",
    "Fire TV": "Fire TV",
    Kindle: "Kindle",
    "Buying guides": "Buying guides",
  } as Record<string, string>,
  risingComparedNote: "Store clicks on Amazon and Flipkart for these models. Open one to compare the live price before you buy.",
  allPrices: "All prices",
  phones15Note: "5G phones we would recommend to family. Tap the price button for today's Amazon price and bank offers.",
  picksCount: "{n} picks",
  budgets: {
    "under-10k": { label: "Under ₹10,000", note: "Calls, WhatsApp, YouTube" },
    "under-15k": { label: "Under ₹15,000", note: "Best value 5G" },
    "under-20k": { label: "Under ₹20,000", note: "AMOLED & better cameras" },
    "under-30k": { label: "Under ₹30,000", note: "Fast chips, big batteries" },
    "under-35k": { label: "Under ₹35,000", note: "Near-flagship" },
  } as Record<string, { label: string; note: string }>,
};
const HOME_TA: typeof HOME_EN = {
  title: "Ebenezer Products — ஒவ்வொரு டிஜிட்டல் பொருளும், ஒவ்வொரு கடையும், ஒரே இடம்",
  description: "Amazon, Flipkart, AliExpress, Croma மற்றும் பிராண்ட் கடைகளில் போன்கள், லேப்டாப்கள், கேஜெட்கள் ஒப்பீடு. மதுரையில் Ebenezer Digital-இன் நேர்மையான பட்ஜெட் தேர்வுகள்.",
  kickerPrefix: "புதுப்பித்தது",
  h1: "ஒவ்வொரு டிஜிட்டல் பொருளும், ஒவ்வொரு கடையும், ஒரே இடம்.",
  sub: "போன்கள், லேப்டாப்கள், PC பாகங்கள், ஆக்சஸரிகள், மென்பொருள், டொமைன் மற்றும் ஹோஸ்டிங். Amazon, Flipkart, Croma, Tata CLiQ மற்றும் பிராண்ட் கடைகளை அருகருகே காட்டுகிறோம் — யார் வைத்திருக்கிறார்கள், என்ன விலை என்று வாங்கும் முன் தெரியும். எங்கே தொடங்குவது என்று தெரியவில்லையா? கீழே ஒரு போன் பட்ஜெட்டைத் தேர்ந்தெடுங்கள்.",
  ctaCompare: "கடைகள் முழுவதும் விலையை ஒப்பிடுங்கள்",
  ctaHosting: "டொமைன் & ஹோஸ்டிங்",
  tag: "நேர்மையான தேர்வுகள் · மதுரை",
  searchLabel: "பொருட்களைத் தேடுங்கள்",
  searchPh: "எந்தப் பொருளையும் தேடுங்கள், உதா. Poco X3",
  searchBtn: "தேடு",
  compare: "ஒப்பிடு",
  topPicks: "முதன்மை தேர்வுகள்",
  guide: "வழிகாட்டி",
  vs: "VS",
  rising: "இப்போது அதிக ஆர்வம்",
  risingNote: "இந்த தளத்தில் மக்கள் திறந்து வாங்கக் கிளிக் செய்வதால் இவை முன்னால் வருகின்றன. வாங்கும் கிளிக் பக்கப் பார்வையை விட உயர்ந்தது.",
  pricesChecking: "மக்கள் பார்க்கும் விலைகள்",
  under15: "₹15,000-க்குள் முதன்மை தேர்வுகள்",
  shopByCat: "வகைப்படி வாங்குங்கள்",
  earbuds: "இயர்பட்ஸ் & ஸ்மார்ட்வாட்ச்கள்",
  laptops: "கல்லூரி & அலுவலக லேப்டாப்கள்",
  addons: "கார்ட்டில் சேர்க்கத் தகுந்த சிறியவை",
  howChoose: "நாங்கள் எப்படி தேர்வு செய்கிறோம்",
  buyingGuides: "வாங்கும் வழிகாட்டிகள்",
  seeAll: "அனைத்தும் →",
  nav: {
    "Price compare": "விலை ஒப்பீடு",
    Mobiles: "மொபைல்கள்",
    "Under ₹15k": "₹15k-க்குள்",
    Earbuds: "இயர்பட்ஸ்",
    Smartwatches: "ஸ்மார்ட்வாட்ச்",
    Laptops: "லேப்டாப்கள்",
    Tablets: "டேப்லெட்கள்",
    "Power banks": "பவர் பேங்க்",
    Chargers: "சார்ஜர்கள்",
    "Fire TV": "Fire TV",
    Kindle: "Kindle",
    "Buying guides": "வாங்கும் வழிகாட்டிகள்",
  },
  risingComparedNote: "இந்த மாடல்களுக்கு Amazon மற்றும் Flipkart-ல் கிளிக்குகள். வாங்கும் முன் நேரடி விலையை ஒப்பிட ஒன்றைத் திறக்கவும்.",
  allPrices: "அனைத்து விலைகள்",
  phones15Note: "குடும்பத்திற்கு நாங்கள் பரிந்துரைக்கும் 5G போன்கள். இன்றைய Amazon விலை மற்றும் வங்கிச் சலுகைகளுக்கு விலை பொத்தானைத் தட்டவும்.",
  picksCount: "{n} தேர்வுகள்",
  budgets: {
    "under-10k": { label: "₹10,000-க்குள்", note: "கால், WhatsApp, YouTube" },
    "under-15k": { label: "₹15,000-க்குள்", note: "சிறந்த மதிப்புள்ள 5G" },
    "under-20k": { label: "₹20,000-க்குள்", note: "AMOLED & சிறந்த கேமரா" },
    "under-30k": { label: "₹30,000-க்குள்", note: "வேகமான சிப், பெரிய பேட்டரி" },
    "under-35k": { label: "₹35,000-க்குள்", note: "ஃபிளாக்ஷிப் அருகில்" },
  },
};
const HOME_HI: typeof HOME_EN = {
  title: "Ebenezer Products — हर डिजिटल प्रोडक्ट, हर स्टोर, एक जगह",
  description: "Amazon, Flipkart, AliExpress, Croma और ब्रांड स्टोर पर फ़ोन, लैपटॉप और गैजेट की तुलना। मदुरै से Ebenezer Digital की ईमानदार बजट पसंद।",
  kickerPrefix: "अपडेट",
  h1: "हर डिजिटल प्रोडक्ट, हर स्टोर, एक जगह।",
  sub: "फ़ोन, लैपटॉप, PC पार्ट्स, एक्सेसरीज़, सॉफ़्टवेयर, डोमेन और होस्टिंग। हम Amazon, Flipkart, Croma, Tata CLiQ और ब्रांड स्टोर को साथ रख कर दिखाते हैं — किसके पास है, किस कीमत पर, खरीदने से पहले। कहाँ से शुरू करें? नीचे फ़ोन बजट चुनें।",
  ctaCompare: "स्टोरों पर कीमत तुलना करें",
  ctaHosting: "डोमेन और होस्टिंग",
  tag: "ईमानदार पसंद · मदुरै",
  searchLabel: "प्रोडक्ट खोजें",
  searchPh: "कोई भी प्रोडक्ट खोजें, जैसे Poco X3",
  searchBtn: "खोजें",
  compare: "तुलना",
  topPicks: "टॉप पिक्स",
  guide: "गाइड",
  vs: "VS",
  rising: "अभी ज़्यादा रुचि",
  risingNote: "इस साइट पर लोग इन्हें खोलकर खरीद पर क्लिक कर रहे हैं, इसलिए ये आगे आते हैं। खरीद क्लिक पेज व्यू से ऊपर गिना जाता है।",
  pricesChecking: "लोग जो कीमतें देख रहे हैं",
  under15: "₹15,000 तक टॉप पिक्स",
  shopByCat: "श्रेणी से खरीदें",
  earbuds: "ईयरबड्स और स्मार्टवॉच",
  laptops: "कॉलेज और ऑफिस के लैपटॉप",
  addons: "कार्ट में जोड़ने लायक छोटी चीज़ें",
  howChoose: "हम कैसे चुनते हैं",
  buyingGuides: "खरीदारी गाइड",
  seeAll: "सभी देखें →",
  nav: {
    "Price compare": "कीमत तुलना",
    Mobiles: "मोबाइल",
    "Under ₹15k": "₹15k तक",
    Earbuds: "ईयरबड्स",
    Smartwatches: "स्मार्टवॉच",
    Laptops: "लैपटॉप",
    Tablets: "टैबलेट",
    "Power banks": "पावर बैंक",
    Chargers: "चार्जर",
    "Fire TV": "Fire TV",
    Kindle: "Kindle",
    "Buying guides": "खरीदारी गाइड",
  },
  risingComparedNote: "इन मॉडल पर Amazon और Flipkart के क्लिक। खरीदने से पहले लाइव कीमत तुलना के लिए कोई एक खोलें।",
  allPrices: "सभी कीमतें",
  phones15Note: "परिवार को हम जो 5G फ़ोन सुझाएँगे। आज की Amazon कीमत और बैंक ऑफ़र के लिए कीमत बटन टैप करें।",
  picksCount: "{n} पicks",
  budgets: {
    "under-10k": { label: "₹10,000 तक", note: "कॉल, WhatsApp, YouTube" },
    "under-15k": { label: "₹15,000 तक", note: "सबसे अच्छा वैल्यू 5G" },
    "under-20k": { label: "₹20,000 तक", note: "AMOLED और बेहतर कैमरा" },
    "under-30k": { label: "₹30,000 तक", note: "तेज़ चिप, बड़ी बैटरी" },
    "under-35k": { label: "₹35,000 तक", note: "फ़्लैगशिप के करीब" },
  },
};
export const catalogHomeUi = (loc: string) => (loc === "ta" ? HOME_TA : loc === "hi" ? HOME_HI : HOME_EN);
