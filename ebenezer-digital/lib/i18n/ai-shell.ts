import { readFileSync } from "fs";
import path from "path";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";

export type AiShellCopy = {
  opening: string;
  blogKicker: string;
  blogH: string;
  blogDek: string;
  blogMore: string;
  blogEmpty: string;
  ask: string;
  askLead: string;
  chips: Record<string, string>;
};

let cache: Record<string, AiShellCopy> | null = null;
function packs() {
  if (cache) return cache;
  cache = JSON.parse(readFileSync(path.join(process.cwd(), "data/i18n/ai-shell.json"), "utf8"));
  return cache!;
}
export function aiShellCopy(locale?: string): AiShellCopy {
  const loc = locale || resolveRequestLocale();
  const all = packs();
  return all[loc] || all.en;
}

export function aiShellHas(locale: string): boolean {
  return locale === "en" || Boolean(packs()[locale]);
}
