import { readFileSync } from "fs";
import path from "path";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";

export type JournalHomeCopy = {
  skip: string;
  rss: string;
  newsletter: string;
  wordmark: string;
  tagline: string;
  publishedBy: string;
  latest: string;
  minRead: string;
  emailPh: string;
  security: string;
  money: string;
  ai: string;
  businessTools: string;
  news: string;
  aiTools: string;
  more: string;
  allStories: string;
};

let cache: Record<string, JournalHomeCopy> | null = null;
function packs() {
  if (cache) return cache;
  cache = JSON.parse(readFileSync(path.join(process.cwd(), "data/i18n/journal-home.json"), "utf8"));
  return cache!;
}
export function journalHomeCopy(locale?: string): JournalHomeCopy {
  const loc = locale || resolveRequestLocale();
  const all = packs();
  return all[loc] || all.en;
}
