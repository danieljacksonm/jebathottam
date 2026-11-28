"use client";

import { useMemo, useState } from "react";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { tx } from "@/lib/network/i18n";
import {
  Check,
  CopyButton,
  ErrorMsg,
  Field,
  GhostBtn,
  Options,
  Panel,
  PrimaryBtn,
  Result,
  Stats,
  Toolbar,
  downloadText,
  fmtNum,
  parseNum,
  useNxT,
} from "./tool-ui";

const grid2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" } as const;
const gridAuto = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem" } as const;
const money = (n: number) => `₹${fmtNum(n)}`;

/* ─── Percentage ─── */

export function PercentageCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [mode, setMode] = useState<"of" | "what" | "change" | "add">("of");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  const labels: Record<typeof mode, [string, string]> = {
    of: [tx("Percent (X)"), tx("Of value (Y)")],
    what: [tx("Value X"), tx("Total Y")],
    change: [tx("Old value"), tx("New value")],
    add: [tx("Value"), tx("Percent to add or subtract (use − for discount)")],
  };

  const calc = () => {
    const x = parseNum(a);
    const y = parseNum(b);
    if (x == null || y == null) {
      setError("Enter valid numbers in both boxes.");
      setOut("");
      return;
    }
    let sentence = "";
    if (mode === "of") {
      sentence = t("{x}% of {y} = {r}", { x: fmtNum(x, 4), y: fmtNum(y, 4), r: fmtNum((x / 100) * y, 4) });
    } else if (mode === "what") {
      if (y === 0) {
        setError("The total cannot be zero.");
        setOut("");
        return;
      }
      sentence = t("{x} is {r}% of {y}", { x: fmtNum(x, 4), y: fmtNum(y, 4), r: fmtNum((x / y) * 100, 4) });
    } else if (mode === "change") {
      if (x === 0) {
        setError("The old value cannot be zero.");
        setOut("");
        return;
      }
      const r = ((y - x) / Math.abs(x)) * 100;
      sentence =
        r >= 0
          ? t("Increase of {r}% (from {x} to {y})", { r: fmtNum(r, 4), x: fmtNum(x, 4), y: fmtNum(y, 4) })
          : t("Decrease of {r}% (from {x} to {y})", { r: fmtNum(-r, 4), x: fmtNum(x, 4), y: fmtNum(y, 4) });
    } else {
      sentence = t("{x} {sign} {p}% = {r}", {
        x: fmtNum(x, 4),
        sign: y >= 0 ? "+" : "−",
        p: fmtNum(Math.abs(y), 4),
        r: fmtNum(x * (1 + y / 100), 4),
      });
    }
    setError("");
    setOut(sentence);
    trackNetworkEvent("tool_complete", { tool: slug, action: mode });
  };

  return (
    <Panel>
      <Field label="What do you want to find?">
        <select
          className="nx-select"
          value={mode}
          onChange={(e) => {
            setMode(e.target.value as typeof mode);
            setOut("");
          }}
        >
          <Options
            items={[
              { value: "of", label: tx("What is X% of Y?") },
              { value: "what", label: tx("X is what % of Y?") },
              { value: "change", label: tx("% increase or decrease") },
              { value: "add", label: tx("Add or subtract a %") },
            ]}
          />
        </select>
      </Field>
      <div style={grid2}>
        <Field label={labels[mode][0]}>
          <input className="nx-input" inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} />
        </Field>
        <Field label={labels[mode][1]}>
          <input className="nx-input" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={calc}>Calculate</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {out ? <Result>{out}</Result> : null}
    </Panel>
  );
}

/* ─── GST ─── */

const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40] as const;

export function GstCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState<number>(18);
  const [inclusive, setInclusive] = useState(false);
  const [interState, setInterState] = useState(false);
  const [touched, setTouched] = useState(false);

  const amt = parseNum(amount);
  const invalid = amount.trim() !== "" && (amt == null || amt < 0);
  const result = useMemo(() => {
    if (amt == null || amt < 0) return null;
    const r = rate / 100;
    const base = inclusive ? amt / (1 + r) : amt;
    const gst = inclusive ? amt - base : amt * r;
    return { base, gst, half: gst / 2, total: base + gst };
  }, [amt, rate, inclusive]);

  const summary = result
    ? interState
      ? `${t("Taxable value")}: ${money(result.base)} | IGST ${rate}%: ${money(result.gst)} | ${t("Total")}: ${money(result.total)}`
      : `${t("Taxable value")}: ${money(result.base)} | CGST ${rate / 2}%: ${money(result.half)} | SGST ${rate / 2}%: ${money(result.half)} | ${t("Total")}: ${money(result.total)}`
    : "";

  return (
    <Panel>
      <div style={grid2}>
        <Field label="Amount (₹)">
          <input
            className="nx-input"
            inputMode="decimal"
            placeholder="10000"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setTouched(true);
            }}
          />
        </Field>
        <Field label="GST rate">
          <select className="nx-select" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            {GST_RATES.map((r) => (
              <option key={r} value={r}>
                {r}%
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Check checked={inclusive} onChange={setInclusive} label="Amount already includes GST (remove GST)" />
      <Check checked={interState} onChange={setInterState} label="Inter-state supply (IGST instead of CGST + SGST)" />
      <p className="nx-hint">
        {t("Since 22 September 2025 most goods and services use 5% or 18%; 40% applies to selected luxury and sin goods. Older invoices may still show 12% or 28%.")}
      </p>
      <Toolbar>
        <PrimaryBtn
          onClick={() => {
            setTouched(true);
            if (result) trackNetworkEvent("tool_complete", { tool: slug, action: "calculate" });
          }}
        >
          Calculate
        </PrimaryBtn>
        <CopyButton text={summary} slug={slug} />
      </Toolbar>
      <ErrorMsg>{invalid || (touched && amount.trim() === "") ? "Enter a valid amount (numbers only)." : ""}</ErrorMsg>
      {result ? (
        <Stats
          items={[
            { label: "Taxable value", value: money(result.base) },
            ...(interState
              ? [{ label: `IGST (${rate}%)`, value: money(result.gst) }]
              : [
                  { label: `CGST (${rate / 2}%)`, value: money(result.half) },
                  { label: `SGST (${rate / 2}%)`, value: money(result.half) },
                ]),
            { label: "Total GST", value: money(result.gst) },
            { label: "Total amount", value: money(result.total) },
          ]}
        />
      ) : null}
    </Panel>
  );
}

/* ─── EMI / Loan ─── */

function emiFormula(P: number, annualRate: number, months: number): number {
  if (months <= 0) return NaN;
  if (annualRate === 0) return P / months;
  const r = annualRate / 12 / 100;
  const pow = Math.pow(1 + r, months);
  return (P * r * pow) / (pow - 1);
}

type YearRow = { year: number; principal: number; interest: number; balance: number };

function yearlySchedule(P: number, annualRate: number, months: number, emi: number): YearRow[] {
  const r = annualRate / 12 / 100;
  let bal = P;
  const rows: YearRow[] = [];
  let cur: YearRow = { year: 1, principal: 0, interest: 0, balance: P };
  for (let m = 1; m <= months; m++) {
    const interest = bal * r;
    const principal = Math.min(bal, emi - interest);
    bal = Math.max(0, bal - principal);
    cur.principal += principal;
    cur.interest += interest;
    cur.balance = bal;
    if (m % 12 === 0 || m === months) {
      rows.push(cur);
      cur = { year: cur.year + 1, principal: 0, interest: 0, balance: bal };
    }
  }
  return rows;
}

function LoanEmi({ slug, defaultUnit }: { slug: string; defaultUnit: "months" | "years" }) {
  const t = useNxT();
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("9.5");
  const [tenure, setTenure] = useState(defaultUnit === "years" ? "5" : "12");
  const [unit, setUnit] = useState<"months" | "years">(defaultUnit);
  const [error, setError] = useState("");
  const [res, setRes] = useState<{ emi: number; total: number; interest: number; P: number; rows: YearRow[] } | null>(null);

  const calc = () => {
    const P = parseNum(principal);
    const R = parseNum(rate);
    const N0 = parseNum(tenure);
    if (P == null || P <= 0) return fail("Enter the loan amount.");
    if (R == null || R < 0 || R > 60) return fail("Enter an annual interest rate between 0 and 60%.");
    if (N0 == null || N0 <= 0) return fail("Enter the loan tenure.");
    const N = Math.round(unit === "years" ? N0 * 12 : N0);
    if (N < 1 || N > 600) return fail("Tenure must be between 1 month and 50 years.");
    const emi = emiFormula(P, R, N);
    if (!Number.isFinite(emi)) return fail("Could not calculate EMI.");
    setRes({ emi, total: emi * N, interest: emi * N - P, P, rows: yearlySchedule(P, R, N, emi) });
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "calculate" });
  };
  function fail(msg: string) {
    setError(msg);
    setRes(null);
  }

  const interestShare = res ? Math.round((res.interest / res.total) * 100) : 0;

  return (
    <Panel>
      <div style={gridAuto}>
        <Field label="Loan amount (₹)">
          <input className="nx-input" inputMode="decimal" placeholder="500000" value={principal} onChange={(e) => setPrincipal(e.target.value)} />
        </Field>
        <Field label="Annual interest rate (%)">
          <input className="nx-input" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        </Field>
        <Field label="Tenure">
          <div style={{ display: "flex", gap: 6 }}>
            <input className="nx-input" inputMode="decimal" value={tenure} onChange={(e) => setTenure(e.target.value)} />
            <select className="nx-select" style={{ maxWidth: 120 }} value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
              <Options items={[{ value: "months", label: tx("months") }, { value: "years", label: tx("years") }]} />
            </select>
          </div>
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={calc}>Calculate</PrimaryBtn>
        <CopyButton
          text={
            res
              ? `${t("Monthly EMI")}: ${money(res.emi)} | ${t("Total interest")}: ${money(res.interest)} | ${t("Total payable")}: ${money(res.total)}`
              : ""
          }
          slug={slug}
        />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {res ? (
        <>
          <Stats
            items={[
              { label: "Monthly EMI", value: money(res.emi) },
              { label: "Total interest", value: money(res.interest) },
              { label: "Total payable", value: money(res.total) },
              { label: "Interest share", value: `${interestShare}%` },
            ]}
          />
          <div className="nx-table-wrap">
            <table className="nx-table">
              <caption className="nx-hint" style={{ captionSide: "top", textAlign: "left" }}>
                {t("Year-by-year repayment")}
              </caption>
              <thead>
                <tr>
                  <th>{t("Year")}</th>
                  <th>{t("Principal paid")}</th>
                  <th>{t("Interest paid")}</th>
                  <th>{t("Balance")}</th>
                </tr>
              </thead>
              <tbody>
                {res.rows.map((r) => (
                  <tr key={r.year}>
                    <td>{r.year}</td>
                    <td>{money(r.principal)}</td>
                    <td>{money(r.interest)}</td>
                    <td>{money(r.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Panel>
  );
}

export function EmiCalculator({ slug }: { slug: string }) {
  return <LoanEmi slug={slug} defaultUnit="months" />;
}

export function LoanCalculator({ slug }: { slug: string }) {
  return <LoanEmi slug={slug} defaultUnit="years" />;
}

/* ─── Discount ─── */

export function DiscountCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [extra, setExtra] = useState("");
  const [error, setError] = useState("");
  const [res, setRes] = useState<{ saved: number; final: number; effective: number } | null>(null);

  const calc = () => {
    const P = parseNum(price);
    const D = parseNum(discount);
    const E = extra.trim() ? parseNum(extra) : 0;
    if (P == null || P < 0) return fail("Enter a valid original price.");
    if (D == null || D < 0 || D > 100) return fail("Discount must be between 0 and 100%.");
    if (E == null || E < 0 || E > 100) return fail("Extra discount must be between 0 and 100%.");
    const final = P * (1 - D / 100) * (1 - E / 100);
    setRes({ saved: P - final, final, effective: P > 0 ? ((P - final) / P) * 100 : 0 });
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "calculate" });
  };
  function fail(msg: string) {
    setError(msg);
    setRes(null);
  }

  return (
    <Panel>
      <div style={gridAuto}>
        <Field label="Original price">
          <input className="nx-input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Discount %">
          <input className="nx-input" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </Field>
        <Field label="Extra discount % (optional)">
          <input className="nx-input" inputMode="decimal" value={extra} onChange={(e) => setExtra(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={calc}>Calculate</PrimaryBtn>
        <CopyButton text={res ? `${t("Final price")}: ${fmtNum(res.final)} | ${t("You save")}: ${fmtNum(res.saved)}` : ""} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {res ? (
        <Stats
          items={[
            { label: "Final price", value: fmtNum(res.final) },
            { label: "You save", value: fmtNum(res.saved) },
            { label: "Effective discount", value: `${fmtNum(res.effective)}%` },
          ]}
        />
      ) : null}
    </Panel>
  );
}

/* ─── Age ─── */

function parseLocalDate(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function AgeCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [dob, setDob] = useState("");
  const [asOf, setAsOf] = useState("");
  const [error, setError] = useState("");
  const [res, setRes] = useState<{ y: number; m: number; d: number; days: number; weeks: number; next: number } | null>(null);

  const calc = () => {
    const birth = parseLocalDate(dob);
    const now = asOf ? parseLocalDate(asOf) : parseLocalDate(todayIso());
    if (!birth || !now) {
      setError("Pick a date of birth.");
      setRes(null);
      return;
    }
    if (birth > now) {
      setError("Date of birth must be on or before the “as of” date.");
      setRes(null);
      return;
    }
    let y = now.getFullYear() - birth.getFullYear();
    let m = now.getMonth() - birth.getMonth();
    let d = now.getDate() - birth.getDate();
    if (d < 0) {
      m -= 1;
      d += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    }
    if (m < 0) {
      y -= 1;
      m += 12;
    }
    const days = Math.round((now.getTime() - birth.getTime()) / 86400000);
    let nextBday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBday < now) nextBday = new Date(now.getFullYear() + 1, birth.getMonth(), birth.getDate());
    const next = Math.round((nextBday.getTime() - now.getTime()) / 86400000);
    setRes({ y, m, d, days, weeks: Math.floor(days / 7), next });
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "calculate" });
  };

  const sentence = res ? t("{y} years, {m} months, {d} days", { y: res.y, m: res.m, d: res.d }) : "";

  return (
    <Panel>
      <div style={grid2}>
        <Field label="Date of birth">
          <input className="nx-input" type="date" max={todayIso()} value={dob} onChange={(e) => setDob(e.target.value)} />
        </Field>
        <Field label="Age on (optional)" hint="Leave empty to use today.">
          <input className="nx-input" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={calc}>Calculate</PrimaryBtn>
        <CopyButton text={sentence} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {res ? (
        <>
          <Result>{sentence}</Result>
          <Stats
            items={[
              { label: "Total days", value: fmtNum(res.days, 0) },
              { label: "Total weeks", value: fmtNum(res.weeks, 0) },
              { label: "Next birthday", value: res.next === 0 ? t("Today! 🎉") : t("in {n} days", { n: res.next }) },
            ]}
          />
        </>
      ) : null}
    </Panel>
  );
}

/* ─── Time ─── */

export function TimeCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [h1, setH1] = useState("0");
  const [m1, setM1] = useState("0");
  const [s1, setS1] = useState("0");
  const [h2, setH2] = useState("0");
  const [m2, setM2] = useState("0");
  const [s2, setS2] = useState("0");
  const [op, setOp] = useState<"add" | "sub">("add");
  const [out, setOut] = useState("");
  const [extra, setExtra] = useState("");
  const [error, setError] = useState("");

  const toSec = (h: string, m: string, s: string) => {
    const hh = parseNum(h || "0");
    const mm = parseNum(m || "0");
    const ss = parseNum(s || "0");
    if (hh == null || mm == null || ss == null || hh < 0 || mm < 0 || ss < 0) return null;
    return hh * 3600 + mm * 60 + ss;
  };

  const calc = () => {
    const a = toSec(h1, m1, s1);
    const b = toSec(h2, m2, s2);
    if (a == null || b == null) {
      setError("Enter hours, minutes and seconds as positive numbers.");
      setOut("");
      return;
    }
    const raw = op === "add" ? a + b : a - b;
    const neg = raw < 0;
    let x = Math.round(Math.abs(raw));
    const hh = Math.floor(x / 3600);
    x %= 3600;
    const mm = Math.floor(x / 60);
    const ss = x % 60;
    setOut(`${neg ? "−" : ""}${hh}h ${mm}m ${ss}s`);
    setExtra(t("= {h} hours = {m} minutes", { h: fmtNum(raw / 3600, 4), m: fmtNum(raw / 60, 2) }));
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: op });
  };

  const row = (vals: string[], sets: ((v: string) => void)[], label: string) => (
    <Field label={label}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {["h", "m", "s"].map((u, i) => (
          <input
            key={u}
            className="nx-input"
            inputMode="decimal"
            aria-label={`${t(label)} — ${u}`}
            placeholder={u}
            value={vals[i]}
            onChange={(e) => sets[i](e.target.value)}
          />
        ))}
      </div>
    </Field>
  );

  return (
    <Panel>
      {row([h1, m1, s1], [setH1, setM1, setS1], tx("Time A (h / m / s)"))}
      <Field label="Operation">
        <select className="nx-select" value={op} onChange={(e) => setOp(e.target.value as typeof op)}>
          <Options items={[{ value: "add", label: tx("Add") }, { value: "sub", label: tx("Subtract") }]} />
        </select>
      </Field>
      {row([h2, m2, s2], [setH2, setM2, setS2], tx("Time B (h / m / s)"))}
      <Toolbar>
        <PrimaryBtn onClick={calc}>Calculate</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {out ? (
        <Result>
          <strong>{out}</strong> <span className="nx-hint">{extra}</span>
        </Result>
      ) : null}
    </Panel>
  );
}

/* ─── Units ─── */

type UnitDef = { label: string; f: number };
const UNIT_KINDS: Record<string, { label: string; units: Record<string, UnitDef>; from: string; to: string }> = {
  length: {
    label: tx("Length"),
    from: "m",
    to: "ft",
    units: {
      mm: { label: tx("Millimetre (mm)"), f: 0.001 },
      cm: { label: tx("Centimetre (cm)"), f: 0.01 },
      m: { label: tx("Metre (m)"), f: 1 },
      km: { label: tx("Kilometre (km)"), f: 1000 },
      in: { label: tx("Inch (in)"), f: 0.0254 },
      ft: { label: tx("Foot (ft)"), f: 0.3048 },
      yd: { label: tx("Yard (yd)"), f: 0.9144 },
      mi: { label: tx("Mile (mi)"), f: 1609.344 },
    },
  },
  weight: {
    label: tx("Weight"),
    from: "kg",
    to: "lb",
    units: {
      mg: { label: tx("Milligram (mg)"), f: 0.000001 },
      g: { label: tx("Gram (g)"), f: 0.001 },
      kg: { label: tx("Kilogram (kg)"), f: 1 },
      t: { label: tx("Tonne (t)"), f: 1000 },
      oz: { label: tx("Ounce (oz)"), f: 0.028349523125 },
      lb: { label: tx("Pound (lb)"), f: 0.45359237 },
    },
  },
  area: {
    label: tx("Area"),
    from: "sqft",
    to: "sqm",
    units: {
      sqm: { label: tx("Square metre (m²)"), f: 1 },
      sqft: { label: tx("Square foot (ft²)"), f: 0.09290304 },
      sqyd: { label: tx("Square yard (yd²)"), f: 0.83612736 },
      cent: { label: tx("Cent"), f: 40.468564224 },
      acre: { label: tx("Acre"), f: 4046.8564224 },
      ha: { label: tx("Hectare (ha)"), f: 10000 },
      sqkm: { label: tx("Square kilometre (km²)"), f: 1e6 },
    },
  },
  volume: {
    label: tx("Volume"),
    from: "l",
    to: "gal",
    units: {
      ml: { label: tx("Millilitre (ml)"), f: 0.001 },
      l: { label: tx("Litre (l)"), f: 1 },
      m3: { label: tx("Cubic metre (m³)"), f: 1000 },
      cup: { label: tx("Cup (US)"), f: 0.2365882365 },
      gal: { label: tx("Gallon (US)"), f: 3.785411784 },
      floz: { label: tx("Fluid ounce (US)"), f: 0.0295735295625 },
    },
  },
  speed: {
    label: tx("Speed"),
    from: "kmh",
    to: "mph",
    units: {
      ms: { label: tx("Metres per second (m/s)"), f: 1 },
      kmh: { label: tx("Kilometres per hour (km/h)"), f: 1 / 3.6 },
      mph: { label: tx("Miles per hour (mph)"), f: 0.44704 },
      kn: { label: tx("Knot (kn)"), f: 0.514444 },
    },
  },
  data: {
    label: tx("Digital storage"),
    from: "MB",
    to: "GB",
    units: {
      B: { label: tx("Byte (B)"), f: 1 },
      KB: { label: "Kilobyte (KB, 1000 B)", f: 1e3 },
      MB: { label: "Megabyte (MB)", f: 1e6 },
      GB: { label: "Gigabyte (GB)", f: 1e9 },
      TB: { label: "Terabyte (TB)", f: 1e12 },
      KiB: { label: "Kibibyte (KiB, 1024 B)", f: 1024 },
      MiB: { label: "Mebibyte (MiB)", f: 1024 ** 2 },
      GiB: { label: "Gibibyte (GiB)", f: 1024 ** 3 },
    },
  },
  temp: {
    label: tx("Temperature"),
    from: "C",
    to: "F",
    units: {
      C: { label: tx("Celsius (°C)"), f: 1 },
      F: { label: tx("Fahrenheit (°F)"), f: 1 },
      K: { label: tx("Kelvin (K)"), f: 1 },
    },
  },
};

function convertTemp(n: number, from: string, to: string): number {
  let c = n;
  if (from === "F") c = ((n - 32) * 5) / 9;
  if (from === "K") c = n - 273.15;
  if (to === "F") return (c * 9) / 5 + 32;
  if (to === "K") return c + 273.15;
  return c;
}

function sig(n: number): string {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) return n.toExponential(6);
  return fmtNum(Number(n.toPrecision(10)), 8);
}

export function UnitConverter({ slug }: { slug: string }) {
  const t = useNxT();
  const [kind, setKind] = useState("length");
  const [from, setFrom] = useState("m");
  const [to, setTo] = useState("ft");
  const [val, setVal] = useState("1");
  const def = UNIT_KINDS[kind];

  const n = parseNum(val);
  let out: number | null = null;
  let error = "";
  if (val.trim() && n == null) error = "Enter a number.";
  else if (n != null) {
    if (kind === "temp") {
      out = convertTemp(n, from, to);
      if (convertTemp(n, from, "K") < -1e-9) error = "That is below absolute zero.";
    } else out = (n * def.units[from].f) / def.units[to].f;
  }

  const line = out != null && !error ? `${sig(n as number)} ${from} = ${sig(out)} ${to}` : "";

  return (
    <Panel>
      <div style={grid2}>
        <Field label="Type">
          <select
            className="nx-select"
            value={kind}
            onChange={(e) => {
              const k = e.target.value;
              setKind(k);
              setFrom(UNIT_KINDS[k].from);
              setTo(UNIT_KINDS[k].to);
            }}
          >
            <Options items={Object.entries(UNIT_KINDS).map(([value, v]) => ({ value, label: v.label }))} />
          </select>
        </Field>
        <Field label="Value">
          <input className="nx-input" inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} />
        </Field>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: "0.5rem", alignItems: "end" }}>
        <Field label="From">
          <select className="nx-select" value={from} onChange={(e) => setFrom(e.target.value)}>
            <Options items={Object.entries(def.units).map(([value, u]) => ({ value, label: u.label }))} />
          </select>
        </Field>
        <button
          type="button"
          className="nx-btn nx-btn-ghost"
          style={{ marginBottom: "0.75rem" }}
          aria-label={t("Swap units")}
          title={t("Swap units")}
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
        >
          ⇄
        </button>
        <Field label="To">
          <select className="nx-select" value={to} onChange={(e) => setTo(e.target.value)}>
            <Options items={Object.entries(def.units).map(([value, u]) => ({ value, label: u.label }))} />
          </select>
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={() => trackNetworkEvent("tool_complete", { tool: slug, action: kind })}>Convert</PrimaryBtn>
        <CopyButton text={out != null && !error ? sig(out) : ""} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {line ? <Result>{line}</Result> : null}
    </Panel>
  );
}

/* ─── Invoice ─── */

type Row = { desc: string; qty: string; price: string };
const CURRENCIES = ["₹", "$", "€", "£", "AED "] as const;

export function InvoiceCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [rows, setRows] = useState<Row[]>([{ desc: t("Website design"), qty: "1", price: "15000" }]);
  const [discount, setDiscount] = useState("");
  const [tax, setTax] = useState("18");
  const [cur, setCur] = useState<string>("₹");

  const lines = rows.map((r) => {
    const q = parseNum(r.qty);
    const p = parseNum(r.price);
    const bad = (r.qty.trim() !== "" && (q == null || q < 0)) || (r.price.trim() !== "" && (p == null || p < 0));
    return { ...r, line: (q ?? 0) * (p ?? 0), bad };
  });
  const anyBad = lines.some((l) => l.bad);
  const sub = lines.reduce((s, l) => s + l.line, 0);
  const discRate = Math.min(100, Math.max(0, parseNum(discount) ?? 0));
  const discAmt = (sub * discRate) / 100;
  const taxable = sub - discAmt;
  const taxRate = Math.max(0, parseNum(tax) ?? 0);
  const taxAmt = (taxable * taxRate) / 100;
  const total = taxable + taxAmt;
  const m = (n: number) => `${cur}${fmtNum(n)}`;

  const update = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const csv = [
    [t("Description"), t("Qty"), t("Unit price"), t("Amount")].join(","),
    ...lines.map((l) => [`"${l.desc.replace(/"/g, '""')}"`, l.qty, l.price, l.line.toFixed(2)].join(",")),
    ["", "", t("Subtotal"), sub.toFixed(2)].join(","),
    ["", "", `${t("Discount")} ${discRate}%`, (-discAmt).toFixed(2)].join(","),
    ["", "", `${t("Tax")} ${taxRate}%`, taxAmt.toFixed(2)].join(","),
    ["", "", t("Total"), total.toFixed(2)].join(","),
  ].join("\n");

  return (
    <Panel>
      <div className="nx-table-wrap" style={{ marginTop: 0 }}>
        <table className="nx-table" style={{ minWidth: 520 }}>
          <thead>
            <tr>
              <th>{t("Description")}</th>
              <th>{t("Qty")}</th>
              <th>{t("Unit price")}</th>
              <th>{t("Amount")}</th>
              <th aria-label={t("Remove")} />
            </tr>
          </thead>
          <tbody>
            {lines.map((r, i) => (
              <tr key={i}>
                <td>
                  <input className="nx-input" aria-label={t("Description")} value={r.desc} onChange={(e) => update(i, { desc: e.target.value })} />
                </td>
                <td style={{ width: 80 }}>
                  <input className="nx-input" aria-label={t("Qty")} inputMode="decimal" value={r.qty} onChange={(e) => update(i, { qty: e.target.value })} />
                </td>
                <td style={{ width: 130 }}>
                  <input className="nx-input" aria-label={t("Unit price")} inputMode="decimal" value={r.price} onChange={(e) => update(i, { price: e.target.value })} />
                </td>
                <td>{m(r.line)}</td>
                <td style={{ width: 44 }}>
                  <button
                    type="button"
                    className="nx-btn nx-btn-ghost !p-2"
                    aria-label={t("Remove line")}
                    disabled={rows.length === 1}
                    onClick={() => setRows(rows.filter((_, j) => j !== i))}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Toolbar>
        <GhostBtn onClick={() => setRows([...rows, { desc: "", qty: "1", price: "" }])}>+ Add line</GhostBtn>
      </Toolbar>
      <div style={gridAuto}>
        <Field label="Currency">
          <select className="nx-select" value={cur} onChange={(e) => setCur(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c.trim()}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Discount %">
          <input className="nx-input" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </Field>
        <Field label="Tax %">
          <input className="nx-input" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} />
        </Field>
      </div>
      <ErrorMsg>{anyBad ? "Quantities and prices must be positive numbers." : ""}</ErrorMsg>
      <Stats
        items={[
          { label: "Subtotal", value: m(sub) },
          ...(discAmt > 0 ? [{ label: "Discount", value: `−${m(discAmt)}` }] : []),
          { label: `${t("Tax")} (${taxRate}%)`, value: m(taxAmt) },
          { label: "Total", value: m(total) },
        ]}
      />
      <Toolbar>
        <CopyButton
          text={`${t("Subtotal")}: ${m(sub)} | ${t("Discount")}: ${m(discAmt)} | ${t("Tax")}: ${m(taxAmt)} | ${t("Total")}: ${m(total)}`}
          slug={slug}
          label="Copy totals"
        />
        <GhostBtn
          onClick={() => {
            downloadText("invoice.csv", "\ufeff" + csv, "text/csv");
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download CSV
        </GhostBtn>
        <PrimaryBtn onClick={() => trackNetworkEvent("tool_complete", { tool: slug, action: "calculate" })}>
          Calculate
        </PrimaryBtn>
      </Toolbar>
    </Panel>
  );
}

/* ─── Profit margin ─── */

export function ProfitMarginCalculator({ slug }: { slug: string }) {
  const t = useNxT();
  const [cost, setCost] = useState("");
  const [sell, setSell] = useState("");
  const [error, setError] = useState("");
  const [res, setRes] = useState<{ profit: number; margin: number | null; markup: number | null } | null>(null);

  const calc = () => {
    const c = parseNum(cost);
    const s = parseNum(sell);
    if (c == null || c < 0 || s == null || s < 0) {
      setError("Enter valid cost and selling price.");
      setRes(null);
      return;
    }
    const profit = s - c;
    setRes({ profit, margin: s !== 0 ? (profit / s) * 100 : null, markup: c !== 0 ? (profit / c) * 100 : null });
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "calculate" });
  };

  return (
    <Panel>
      <div style={grid2}>
        <Field label="Cost price">
          <input className="nx-input" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <Field label="Selling price">
          <input className="nx-input" inputMode="decimal" value={sell} onChange={(e) => setSell(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={calc}>Calculate</PrimaryBtn>
        <CopyButton
          text={
            res
              ? `${t(res.profit >= 0 ? "Profit" : "Loss")}: ${fmtNum(Math.abs(res.profit))} | ${t("Margin")}: ${res.margin != null ? fmtNum(res.margin) + "%" : "—"} | ${t("Markup")}: ${res.markup != null ? fmtNum(res.markup) + "%" : "—"}`
              : ""
          }
          slug={slug}
        />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {res ? (
        <>
          <Stats
            items={[
              { label: res.profit >= 0 ? "Profit" : "Loss", value: fmtNum(Math.abs(res.profit)) },
              { label: "Margin", value: res.margin != null ? `${fmtNum(res.margin)}%` : "—" },
              { label: "Markup", value: res.markup != null ? `${fmtNum(res.markup)}%` : "—" },
            ]}
          />
          <p className="nx-hint">{t("Margin = profit ÷ selling price. Markup = profit ÷ cost.")}</p>
        </>
      ) : null}
    </Panel>
  );
}
