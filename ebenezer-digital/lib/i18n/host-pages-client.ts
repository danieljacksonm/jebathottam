/**
 * Client stand-in for the non-English data/i18n/host-pages/*.json packs.
 * next.config.js swaps each pack for this module (locale in the resource query) in browser
 * bundles; the root layout inlines only the active locale as window.__EBEN_HOST_PAGES__.
 */
declare const __resourceQuery: string;
type Bag = Record<string, unknown>;
const locale = (typeof __resourceQuery === "string" ? __resourceQuery : "").replace(/^\?/, "");
const read = (): Bag => {
  if (typeof window === "undefined") return {};
  const all = (window as unknown as { __EBEN_HOST_PAGES__?: Record<string, Bag> }).__EBEN_HOST_PAGES__;
  return (all && all[locale]) || {};
};
const pack = new Proxy({} as Bag, {
  get: (_t, k) => (typeof k === "string" ? read()[k] : undefined),
  has: (_t, k) => typeof k === "string" && k in read(),
  ownKeys: () => Reflect.ownKeys(read()),
  getOwnPropertyDescriptor: (_t, k) =>
    typeof k === "string" && k in read() ? { configurable: true, enumerable: true, value: read()[k] } : undefined,
});
export default pack;
