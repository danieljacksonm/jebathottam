/**
 * Client stand-in for data/i18n/page-ui.json (~360 KB, every locale).
 * next.config.js swaps the JSON for this module in browser bundles; the root layout
 * inlines only the current locale as window.__EBEN_PAGE_UI__.
 */
type Bag = Record<string, unknown>;
const read = (): Bag =>
  (typeof window !== "undefined" && (window as unknown as { __EBEN_PAGE_UI__?: Bag }).__EBEN_PAGE_UI__) || {};
const overlay = new Proxy({} as Bag, {
  get: (_t, k) => (typeof k === "string" ? read()[k] : undefined),
  has: (_t, k) => typeof k === "string" && k in read(),
  ownKeys: () => Reflect.ownKeys(read()),
  getOwnPropertyDescriptor: (_t, k) =>
    typeof k === "string" && k in read() ? { configurable: true, enumerable: true, value: read()[k] } : undefined,
});
export default overlay;
