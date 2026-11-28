"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CopyBtn, DownloadBtn, inr, localISODate, num } from "../ui";
import { UNITS, convertUnit, emi, gst, sip, ageBetween, bmi } from "./logic";

const pretty = (n: number, d = 6) =>
  Number.isFinite(n) ? (Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-6 && n !== 0) ? n.toExponential(6) : parseFloat(n.toPrecision(12)).toLocaleString("en-IN", { maximumFractionDigits: d })) : "—";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="ft-stat">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

export function UnitConverter() {
  const cats = Object.keys(UNITS);
  const [cat, setCat] = useState("Length");
  const units = Object.keys(UNITS[cat]);
  const [from, setFrom] = useState("Centimetre");
  const [to, setTo] = useState("Inch");
  const [v, setV] = useState("100");
  const pick = (c: string) => {
    setCat(c);
    const u = Object.keys(UNITS[c]);
    setFrom(u[0]);
    setTo(u[1]);
  };
  const value = num(v);
  const res = convertUnit(cat, value, from, to);
  return (
    <div>
      <div className="ft-chips" role="group" aria-label="Category">
        {cats.map((c) => (
          <button key={c} type="button" className="ft-chip" aria-pressed={c === cat} onClick={() => pick(c)}>{c}</button>
        ))}
      </div>
      <div className="ft-row">
        <label className="ft-field">Value<input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></label>
        <label className="ft-field">From<select value={from} onChange={(e) => setFrom(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select></label>
        <button type="button" className="ft-btn" aria-label="Swap units" onClick={() => (setFrom(to), setTo(from))}>⇄</button>
        <label className="ft-field">To<select value={to} onChange={(e) => setTo(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select></label>
      </div>
      <div className="ft-out" style={{ marginTop: "1rem" }} aria-live="polite">
        <b style={{ fontSize: "1.5rem" }}>{Number.isFinite(value) ? `${pretty(value)} ${from} = ${pretty(res)} ${to}` : "Enter a number"}</b>
        <div style={{ marginTop: ".5rem" }}><CopyBtn text={Number.isFinite(res) ? String(parseFloat(res.toPrecision(12))) : ""} label="Copy result" /></div>
      </div>
      {Number.isFinite(value) && (
        <table className="ft-table" style={{ marginTop: "1rem" }}>
          <thead><tr><th>Unit</th><th>{pretty(value)} {from} =</th></tr></thead>
          <tbody>{units.map((u) => <tr key={u}><td>{u}</td><td>{pretty(convertUnit(cat, value, from, u))}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

export function EmiCalculator() {
  const [p, setP] = useState("1000000");
  const [r, setR] = useState("8.5");
  const [n, setN] = useState("20");
  const [unit, setUnit] = useState<"years" | "months">("years");
  const months = Math.round(num(n) * (unit === "years" ? 12 : 1));
  const res = useMemo(() => emi(num(p), num(r), months), [p, r, months]);
  const csv = res ? "Year,Principal,Interest,Balance\n" + res.schedule.map((s) => [s.year, s.principal.toFixed(2), s.interest.toFixed(2), s.balance.toFixed(2)].join(",")).join("\n") : "";
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field">Loan amount (₹)<input inputMode="decimal" value={p} onChange={(e) => setP(e.target.value)} /></label>
        <label className="ft-field">Interest rate (% per year)<input inputMode="decimal" value={r} onChange={(e) => setR(e.target.value)} /></label>
        <label className="ft-field">Tenure<input inputMode="decimal" value={n} onChange={(e) => setN(e.target.value)} /></label>
        <label className="ft-field" style={{ flex: "0 1 120px" }}>Unit<select value={unit} onChange={(e) => setUnit(e.target.value as "years")}><option value="years">Years</option><option value="months">Months</option></select></label>
      </div>
      {!res ? <p className="ft-err">Enter a positive amount, a rate ≥ 0 and a tenure.</p> : (
        <>
          <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite">
            <Stat label="Monthly EMI" value={inr(res.emi)} />
            <Stat label="Total interest" value={inr(res.interest)} />
            <Stat label="Total payment" value={inr(res.total)} />
            <Stat label="Interest share" value={`${((res.interest / res.total) * 100).toFixed(1)}%`} />
          </div>
          <div className="ft-row" style={{ margin: "1rem 0 .5rem" }}>
            <CopyBtn text={`EMI ${inr(res.emi)} for ${inr(num(p))} at ${r}% over ${months} months. Total interest ${inr(res.interest)}.`} label="Copy summary" />
            <DownloadBtn text={csv} name="emi-schedule.csv" mime="text/csv" label="Schedule CSV" />
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="ft-table">
              <thead><tr><th>Year</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead>
              <tbody>{res.schedule.map((s) => <tr key={s.year}><td>{s.year}</td><td>{inr(s.principal)}</td><td>{inr(s.interest)}</td><td>{inr(s.balance)}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export function GstCalculator() {
  const [a, setA] = useState("1000");
  const [rate, setRate] = useState("18");
  const [inc, setInc] = useState(false);
  const [inter, setInter] = useState(false);
  const res = gst(num(a), num(rate), inc);
  const f = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field">Amount (₹)<input inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} /></label>
        <label className="ft-field">GST rate (%)<input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></label>
      </div>
      <div className="ft-chips">
        {["0.25", "3", "5", "12", "18", "28"].map((x) => <button key={x} type="button" className="ft-chip" aria-pressed={rate === x} onClick={() => setRate(x)}>{x}%</button>)}
      </div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={!inc} onClick={() => setInc(false)}>Add GST (exclusive)</button>
        <button type="button" className="ft-chip" aria-pressed={inc} onClick={() => setInc(true)}>Remove GST (inclusive)</button>
        <button type="button" className="ft-chip" aria-pressed={!inter} onClick={() => setInter(false)}>Intra-state (CGST+SGST)</button>
        <button type="button" className="ft-chip" aria-pressed={inter} onClick={() => setInter(true)}>Inter-state (IGST)</button>
      </div>
      {!res ? <p className="ft-err">Enter a valid amount and rate.</p> : (
        <>
          <div className="ft-stats" aria-live="polite">
            <Stat label="Net (taxable) amount" value={f(res.base)} />
            {inter ? <Stat label={`IGST @ ${rate}%`} value={f(res.tax)} /> : (<><Stat label={`CGST @ ${num(rate) / 2}%`} value={f(res.half)} /><Stat label={`SGST @ ${num(rate) / 2}%`} value={f(res.half)} /></>)}
            <Stat label="Total GST" value={f(res.tax)} />
            <Stat label="Gross amount" value={f(res.total)} />
          </div>
          <p className="ft-muted" style={{ marginTop: ".8rem" }}>{inc ? `Formula: base = ${a} × 100 ÷ (100 + ${rate})` : `Formula: GST = ${a} × ${rate} ÷ 100`}</p>
          <CopyBtn text={`Taxable ${f(res.base)} + GST ${rate}% ${f(res.tax)} = ${f(res.total)}`} label="Copy result" />
        </>
      )}
    </div>
  );
}

export function AgeCalculator() {
  const today = localISODate();
  const [dob, setDob] = useState("2000-01-01");
  const [on, setOn] = useState(today);
  const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const r = dob && on ? ageBetween(parse(dob), parse(on)) : null;
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field">Date of birth<input type="date" value={dob} max={on} onChange={(e) => setDob(e.target.value)} /></label>
        <label className="ft-field">Age on<input type="date" value={on} onChange={(e) => setOn(e.target.value)} /></label>
      </div>
      {!r ? <p className="ft-err">Date of birth must be on or before the “age on” date.</p> : (
        <div aria-live="polite">
          <div className="ft-out" style={{ margin: "1rem 0" }}><b style={{ fontSize: "1.5rem" }}>{r.y} years, {r.m} months, {r.d} days</b></div>
          <div className="ft-stats">
            <Stat label="Total months" value={(r.y * 12 + r.m).toLocaleString("en-IN")} />
            <Stat label="Total weeks" value={r.weeks.toLocaleString("en-IN")} />
            <Stat label="Total days" value={r.days.toLocaleString("en-IN")} />
            <Stat label="Next birthday" value={r.toNext === 0 ? "Today 🎉" : `in ${r.toNext} days (${r.nextDay})`} />
          </div>
          <div style={{ marginTop: ".8rem" }}><CopyBtn text={`${r.y} years, ${r.m} months, ${r.d} days`} /></div>
        </div>
      )}
    </div>
  );
}

function PctRow({ children, out }: { children: ReactNode; out: string }) {
  return (
    <div className="ft-out" style={{ marginBottom: ".7rem" }}>
      <div className="ft-row">{children}</div>
      <p style={{ margin: ".6rem 0 0" }}><b style={{ fontSize: "1.2rem" }}>{out}</b> <CopyBtn text={out} /></p>
    </div>
  );
}

export function PercentageCalculator() {
  const [a1, setA1] = useState("15"), [b1, setB1] = useState("200");
  const [a2, setA2] = useState("45"), [b2, setB2] = useState("60");
  const [a3, setA3] = useState("500"), [b3, setB3] = useState("650");
  const [a4, setA4] = useState("2499"), [b4, setB4] = useState("20");
  const f = (n: number) => (Number.isFinite(n) ? parseFloat(n.toFixed(4)).toLocaleString("en-IN", { maximumFractionDigits: 4 }) : "—");
  const r1 = (num(a1) / 100) * num(b1);
  const r2 = (num(a2) / num(b2)) * 100;
  const r3 = ((num(b3) - num(a3)) / num(a3)) * 100;
  const r4 = num(a4) * (1 - num(b4) / 100);
  return (
    <div aria-live="polite">
      <PctRow out={`= ${f(r1)}`}><label className="ft-field">What is (%)<input inputMode="decimal" value={a1} onChange={(e) => setA1(e.target.value)} /></label><label className="ft-field">of<input inputMode="decimal" value={b1} onChange={(e) => setB1(e.target.value)} /></label></PctRow>
      <PctRow out={`= ${f(r2)}%`}><label className="ft-field">Value / marks obtained<input inputMode="decimal" value={a2} onChange={(e) => setA2(e.target.value)} /></label><label className="ft-field">is what % of (total)<input inputMode="decimal" value={b2} onChange={(e) => setB2(e.target.value)} /></label></PctRow>
      <PctRow out={Number.isFinite(r3) ? `${r3 >= 0 ? "Increase" : "Decrease"} of ${f(Math.abs(r3))}%` : "—"}><label className="ft-field">From (old)<input inputMode="decimal" value={a3} onChange={(e) => setA3(e.target.value)} /></label><label className="ft-field">To (new)<input inputMode="decimal" value={b3} onChange={(e) => setB3(e.target.value)} /></label></PctRow>
      <PctRow out={`Price after discount: ${f(r4)} (you save ${f(num(a4) - r4)})`}><label className="ft-field">Price<input inputMode="decimal" value={a4} onChange={(e) => setA4(e.target.value)} /></label><label className="ft-field">Discount (%)<input inputMode="decimal" value={b4} onChange={(e) => setB4(e.target.value)} /></label></PctRow>
    </div>
  );
}

export function SipCalculator() {
  const [m, setM] = useState("10000");
  const [r, setR] = useState("12");
  const [y, setY] = useState("10");
  const [s, setS] = useState("0");
  const res = sip(num(m), num(r), num(y), num(s) || 0);
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field">Monthly SIP (₹)<input inputMode="decimal" value={m} onChange={(e) => setM(e.target.value)} /></label>
        <label className="ft-field">Expected return (% p.a.)<input inputMode="decimal" value={r} onChange={(e) => setR(e.target.value)} /></label>
        <label className="ft-field">Years<input inputMode="decimal" value={y} onChange={(e) => setY(e.target.value)} /></label>
        <label className="ft-field">Annual step-up (%)<input inputMode="decimal" value={s} onChange={(e) => setS(e.target.value)} /></label>
      </div>
      {!res ? <p className="ft-err">Enter a positive SIP amount and duration.</p> : (
        <>
          <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite">
            <Stat label="Invested amount" value={inr(res.invested)} />
            <Stat label="Estimated returns" value={inr(res.gain)} />
            <Stat label="Maturity value" value={inr(res.value)} />
          </div>
          <div style={{ height: 14, borderRadius: 8, overflow: "hidden", display: "flex", marginTop: "1rem", border: "1px solid var(--line)" }} aria-hidden="true">
            <div style={{ width: `${(res.invested / res.value) * 100}%`, background: "var(--muted)" }} />
            <div style={{ flex: 1, background: "var(--brand)" }} />
          </div>
          <p className="ft-muted">Grey: invested · Colour: estimated returns. Mutual fund returns are market-linked and not guaranteed.</p>
          <CopyBtn text={`SIP ${inr(num(m))}/month for ${y} years at ${r}%: maturity ${inr(res.value)} (invested ${inr(res.invested)})`} label="Copy summary" />
        </>
      )}
    </div>
  );
}

export function BmiCalculator() {
  const [sys, setSys] = useState<"metric" | "imperial">("metric");
  const [cm, setCm] = useState("170"), [kg, setKg] = useState("65");
  const [ft, setFt] = useState("5"), [inch, setInch] = useState("7"), [lb, setLb] = useState("143");
  const h = sys === "metric" ? num(cm) : (num(ft) * 12 + (num(inch) || 0)) * 2.54;
  const w = sys === "metric" ? num(kg) : num(lb) * 0.45359237;
  const r = bmi(w, h);
  const wt = (k: number) => (sys === "metric" ? `${k.toFixed(1)} kg` : `${(k / 0.45359237).toFixed(1)} lb`);
  return (
    <div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={sys === "metric"} onClick={() => setSys("metric")}>Metric (cm/kg)</button>
        <button type="button" className="ft-chip" aria-pressed={sys === "imperial"} onClick={() => setSys("imperial")}>Imperial (ft/lb)</button>
      </div>
      <div className="ft-row">
        {sys === "metric" ? (<>
          <label className="ft-field">Height (cm)<input inputMode="decimal" value={cm} onChange={(e) => setCm(e.target.value)} /></label>
          <label className="ft-field">Weight (kg)<input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} /></label>
        </>) : (<>
          <label className="ft-field">Feet<input inputMode="decimal" value={ft} onChange={(e) => setFt(e.target.value)} /></label>
          <label className="ft-field">Inches<input inputMode="decimal" value={inch} onChange={(e) => setInch(e.target.value)} /></label>
          <label className="ft-field">Weight (lb)<input inputMode="decimal" value={lb} onChange={(e) => setLb(e.target.value)} /></label>
        </>)}
      </div>
      {!r ? <p className="ft-err">Enter height and weight.</p> : (
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite">
          <Stat label="Your BMI" value={r.v.toFixed(1)} />
          <Stat label="WHO category" value={r.who} />
          <Stat label="Asian-Indian category" value={r.asian} />
          <Stat label="Healthy weight (WHO)" value={`${wt(r.min)} – ${wt(r.max)}`} />
          <Stat label="Healthy weight (Asian)" value={`${wt(r.minAsian)} – ${wt(r.maxAsian)}`} />
        </div>
      )}
      <p className="ft-muted" style={{ marginTop: ".8rem" }}>BMI is a screening measure, not medical advice.</p>
    </div>
  );
}
