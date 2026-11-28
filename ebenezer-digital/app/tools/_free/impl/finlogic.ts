/** Pure finance / validation logic for the Oct 2026 India tool batch (no DOM). */
import { newRegimeTax, oldRegimeTax } from "./extra";

export type Yearly = { year: number; deposit: number; interest: number; balance: number };

/** PPF: deposit at the start of each financial year, interest compounded yearly. */
export function ppf(yearly: number, ratePct: number, years: number) {
  if (!(yearly > 0) || !(years > 0) || !(ratePct >= 0)) return null;
  const r = ratePct / 100;
  let bal = 0;
  const rows: Yearly[] = [];
  for (let y = 1; y <= years; y++) {
    const open = bal + yearly;
    const int = open * r;
    bal = open + int;
    rows.push({ year: y, deposit: yearly, interest: int, balance: bal });
  }
  return { invested: yearly * years, maturity: bal, interest: bal - yearly * years, rows };
}

/** Sukanya Samriddhi: deposits for 15 years, matures 21 years from opening, compounded yearly. */
export function ssy(yearly: number, ratePct: number) {
  if (!(yearly > 0) || !(ratePct >= 0)) return null;
  const r = ratePct / 100;
  let bal = 0;
  const rows: Yearly[] = [];
  for (let y = 1; y <= 21; y++) {
    const dep = y <= 15 ? yearly : 0;
    const open = bal + dep;
    const int = open * r;
    bal = open + int;
    rows.push({ year: y, deposit: dep, interest: int, balance: bal });
  }
  return { invested: yearly * 15, maturity: bal, interest: bal - yearly * 15, rows };
}

export function emiAmount(p: number, annualPct: number, months: number) {
  const i = annualPct / 1200;
  return i === 0 ? p / months : (p * i * Math.pow(1 + i, months)) / (Math.pow(1 + i, months) - 1);
}

/**
 * Home-loan prepayment. Lump sum paid at the END of month `lumpAt` (after that month's EMI),
 * plus an optional extra amount every month from month 1. mode "tenure" keeps the EMI,
 * mode "emi" keeps the tenure and recalculates the EMI after the lump sum.
 */
export function prepayment(p: number, annualPct: number, months: number, lump: number, lumpAt: number, extra: number, mode: "tenure" | "emi") {
  if (!(p > 0) || !(months > 0) || !(annualPct >= 0)) return null;
  const i = annualPct / 1200;
  const base = emiAmount(p, annualPct, months);
  const baseInterest = base * months - p;
  let bal = p, emi = base, interest = 0, m = 0, paid = 0;
  while (bal > 0.005 && m < months * 2) {
    m++;
    const int = bal * i;
    interest += int;
    let pay = Math.min(emi, bal + int);
    bal = bal + int - pay;
    paid += pay;
    if (extra > 0 && bal > 0) { const x = Math.min(extra, bal); bal -= x; paid += x; }
    if (m === lumpAt && lump > 0 && bal > 0) {
      const x = Math.min(lump, bal); bal -= x; paid += x;
      if (mode === "emi" && bal > 0 && months - m > 0) emi = emiAmount(bal, annualPct, months - m);
    }
  }
  return { baseEmi: base, baseInterest, newEmi: emi, interest, months: m, saved: baseInterest - interest, monthsSaved: months - m };
}

/** Future value of a monthly SIP (instalment at the start of each month, same as the SIP tool). */
export function sipFv(monthly: number, annualPct: number, months: number) {
  const i = annualPct / 1200;
  let fv = 0;
  for (let k = 0; k < months; k++) fv = (fv + monthly) * (1 + i);
  return fv;
}

export function lumpsum(p: number, annualPct: number, years: number) {
  if (!(p > 0) || !(years > 0)) return null;
  const v = p * Math.pow(1 + annualPct / 100, years);
  return { value: v, gain: v - p };
}

export function cagr(start: number, end: number, years: number) {
  if (!(start > 0) || !(end > 0) || !(years > 0)) return NaN;
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

/** SWP: withdrawal at the end of each month after that month's growth. */
export function swp(corpus: number, monthly: number, annualPct: number, years: number) {
  if (!(corpus > 0) || !(monthly >= 0) || !(years > 0)) return null;
  const i = annualPct / 1200, n = Math.round(years * 12);
  let bal = corpus, withdrawn = 0, ranOut = 0;
  for (let m = 1; m <= n; m++) {
    bal *= 1 + i;
    const w = Math.min(monthly, bal);
    bal -= w; withdrawn += w;
    if (bal <= 0.005 && !ranOut) { ranOut = m; bal = 0; break; }
  }
  return { withdrawn, final: bal, ranOut };
}

/** NPS: monthly contribution until 60; ≥40% of corpus must buy an annuity. */
export function nps(monthly: number, age: number, returnPct: number, annuityPct: number, annuityRate: number, retireAge = 60) {
  const months = Math.round((retireAge - age) * 12);
  if (!(monthly > 0) || !(months > 0)) return null;
  const corpus = sipFv(monthly, returnPct, months);
  const annuity = corpus * (annuityPct / 100);
  return { invested: monthly * months, corpus, lump: corpus - annuity, annuity, pension: (annuity * annuityRate) / 100 / 12 };
}

/** EPF projection. Employee 12% of basic+DA; employer 3.67% to EPF (8.33% to EPS, capped at ₹15,000 wage). */
export function epf(basic: number, age: number, retire: number, balance: number, growthPct: number, ratePct: number) {
  const years = Math.round(retire - age);
  if (!(basic > 0) || !(years > 0)) return null;
  let bal = Math.max(0, balance) || 0, b = basic, emp = 0, er = 0, interestTotal = 0;
  const rows: { year: number; employee: number; employer: number; interest: number; balance: number }[] = [];
  for (let y = 1; y <= years; y++) {
    let ye = 0, yr = 0, sumBal = 0;
    for (let m = 0; m < 12; m++) {
      const e = 0.12 * b;
      const eps = Math.min(0.0833 * b, 1250);
      const r = 0.12 * b - eps;
      bal += e + r; ye += e; yr += r;
      sumBal += bal;
    }
    const int = (sumBal * ratePct) / 1200;
    bal += int; interestTotal += int; emp += ye; er += yr;
    rows.push({ year: y, employee: ye, employer: yr, interest: int, balance: bal });
    b *= 1 + growthPct / 100;
  }
  return { balance: bal, employee: emp, employer: er, interest: interestTotal, rows };
}

/** HRA exemption u/s 10(13A), annual figures. */
export function hraExemption(basicDa: number, hra: number, rent: number, metro: boolean) {
  const a = hra, b = Math.max(0, rent - 0.1 * basicDa), c = (metro ? 0.5 : 0.4) * basicDa;
  const exempt = Math.max(0, Math.min(a, b, c));
  return { a, b, c, exempt, taxable: Math.max(0, hra - exempt) };
}

/** Gratuity. Covered: 15/26 × last salary × years (part-year > 6 months rounds up). Not covered: 15/30 × completed years. */
export function gratuity(salary: number, years: number, months: number, covered: boolean) {
  if (!(salary > 0) || !(years >= 0)) return null;
  const y = covered ? years + ((months || 0) > 6 ? 1 : 0) : years;
  const amt = (salary * 15 * y) / (covered ? 26 : 30);
  return { serviceYears: y, amount: amt, exempt: Math.min(amt, 2000000), taxable: Math.max(0, amt - 2000000), eligible: years >= 5 || (years === 4 && (months || 0) >= 8) };
}

/** CTC → in-hand (FY 2025-26). */
export function salaryBreakup(o: { ctc: number; basicPct: number; pfCapped: boolean; gratuityInCtc: boolean; pt: number; regime: "new" | "old"; deductions: number }) {
  const { ctc } = o;
  if (!(ctc > 0)) return null;
  const basic = (ctc * o.basicPct) / 100;
  const pfWage = o.pfCapped ? Math.min(basic, 180000) : basic;
  const employerPf = 0.12 * pfWage;
  const employeePf = 0.12 * pfWage;
  const grat = o.gratuityInCtc ? 0.0481 * basic : 0;
  const gross = ctc - employerPf - grat;
  const taxable = o.regime === "new" ? Math.max(0, gross - 75000) : Math.max(0, gross - 50000 - o.pt - Math.max(0, o.deductions));
  const tax = (o.regime === "new" ? newRegimeTax(taxable) : oldRegimeTax(taxable, 30)) * 1.04;
  const inHand = gross - employeePf - o.pt - tax;
  return { basic, employerPf, employeePf, gratuity: grat, gross, taxable, tax, pt: o.pt, inHand, monthly: inHand / 12 };
}

/** Jewellery price: gold value + making (% or ₹/g) + 3% GST on the total. */
export function goldPrice(ratePerGram: number, grams: number, making: number, makingIsPct: boolean, gstPct = 3) {
  if (!(ratePerGram > 0) || !(grams > 0)) return null;
  const gold = ratePerGram * grams;
  const mk = makingIsPct ? (gold * (making || 0)) / 100 : (making || 0) * grams;
  const gst = ((gold + mk) * gstPct) / 100;
  return { gold, making: mk, gst, total: gold + mk + gst };
}

/* ---------- identifiers ---------- */
export const GST_STATES: Record<string, string> = {
  "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat", "25": "Daman & Diu", "26": "Dadra & Nagar Haveli and Daman & Diu", "27": "Maharashtra", "28": "Andhra Pradesh (old)", "29": "Karnataka", "30": "Goa", "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman & Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh", "97": "Other Territory", "99": "Centre Jurisdiction",
};
const B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function gstinCheckChar(first14: string) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = B36.indexOf(first14[i]);
    if (v < 0) return "";
    const p = v * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return B36[(36 - (sum % 36)) % 36];
}
export const PAN_TYPES: Record<string, string> = { P: "Individual (person)", C: "Company", H: "Hindu Undivided Family (HUF)", F: "Firm / LLP", A: "Association of Persons (AOP)", T: "Trust", B: "Body of Individuals (BOI)", L: "Local authority", J: "Artificial juridical person", G: "Government", E: "Limited Liability Partnership" };
export function checkPan(raw: string) {
  const s = raw.trim().toUpperCase();
  const ok = /^[A-Z]{3}[ABCFGHJLPTE][A-Z][0-9]{4}[A-Z]$/.test(s);
  return { s, ok, format: /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(s), type: PAN_TYPES[s[3]] || "", initial: s[4] || "" };
}
export function checkGstin(raw: string) {
  const s = raw.trim().toUpperCase();
  const format = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][A-Z][0-9A-Z]$/.test(s);
  const state = GST_STATES[s.slice(0, 2)] || "";
  const expected = s.length >= 14 ? gstinCheckChar(s.slice(0, 14)) : "";
  const checksum = format && expected === s[14];
  return { s, format, state, pan: s.slice(2, 12), pan4: PAN_TYPES[s[5]] || "", entity: s[12] || "", expected, checksum, ok: format && !!state && checksum };
}
/** IFSC: 4-letter bank code, a 0, 6-character branch code. */
export function checkIfsc(raw: string) {
  const s = raw.trim().toUpperCase();
  return { s, ok: /^[A-Z]{4}0[A-Z0-9]{6}$/.test(s), bank: s.slice(0, 4), branch: s.slice(5) };
}

/** Financial year label for a date (India: April–March). */
export function fyLabel(d: Date, style: "short" | "long" = "short") {
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return style === "long" ? `${y}-${String(y + 1)}` : `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
}

/* ---------- time zones ---------- */
export function tzOffsetMinutes(utcMs: number, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}
/** Wall-clock "YYYY-MM-DDTHH:mm" in zone `tz` → UTC epoch ms. */
export function zonedToUtc(local: string, tz: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return NaN;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let utc = guess - tzOffsetMinutes(guess, tz) * 60000;
  utc = guess - tzOffsetMinutes(utc, tz) * 60000;
  return utc;
}

/* ---------- XML / text ---------- */
export const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
export function vcard(o: Record<string, string>) {
  const e = (s: string) => (s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const L = ["BEGIN:VCARD", "VERSION:3.0", `N:${e(o.last)};${e(o.first)};;;`, `FN:${e([o.first, o.last].filter(Boolean).join(" "))}`];
  if (o.org) L.push(`ORG:${e(o.org)}`);
  if (o.title) L.push(`TITLE:${e(o.title)}`);
  if (o.mobile) L.push(`TEL;TYPE=CELL:${o.mobile.replace(/[^\d+]/g, "")}`);
  if (o.work) L.push(`TEL;TYPE=WORK:${o.work.replace(/[^\d+]/g, "")}`);
  if (o.email) L.push(`EMAIL:${o.email.trim()}`);
  if (o.url) L.push(`URL:${o.url.trim()}`);
  if (o.street || o.city || o.pin) L.push(`ADR;TYPE=WORK:;;${e(o.street)};${e(o.city)};${e(o.state)};${e(o.pin)};${e(o.country)}`);
  L.push("END:VCARD");
  return L.join("\r\n");
}
