import type { FreeToolCategory } from "./registry";
import { FREE_TOOLS } from "./registry";

/**
 * ebenezerdigital.net's own tools that are not among the 82 (lib/network/registry.ts holds their
 * full data and components/network/tools their UI). Listed here so the directory, category pages
 * and sitemap show one merged set. Near-duplicates were 301'd to the 82 (lib/free-tools-routing.ts).
 */
export type NetCard = { slug: string; name: string; category: FreeToolCategory; description: string; keywords?: string[] };

export const NET_EXTRA_TOOLS: NetCard[] = [
  { slug: "json-validator", name: "JSON Validator", category: "Developer", description: "Check whether a JSON string is valid and see clear error messages." },
  { slug: "html-formatter", name: "HTML Formatter", category: "Developer", description: "Beautify HTML indentation for readability." },
  { slug: "css-formatter", name: "CSS Formatter", category: "Developer", description: "Beautify or minify CSS for development and delivery." },
  { slug: "javascript-formatter", name: "JavaScript Formatter", category: "Developer", description: "Beautify JavaScript with clean, consistent indentation in your browser." },
  { slug: "canonical-url-generator", name: "Canonical URL Generator", category: "SEO & Web", description: "Generate a canonical link tag for duplicate URL control." },
  { slug: "keyword-density", name: "Keyword Density Checker", category: "SEO & Web", description: "Analyze word frequency in a passage of text." },
  { slug: "text-cleaner", name: "Text Cleaner", category: "Text", description: "Remove extra spaces, blank lines, and tidy pasted text." },
  { slug: "time-calculator", name: "Time Calculator", category: "Calculators", description: "Add or subtract hours and minutes from a starting time." },
  { slug: "invoice-calculator", name: "Invoice Calculator", category: "Calculators", description: "Add line items, tax, and discounts to estimate an invoice total." },
  { slug: "ai-prompt-generator", name: "AI Prompt Generator", category: "Text", description: "Build clearer prompts for writing, coding, and research tasks." },
  { slug: "prompt-formatter", name: "Prompt Formatter", category: "Text", description: "Clean and structure a messy prompt into clear sections." },
  { slug: "ai-text-helper", name: "AI Text Helper", category: "Text", description: "Tidy, simplify or shorten text instantly \u2014 or send it to Ebenezer AI to expand or change tone." },
  { slug: "ai-content-outline", name: "AI Content Outline Generator", category: "SEO & Web", description: "Create a blog or guide outline from a topic and audience." },
  { slug: "ai-seo-brief", name: "AI SEO Brief Generator", category: "SEO & Web", description: "Draft an SEO content brief template for a target keyword." },
];

/** Every free tool on ebenezerdigital.net (82 + .net-only), in directory order. */
export const ALL_FREE_TOOLS: NetCard[] = [...FREE_TOOLS, ...NET_EXTRA_TOOLS];
