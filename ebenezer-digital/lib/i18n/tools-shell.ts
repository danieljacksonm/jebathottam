import toolsAll from "@/data/i18n/tools-shell.json";

type ToolsShell = (typeof toolsAll)["en"];
const ALL = toolsAll as Record<string, ToolsShell>;

export function toolsShellCopy(locale: string): ToolsShell {
  return ALL[locale] || ALL.en;
}

export function toolsShellHas(locale: string): boolean {
  return locale === "en" || Boolean(ALL[locale]);
}

export function toolsShellFmt(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{([A-Za-z0-9_]+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
