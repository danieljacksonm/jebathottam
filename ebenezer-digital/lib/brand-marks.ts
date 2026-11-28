/** E + symbol marks for Ebenezer products */

export const E_MARKS = {
  studio: "/brand/eben-mark.svg",
  ai: "/brand/eben-mark.svg",
  news: "/brand/eben-mark.svg",
  journal: "/brand/eben-mark.svg",
  store: "/brand/eben-mark.svg",
  tools: "/brand/eben-mark.svg",
  discover: "/brand/eben-mark.svg",
  catalog: "/brand/eben-mark.svg",
  network: "/brand/eben-mark.svg",
  info: "/brand/eben-mark.svg",
  software: "/brand/e-software.svg",
  "ui kits": "/brand/e-ui.svg",
  "business tools": "/brand/e-tools.svg",
  templates: "/brand/e-templates.svg",
  ebooks: "/brand/e-ebooks.svg",
  graphics: "/brand/e-graphics.svg",
  bundles: "/brand/e-bundles.svg",
  freebies: "/brand/e-freebies.svg",
} as const;

export function markForCategory(category: string): string {
  const key = category.trim().toLowerCase() as keyof typeof E_MARKS;
  return E_MARKS[key] || E_MARKS.store;
}
