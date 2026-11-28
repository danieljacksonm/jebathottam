import discoverAll from "@/data/i18n/discover-shell.json";

type DiscoverShell = (typeof discoverAll)["en"];
const ALL = discoverAll as Record<string, DiscoverShell>;

export function discoverShellCopy(locale: string): DiscoverShell {
  return ALL[locale] || ALL.en;
}

export function discoverShellHas(locale: string): boolean {
  return locale === "en" || Boolean(ALL[locale]);
}
