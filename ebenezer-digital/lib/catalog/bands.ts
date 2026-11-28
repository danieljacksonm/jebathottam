/** Budget bands — shown instead of live prices (Amazon policy: no stale prices). */
export const BUDGET_BANDS: Record<string, { label: string; max: number; order: number }> = {
  "under-1500": { label: "Under ₹1,500", max: 1500, order: 1 },
  "under-2000": { label: "Under ₹2,000", max: 2000, order: 2 },
  "under-2500": { label: "Under ₹2,500", max: 2500, order: 3 },
  "under-3000": { label: "Under ₹3,000", max: 3000, order: 3.5 },
  "under-5000": { label: "Under ₹5,000", max: 5000, order: 4 },
  "under-6000": { label: "Under ₹6,000", max: 6000, order: 5 },
  "under-10k": { label: "Under ₹10,000", max: 10000, order: 6 },
  "under-15k": { label: "Under ₹15,000", max: 15000, order: 7 },
  "under-20k": { label: "Under ₹20,000", max: 20000, order: 8 },
  "under-30k": { label: "Under ₹30,000", max: 30000, order: 9 },
  "under-35k": { label: "Under ₹35,000", max: 35000, order: 10 },
  "under-50k": { label: "Under ₹50,000", max: 50000, order: 11 },
  "under-80k": { label: "Under ₹80,000", max: 80000, order: 12 },
  "under-1l": { label: "Under ₹1,00,000", max: 100000, order: 13 },
};

/** Phone budget filter chips (cumulative: "under 15k" includes under 10k). */
export const PHONE_BAND_FILTERS = ["under-10k", "under-15k", "under-20k", "under-30k", "under-35k", "under-50k"] as const;

export function bandLabel(band?: string): string | null {
  return band && BUDGET_BANDS[band] ? BUDGET_BANDS[band].label : null;
}

export function bandMax(band?: string): number {
  return band && BUDGET_BANDS[band] ? BUDGET_BANDS[band].max : Number.POSITIVE_INFINITY;
}
