import { cookies, headers } from "next/headers";

/** Server-side currency guess: saved choice → CDN/nginx country header → Accept-Language. auto=true lets the client refine by timezone. */
export function detectCurrency(): { cur: "INR" | "USD"; auto: boolean } {
  const saved = cookies().get("eb_cur")?.value;
  if (saved === "INR" || saved === "USD") return { cur: saved, auto: false };
  const h = headers();
  const country = (h.get("cf-ipcountry") || h.get("x-country") || h.get("x-country-code") || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(country) && country !== "XX" && country !== "T1") return { cur: country === "IN" ? "INR" : "USD", auto: false };
  const al = (h.get("accept-language") || "").toLowerCase();
  if (/(^|[,\s])(en-in|hi|ta|te|ml|kn|mr|bn|gu|pa)(\b|-|;|,)/.test(al)) return { cur: "INR", auto: false };
  return { cur: "USD", auto: true };
}
