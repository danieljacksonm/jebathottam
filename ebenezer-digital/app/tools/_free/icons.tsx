"use client";
import { useNx } from "@/components/network/NxI18n";
import Link from "next/link";
import {
  BadgeCheck, Banknote, Binary, BookOpen, Bot, Braces, Building2, Cake, Calculator, CalendarDays,
  CaseSensitive, Clock, Code, Coins, Contact, Contrast, Crop, Dices, FileCode, FileDiff, FileDown, FileImage, FileStack,
  FileText, Fingerprint, Gem, Globe, Hash, HeartPulse, Home, Image as ImageIcon, IndianRupee, KeyRound, Landmark,
  Languages, Link2, ListChecks, ListOrdered, Map, MapPin, MessageCircle, Minimize2, Palette, Percent, PiggyBank,
  QrCode, Receipt, Regex, Repeat, Ruler, Scaling, ScanLine, Scissors, Search, Share2, Sheet, ShieldCheck, Tags,
  Timer, Eraser, Sparkles, FileCheck, TrendingDown, TrendingUp, Type, Volume2, Wallet, Wrench, Youtube, type LucideIcon,
} from "lucide-react";
import type { FreeToolCategory } from "./registry";

/** One simple line icon per tool (no emoji, no letter blobs). */
const BY_SLUG: Record<string, LucideIcon> = {
  "image-compressor": Minimize2, "image-resizer": Scaling, "image-converter": Repeat, "image-cropper": Crop, "image-to-base64": Binary,
  "image-to-pdf": FileImage, "pdf-merge": FileStack, "pdf-split": Scissors, "pdf-compress": FileDown,
  "word-counter": Type, "case-converter": CaseSensitive, "lorem-ipsum-generator": FileText, "text-diff-checker": FileDiff, "remove-duplicate-lines": ListOrdered,
  "json-formatter": Braces, "base64-encoder-decoder": Binary, "url-encoder-decoder": Link2, "color-picker": Palette, "uuid-generator": Fingerprint,
  "hash-generator": Hash, "regex-tester": Regex, "jwt-decoder": KeyRound, "unix-timestamp-converter": Clock, "csv-to-json": Sheet,
  "markdown-to-html": FileCode, "ifsc-code-finder": Landmark, "pincode-finder": MapPin, "gstin-validator": BadgeCheck, "pan-validator": Contact,
  "unit-converter": Ruler, "emi-calculator": Building2, "gst-calculator": Receipt, "age-calculator": Cake, "percentage-calculator": Percent,
  "sip-calculator": TrendingUp, "bmi-calculator": HeartPulse, "income-tax-calculator": IndianRupee, "fd-rd-calculator": PiggyBank,
  "ppf-calculator": PiggyBank, "interest-calculator": Coins, "discount-calculator": Tags, "profit-margin-calculator": TrendingUp,
  "date-calculator": CalendarDays, "bill-split-calculator": Wallet, "number-to-words": BookOpen, "home-loan-prepayment-calculator": Home,
  "salary-calculator": Banknote, "hra-calculator": Home, "gratuity-calculator": Wallet, "epf-calculator": PiggyBank, "nps-calculator": Landmark,
  "lumpsum-calculator": Coins, "swp-calculator": TrendingDown, "cagr-calculator": TrendingUp, "sukanya-samriddhi-calculator": PiggyBank,
  "gold-price-calculator": Gem, "roman-numeral-converter": Hash, "time-zone-converter": Globe,
  "qr-code-generator": QrCode, "password-generator": KeyRound, "upi-qr-code-generator": ScanLine, "vcard-qr-generator": Contact,
  "invoice-generator": Receipt, "quotation-generator": FileText, "receipt-generator": Receipt, "purchase-order-generator": ListChecks,
  "invoice-number-generator": Hash, "rent-receipt-generator": Home, "random-number-picker": Dices, "stopwatch-timer": Timer,
  "whatsapp-link-generator": MessageCircle, "tamil-typing": Languages, "text-to-speech": Volume2,
  "meta-tag-generator": Code, "open-graph-preview": Share2, "robots-txt-generator": Bot, "xml-sitemap-generator": Map,
  "schema-markup-generator": Braces, "slug-generator": Link2, "social-media-character-counter": Type, "youtube-thumbnail-viewer": Youtube,
  "color-contrast-checker": Contrast,
  "json-validator": FileCheck, "html-formatter": FileCode, "css-formatter": FileCode, "javascript-formatter": FileCode,
  "canonical-url-generator": Link2, "keyword-density": Search, "text-cleaner": Eraser, "time-calculator": Clock,
  "invoice-calculator": Receipt, "ai-prompt-generator": Sparkles, "prompt-formatter": Sparkles, "ai-text-helper": Sparkles,
  "ai-content-outline": ListOrdered, "ai-seo-brief": Search,
};

export const CATEGORY_ICON: Record<FreeToolCategory, LucideIcon> = {
  Image: ImageIcon, PDF: FileText, Text: Type, Developer: Code, Calculators: Calculator, Generators: Wrench, Language: Languages, "SEO & Web": Search,
};

export function ToolIcon({ slug, category, size = 18 }: { slug: string; category?: FreeToolCategory; size?: number }) {
  const I = BY_SLUG[slug] || (category ? CATEGORY_ICON[category] : undefined) || Wrench;
  return <I width={size} height={size} strokeWidth={1.75} aria-hidden="true" />;
}

export function CategoryIcon({ category, size = 20 }: { category: FreeToolCategory; size?: number }) {
  const I = CATEGORY_ICON[category] || ShieldCheck;
  return <I width={size} height={size} strokeWidth={1.75} aria-hidden="true" />;
}

export type CardTool = { slug: string; name: string; description: string; category?: FreeToolCategory };

/** Compact tool card: line icon, name, one-line purpose (client — uses Nx i18n). */
export function ToolCard({ t: tool, chars = 88 }: { t: CardTool; chars?: number }) {
  const { t, locale } = useNx();
  const name = t(tool.name);
  const desc = t(tool.description);
  const d = desc.length > chars ? desc.slice(0, chars - 1).replace(/[\s,.;:—-]+\S*$/, "") + "…" : desc;
  const prefix = locale && locale !== "en" ? `/${locale}` : "";
  return (
    <Link href={`${prefix}/tools/${tool.slug}`} className="ft-tcard">
      <span className="ic"><ToolIcon slug={tool.slug} category={tool.category} /></span>
      <span className="tx"><b>{name}</b><span>{d}</span></span>
    </Link>
  );
}

