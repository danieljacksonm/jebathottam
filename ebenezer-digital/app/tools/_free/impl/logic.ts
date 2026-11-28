/** Pure, unit-tested logic for the free tools (no DOM). */

export function emi(principal: number, annualRate: number, months: number) {
  if (!(principal > 0) || !(months > 0) || !(annualRate >= 0)) return null;
  const r = annualRate / 12 / 100;
  const e = r === 0 ? principal / months : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const total = e * months;
  const schedule: { year: number; principal: number; interest: number; balance: number }[] = [];
  let bal = principal;
  let yp = 0, yi = 0;
  for (let m = 1; m <= months; m++) {
    const int = bal * r;
    let pr = e - int;
    if (m === months) pr = bal;
    bal = Math.max(0, bal - pr);
    yp += pr; yi += int;
    if (m % 12 === 0 || m === months) {
      schedule.push({ year: Math.ceil(m / 12), principal: yp, interest: yi, balance: bal });
      yp = 0; yi = 0;
    }
  }
  return { emi: e, total, interest: total - principal, schedule };
}

export function gst(amount: number, rate: number, inclusive: boolean) {
  if (!Number.isFinite(amount) || !Number.isFinite(rate) || rate < 0) return null;
  const base = inclusive ? (amount * 100) / (100 + rate) : amount;
  const tax = (base * rate) / 100;
  return { base, tax, total: base + tax, half: tax / 2 };
}

export function sip(monthly: number, annualRate: number, years: number, stepUp = 0) {
  if (!(monthly > 0) || !(years > 0) || !(annualRate >= 0)) return null;
  const r = annualRate / 12 / 100;
  const n = Math.round(years * 12);
  let fv = 0, invested = 0, amt = monthly;
  for (let m = 0; m < n; m++) {
    if (m > 0 && m % 12 === 0) amt *= 1 + stepUp / 100;
    invested += amt;
    fv = (fv + amt) * (1 + r);
  }
  return { invested, value: fv, gain: fv - invested };
}

export function ageBetween(dob: Date, on: Date) {
  if (isNaN(dob.getTime()) || isNaN(on.getTime()) || dob > on) return null;
  let y = on.getFullYear() - dob.getFullYear();
  let m = on.getMonth() - dob.getMonth();
  let d = on.getDate() - dob.getDate();
  if (d < 0) {
    m -= 1;
    d += new Date(on.getFullYear(), on.getMonth(), 0).getDate();
  }
  if (m < 0) { y -= 1; m += 12; }
  const utc = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((utc(on) - utc(dob)) / 86400000);
  const bdayIn = (yr: number) => {
    const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    const mm = dob.getMonth(), dd = dob.getDate() === 29 && mm === 1 && !isLeap ? 28 : dob.getDate();
    return new Date(yr, mm, dd);
  };
  let next = bdayIn(on.getFullYear());
  if (utc(next) < utc(on)) next = bdayIn(on.getFullYear() + 1);
  const toNext = Math.round((utc(next) - utc(on)) / 86400000);
  return { y, m, d, days, weeks: Math.floor(days / 7), toNext, nextDay: next.toLocaleDateString("en-IN", { weekday: "long" }) };
}

export function bmi(kg: number, cm: number) {
  if (!(kg > 0) || !(cm > 0)) return null;
  const m = cm / 100;
  const v = kg / (m * m);
  const who = v < 18.5 ? "Underweight" : v < 25 ? "Normal" : v < 30 ? "Overweight" : "Obese";
  const asian = v < 18.5 ? "Underweight" : v < 23 ? "Normal" : v < 25 ? "Overweight" : "Obese";
  return { v, who, asian, min: 18.5 * m * m, max: 24.9 * m * m, minAsian: 18.5 * m * m, maxAsian: 22.9 * m * m };
}

export const UNITS: Record<string, Record<string, number>> = {
  Length: { Millimetre: 0.001, Centimetre: 0.01, Metre: 1, Kilometre: 1000, Inch: 0.0254, Foot: 0.3048, Yard: 0.9144, Mile: 1609.344, "Nautical mile": 1852 },
  Weight: { Milligram: 1e-6, Gram: 0.001, Kilogram: 1, Tonne: 1000, Ounce: 0.028349523125, Pound: 0.45359237, Stone: 6.35029318, Quintal: 100, Tola: 0.0116638038 },
  Area: { "Square metre": 1, "Square km": 1e6, "Square foot": 0.09290304, "Square yard": 0.83612736, "Square inch": 0.00064516, Cent: 40.468564224, Acre: 4046.8564224, Hectare: 10000, Ground: 222.967296, Guntha: 101.17141056 },
  Volume: { Millilitre: 0.001, Litre: 1, "Cubic metre": 1000, "US gallon": 3.785411784, "UK gallon": 4.54609, "US cup": 0.2365882365, Teaspoon: 0.00492892159375, Tablespoon: 0.01478676478125, "Cubic foot": 28.316846592 },
  Speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, Knot: 1852 / 3600, "ft/s": 0.3048 },
  Data: { Bit: 0.125, Byte: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824, TiB: 1099511627776 },
  Time: { Second: 1, Minute: 60, Hour: 3600, Day: 86400, Week: 604800, Month: 2629746, Year: 31556952 },
  Temperature: { Celsius: 1, Fahrenheit: 1, Kelvin: 1 },
};

export function convertUnit(cat: string, v: number, from: string, to: string) {
  if (!Number.isFinite(v)) return NaN;
  if (cat === "Temperature") {
    const c = from === "Celsius" ? v : from === "Fahrenheit" ? ((v - 32) * 5) / 9 : v - 273.15;
    return to === "Celsius" ? c : to === "Fahrenheit" ? (c * 9) / 5 + 32 : c + 273.15;
  }
  const t = UNITS[cat];
  return (v * t[from]) / t[to];
}

/** Parse "1-3,5" into 0-based page indexes (validated against count). */
export function parseRanges(spec: string, count: number): number[] {
  const out: number[] = [];
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d+)\s*(?:-\s*(\d+|end))?$/i.exec(part);
    if (!m) throw new Error(`“${part}” is not a valid page or range`);
    const a = parseInt(m[1], 10);
    const b = m[2] ? (m[2].toLowerCase() === "end" ? count : parseInt(m[2], 10)) : a;
    if (a < 1 || b < 1 || a > count || b > count) throw new Error(`Page ${a > count || a < 1 ? a : b} is outside 1–${count}`);
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    for (let i = lo; i <= hi; i++) out.push(i - 1);
  }
  if (!out.length) throw new Error("Enter at least one page");
  return out;
}

const SMALL = new Set("a an and as at but by for in nor of on or per the to vs via".split(" "));
function words(s: string) {
  return s
    .replace(/([a-z0-9])([A-Z][a-z])/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}
export const CASES: Record<string, (s: string) => string> = {
  "UPPER CASE": (s) => s.toUpperCase(),
  "lower case": (s) => s.toLowerCase(),
  "Title Case": (s) =>
    s.toLowerCase().replace(/[\p{L}\p{N}']+/gu, (w, off: number) => (off > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))),
  "Sentence case": (s) => s.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_m, p: string, c: string) => p + c.toUpperCase()),
  camelCase: (s) => words(s).map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join(""),
  PascalCase: (s) => words(s).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(""),
  snake_case: (s) => words(s).map((w) => w.toLowerCase()).join("_"),
  "kebab-case": (s) => words(s).map((w) => w.toLowerCase()).join("-"),
  CONSTANT_CASE: (s) => words(s).map((w) => w.toUpperCase()).join("_"),
  "aLtErNaTiNg": (s) => { let i = 0; return s.replace(/\p{L}/gu, (c) => (i++ % 2 ? c.toUpperCase() : c.toLowerCase())); },
  "iNVERSE cASE": (s) => s.replace(/\p{L}/gu, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())),
};

export function textStats(t: string) {
  const seg = typeof Intl !== "undefined" && (Intl as any).Segmenter ? new (Intl as any).Segmenter(undefined, { granularity: "grapheme" }) : null;
  const chars = seg ? Array.from(seg.segment(t) as Iterable<unknown>).length : Array.from(t).length;
  const noSpace = seg ? Array.from(seg.segment(t.replace(/\s/g, "")) as Iterable<unknown>).length : Array.from(t.replace(/\s/g, "")).length;
  const w = t.trim() ? t.trim().split(/\s+/u).filter((x) => /[\p{L}\p{N}]/u.test(x)) : [];
  const sentences = t.trim() ? (t.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/gu) || []).filter((s) => /[\p{L}\p{N}]/u.test(s)).length : 0;
  const paragraphs = t.trim() ? t.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const freq: Record<string, number> = {};
  for (const x of w) {
    const k = x.toLowerCase().replace(/[^\p{L}\p{N}\p{M}'-]/gu, "");
    if (k.length > 3) freq[k] = (freq[k] || 0) + 1;
  }
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return { chars, noSpace, words: w.length, sentences, paragraphs, readMin: w.length / 225, speakMin: w.length / 140, top };
}

export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s.startsWith("http") ? s : `https://${s}`);
    const h = u.hostname.replace(/^(www|m|music)\./, "");
    if (h === "youtu.be") return /^[\w-]{11}/.exec(u.pathname.slice(1))?.[0] || null;
    if (h === "youtube.com" || h === "youtube-nocookie.com") {
      const v = u.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const m = /^\/(?:shorts|embed|live|v)\/([\w-]{11})/.exec(u.pathname);
      if (m) return m[1];
    }
  } catch {
    /* fallthrough */
  }
  return null;
}

/* ---------- colour ---------- */
export function hexToRgb(hex: string): [number, number, number] | null {
  let h = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
export function hslToHex(h: number, s: number, l: number) {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    const [r, g, bl] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/* ---------- base64 (UTF-8 safe) ---------- */
export function b64encode(s: string, urlSafe = false) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const out = btoa(bin);
  return urlSafe ? out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : out;
}
export function b64decode(s: string) {
  let t = s.trim().replace(/^data:[^,]*,/, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  const bin = atob(t);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function jsonErrorPosition(src: string, msg: string) {
  const m = /position (\d+)/i.exec(msg);
  const lc = /line (\d+) column (\d+)/i.exec(msg);
  if (lc) return { line: +lc[1], col: +lc[2] };
  if (!m) return null;
  const pos = +m[1];
  const before = src.slice(0, pos).split("\n");
  return { line: before.length, col: before[before.length - 1].length + 1 };
}

export function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]));
  }
  return v;
}

/** Unbiased random int in [0, max) using crypto. */
export function randInt(max: number) {
  const lim = Math.floor(0x100000000 / max) * max;
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % max;
}
