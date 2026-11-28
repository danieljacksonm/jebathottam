import type { Package, WorkItem } from "@/lib/services-pro";
import packagesAll from "@/data/i18n/studio-packages.json";
import workAll from "@/data/i18n/studio-work.json";

type PkgOv = { name: string; for: string; includes: string[]; priceSuffix?: string; detailLabel?: string };
type PackFile = { popular: string; learnMore: string; items: Record<string, PkgOv> };

const PKGS = packagesAll as Record<string, PackFile>;
const WORK = workAll as Record<string, Record<string, { what: string; summary: string }>>;

export function localizePackages(list: Package[], locale: string): { popular: string; learnMore: string; packages: Package[] } {
  const pack = PKGS[locale] || PKGS.en;
  const out = list.map((p) => {
    const o = pack.items[p.name];
    if (!o) return p;
    return {
      ...p,
      name: o.name,
      for: o.for,
      includes: o.includes,
      priceSuffix: o.priceSuffix ?? p.priceSuffix,
      detailLabel: o.detailLabel || p.detailLabel,
    };
  });
  return { popular: pack.popular, learnMore: pack.learnMore, packages: out };
}

export function localizeWork(items: WorkItem[], locale: string): WorkItem[] {
  const pack = WORK[locale];
  if (!pack) return items;
  return items.map((w) => {
    const o = pack[w.key];
    return o ? { ...w, what: o.what, summary: o.summary } : w;
  });
}
