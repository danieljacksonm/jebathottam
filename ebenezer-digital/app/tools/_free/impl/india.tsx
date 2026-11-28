"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CopyBtn, DownloadBtn, inr, localISODate, num } from "../ui";
import { toIndianWords } from "./extra";
import { BANKS, pinRegion } from "./india-data";
import {
  cagr, checkGstin, checkIfsc, checkPan, epf, fyLabel, goldPrice, gratuity, hraExemption, lumpsum, nps, ppf, prepayment, salaryBreakup, ssy, swp,
} from "./finlogic";

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="ft-stat"><span>{label}</span><b>{value}</b></div>
);
const F = ({ label, children }: { label: string; children: ReactNode }) => <label className="ft-field">{label}{children}</label>;
const NumIn = ({ label, v, set }: { label: string; v: string; set: (s: string) => void }) => (
  <F label={label}><input inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} /></F>
);
const pct = (n: number) => (Number.isFinite(n) ? `${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}%` : "—");
const Err = ({ children }: { children: ReactNode }) => <p className="ft-err">{children}</p>;
const Note = ({ children }: { children: ReactNode }) => <p className="ft-muted" style={{ marginTop: ".8rem" }}>{children}</p>;
function YearTable({ rows }: { rows: { year: number; deposit: number; interest: number; balance: number }[] }) {
  return (
    <div style={{ overflowX: "auto", marginTop: "1rem" }}>
      <table className="ft-table"><thead><tr><th>Year</th><th>Deposit</th><th>Interest</th><th>Balance</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.year}><td>{r.year}</td><td>{inr(r.deposit)}</td><td>{inr(r.interest)}</td><td>{inr(r.balance)}</td></tr>)}</tbody></table>
    </div>
  );
}

/* ---------- Savings & investment ---------- */
export function PpfCalculator() {
  const [a, setA] = useState("150000"), [r, setR] = useState("7.1"), [y, setY] = useState("15");
  const A = num(a), Y = Math.round(num(y));
  const bad = !(A >= 500 && A <= 150000) ? "PPF deposits must be ₹500 – ₹1,50,000 per financial year." : !(Y >= 15 && (Y - 15) % 5 === 0 && Y <= 50) ? "PPF runs 15 years and can be extended in blocks of 5 (20, 25, 30…)." : "";
  const res = bad ? null : ppf(A, num(r), Y);
  return (
    <div>
      <div className="ft-row"><NumIn label="Yearly deposit (₹)" v={a} set={setA} /><NumIn label="Interest rate (% p.a.)" v={r} set={setR} /><NumIn label="Years (15, 20, 25…)" v={y} set={setY} /></div>
      {bad ? <Err>{bad}</Err> : res && <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Total invested" value={inr(res.invested)} /><Stat label="Interest earned" value={inr(res.interest)} /><Stat label="Maturity value" value={inr(res.maturity)} /></div>
        <CopyBtn text={`PPF ${inr(A)}/year for ${Y} years at ${r}%: maturity ${inr(res.maturity)}`} label="Copy summary" />
        <YearTable rows={res.rows} />
      </>}
      <Note>Assumes you deposit before 5 April each year so the full year earns interest. The government reviews the rate (7.1% p.a. since 2020) every quarter. PPF interest and maturity are tax-free (EEE).</Note>
    </div>
  );
}

export function SsyCalculator() {
  const [a, setA] = useState("150000"), [r, setR] = useState("8.2"), [age, setAge] = useState("2");
  const A = num(a), G = num(age);
  const bad = !(A >= 250 && A <= 150000) ? "SSY deposits must be ₹250 – ₹1,50,000 per financial year." : !(G >= 0 && G <= 10) ? "The account can be opened only until the girl turns 10." : "";
  const res = bad ? null : ssy(A, num(r));
  const year = new Date().getFullYear();
  return (
    <div>
      <div className="ft-row"><NumIn label="Yearly deposit (₹)" v={a} set={setA} /><NumIn label="Interest rate (% p.a.)" v={r} set={setR} /><NumIn label="Girl's age today (years)" v={age} set={setAge} /></div>
      {bad ? <Err>{bad}</Err> : res && <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Total deposited (15 yrs)" value={inr(res.invested)} /><Stat label="Interest earned" value={inr(res.interest)} /><Stat label="Maturity value (21 yrs)" value={inr(res.maturity)} /><Stat label="Matures in" value={`${year + 21} (age ${Math.round(G) + 21})`} /></div>
        <CopyBtn text={`Sukanya Samriddhi ${inr(A)}/year: maturity ${inr(res.maturity)} after 21 years`} label="Copy summary" />
        <YearTable rows={res.rows} />
      </>}
      <Note>Deposits are made for 15 years; the account keeps earning interest until it matures 21 years after opening. Rate 8.2% p.a. is the current government rate and can change every quarter. 50% can be withdrawn for education after the girl turns 18.</Note>
    </div>
  );
}

export function LumpsumCalculator() {
  const [p, setP] = useState("100000"), [r, setR] = useState("12"), [y, setY] = useState("10");
  const res = lumpsum(num(p), num(r), num(y));
  return (
    <div>
      <div className="ft-row"><NumIn label="One-time investment (₹)" v={p} set={setP} /><NumIn label="Expected return (% p.a.)" v={r} set={setR} /><NumIn label="Years" v={y} set={setY} /></div>
      {!res ? <Err>Enter a positive amount and duration.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Invested" value={inr(num(p))} /><Stat label="Estimated gain" value={inr(res.gain)} /><Stat label="Future value" value={inr(res.value)} /><Stat label="Growth" value={`${(res.value / num(p)).toFixed(2)}×`} /></div>
        <CopyBtn text={`${inr(num(p))} at ${r}% for ${y} years grows to ${inr(res.value)}`} label="Copy summary" />
      </>}
      <Note>Formula: FV = P × (1 + r)<sup>n</sup>, compounded yearly. Mutual fund returns are market-linked and not guaranteed.</Note>
    </div>
  );
}

export function CagrCalculator() {
  const [s, setS] = useState("50000"), [e, setE] = useState("125000"), [y, setY] = useState("6");
  const c = cagr(num(s), num(e), num(y));
  const abs = ((num(e) - num(s)) / num(s)) * 100;
  return (
    <div>
      <div className="ft-row"><NumIn label="Starting value (₹)" v={s} set={setS} /><NumIn label="Ending value (₹)" v={e} set={setE} /><NumIn label="Years" v={y} set={setY} /></div>
      {!Number.isFinite(c) ? <Err>Enter positive start and end values and a duration.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="CAGR" value={pct(c)} /><Stat label="Absolute return" value={pct(abs)} /><Stat label="Gain" value={inr(num(e) - num(s))} /></div>
        <CopyBtn text={`CAGR ${pct(c)} (from ${inr(num(s))} to ${inr(num(e))} in ${y} years)`} label="Copy result" />
      </>}
      <Note>CAGR = (End ÷ Start)<sup>1/years</sup> − 1. It shows the steady yearly rate that turns the start value into the end value.</Note>
    </div>
  );
}

export function SwpCalculator() {
  const [c, setC] = useState("2500000"), [w, setW] = useState("20000"), [r, setR] = useState("8"), [y, setY] = useState("15");
  const res = swp(num(c), num(w), num(r), num(y));
  return (
    <div>
      <div className="ft-row"><NumIn label="Corpus invested (₹)" v={c} set={setC} /><NumIn label="Monthly withdrawal (₹)" v={w} set={setW} /><NumIn label="Expected return (% p.a.)" v={r} set={setR} /><NumIn label="Years" v={y} set={setY} /></div>
      {!res ? <Err>Enter a corpus, withdrawal and duration.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Total withdrawn" value={inr(res.withdrawn)} /><Stat label="Balance at the end" value={inr(res.final)} /><Stat label="Lasts" value={res.ranOut ? `${Math.floor(res.ranOut / 12)} yrs ${res.ranOut % 12} mths` : `Full ${y} years`} /></div>
        {res.ranOut ? <Err>Money runs out in month {res.ranOut}. Lower the withdrawal or raise the corpus.</Err> : null}
      </>}
      <Note>Each month the balance grows at the monthly rate, then the withdrawal is paid. Returns are not guaranteed; capital gains tax applies on each redemption.</Note>
    </div>
  );
}

export function NpsCalculator() {
  const [m, setM] = useState("5000"), [age, setAge] = useState("30"), [r, setR] = useState("10"), [an, setAn] = useState("40"), [ar, setAr] = useState("6");
  const res = nps(num(m), num(age), num(r), Math.max(40, Math.min(100, num(an))), num(ar));
  return (
    <div>
      <div className="ft-row"><NumIn label="Monthly contribution (₹)" v={m} set={setM} /><NumIn label="Your age" v={age} set={setAge} /><NumIn label="Expected return (% p.a.)" v={r} set={setR} /></div>
      <div className="ft-row" style={{ marginTop: ".6rem" }}><NumIn label="Annuity purchase (% of corpus, min 40)" v={an} set={setAn} /><NumIn label="Annuity rate (% p.a.)" v={ar} set={setAr} /></div>
      {num(an) < 40 && <Err>At least 40% of the corpus must buy an annuity; 40% is used.</Err>}
      {!res ? <Err>Enter a contribution and an age below 60.</Err> : <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite">
        <Stat label="Total contributed" value={inr(res.invested)} /><Stat label="Corpus at 60" value={inr(res.corpus)} /><Stat label="Tax-free lump sum" value={inr(res.lump)} /><Stat label="Annuity amount" value={inr(res.annuity)} /><Stat label="Estimated monthly pension" value={inr(res.pension)} />
      </div>}
      <Note>Up to 60% of the NPS corpus can be withdrawn tax-free at 60; the rest buys an annuity whose pension is taxable. Section 80CCD(1B) gives an extra ₹50,000 deduction in the old regime.</Note>
    </div>
  );
}

/* ---------- Loans & salary ---------- */
export function HomeLoanPrepayment() {
  const [p, setP] = useState("5000000"), [r, setR] = useState("8.5"), [y, setY] = useState("20");
  const [lump, setLump] = useState("500000"), [at, setAt] = useState("24"), [extra, setExtra] = useState("0"), [mode, setMode] = useState<"tenure" | "emi">("tenure");
  const months = Math.round(num(y) * 12);
  const res = prepayment(num(p), num(r), months, num(lump) || 0, Math.round(num(at)) || 0, num(extra) || 0, mode);
  return (
    <div>
      <div className="ft-row"><NumIn label="Loan amount (₹)" v={p} set={setP} /><NumIn label="Interest rate (% p.a.)" v={r} set={setR} /><NumIn label="Tenure (years)" v={y} set={setY} /></div>
      <div className="ft-row" style={{ marginTop: ".6rem" }}><NumIn label="Lump-sum prepayment (₹)" v={lump} set={setLump} /><NumIn label="Paid after EMI no." v={at} set={setAt} /><NumIn label="Extra every month (₹)" v={extra} set={setExtra} /></div>
      <div className="ft-chips" style={{ marginTop: ".6rem" }}>
        <button type="button" className="ft-chip" aria-pressed={mode === "tenure"} onClick={() => setMode("tenure")}>Reduce tenure (same EMI)</button>
        <button type="button" className="ft-chip" aria-pressed={mode === "emi"} onClick={() => setMode("emi")}>Reduce EMI (same tenure)</button>
      </div>
      {!res ? <Err>Enter a loan amount, rate and tenure.</Err> : <>
        <div className="ft-stats" aria-live="polite">
          <Stat label="Original EMI" value={inr(res.baseEmi)} /><Stat label={mode === "emi" ? "New EMI after prepayment" : "EMI (unchanged)"} value={inr(res.newEmi)} />
          <Stat label="Interest without prepayment" value={inr(res.baseInterest)} /><Stat label="Interest with prepayment" value={inr(res.interest)} />
          <Stat label="Interest saved" value={inr(res.saved)} /><Stat label="Loan closes in" value={`${Math.floor(res.months / 12)} yrs ${res.months % 12} mths`} />
        </div>
        {res.monthsSaved > 0 && <p className="ft-ok">You finish {res.monthsSaved} months ({(res.monthsSaved / 12).toFixed(1)} years) early.</p>}
        <CopyBtn text={`Prepaying ${inr(num(lump))} saves ${inr(res.saved)} interest; loan closes in ${res.months} months.`} label="Copy summary" />
      </>}
      <Note>Floating-rate home loans to individuals have no prepayment penalty (RBI). Reducing tenure usually saves more interest than reducing EMI.</Note>
    </div>
  );
}

export function SalaryCalculator() {
  const [ctc, setCtc] = useState("1200000"), [bp, setBp] = useState("50"), [cap, setCap] = useState(false), [gr, setGr] = useState(true), [pt, setPt] = useState("2500"), [reg, setReg] = useState<"new" | "old">("new"), [ded, setDed] = useState("150000");
  const res = salaryBreakup({ ctc: num(ctc), basicPct: num(bp) || 0, pfCapped: cap, gratuityInCtc: gr, pt: num(pt) || 0, regime: reg, deductions: num(ded) || 0 });
  return (
    <div>
      <div className="ft-row"><NumIn label="Annual CTC (₹)" v={ctc} set={setCtc} /><NumIn label="Basic (% of CTC)" v={bp} set={setBp} /><NumIn label="Professional tax / year (₹)" v={pt} set={setPt} /></div>
      <div className="ft-row" style={{ marginTop: ".5rem" }}>
        <label className="ft-check"><input type="checkbox" checked={cap} onChange={(e) => setCap(e.target.checked)} /> PF on ₹15,000 wage cap</label>
        <label className="ft-check"><input type="checkbox" checked={gr} onChange={(e) => setGr(e.target.checked)} /> Gratuity is part of CTC</label>
      </div>
      <div className="ft-chips" style={{ marginTop: ".5rem" }}>
        <button type="button" className="ft-chip" aria-pressed={reg === "new"} onClick={() => setReg("new")}>New regime</button>
        <button type="button" className="ft-chip" aria-pressed={reg === "old"} onClick={() => setReg("old")}>Old regime</button>
      </div>
      {reg === "old" && <div className="ft-row"><NumIn label="80C (incl. your PF) + 80D + other deductions (₹)" v={ded} set={setDed} /></div>}
      {!res ? <Err>Enter your annual CTC.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Monthly in-hand" value={inr(res.monthly)} /><Stat label="Yearly in-hand" value={inr(res.inHand)} /><Stat label="Income tax + cess / year" value={inr(res.tax)} /></div>
        <table className="ft-table" style={{ marginTop: "1rem" }}><tbody>
          <tr><td>CTC</td><td>{inr(num(ctc))}</td></tr>
          <tr><td>Basic salary</td><td>{inr(res.basic)}</td></tr>
          <tr><td>− Employer PF (12%)</td><td>{inr(res.employerPf)}</td></tr>
          {gr && <tr><td>− Gratuity (4.81% of basic)</td><td>{inr(res.gratuity)}</td></tr>}
          <tr><td><b>Gross salary</b></td><td><b>{inr(res.gross)}</b></td></tr>
          <tr><td>− Employee PF (12%)</td><td>{inr(res.employeePf)}</td></tr>
          <tr><td>− Professional tax</td><td>{inr(res.pt)}</td></tr>
          <tr><td>− Income tax ({reg} regime, taxable {inr(res.taxable)})</td><td>{inr(res.tax)}</td></tr>
          <tr><td><b>Take-home pay</b></td><td><b>{inr(res.inHand)}</b></td></tr>
        </tbody></table>
      </>}
      <Note>FY 2025-26 slabs (new regime: ₹75,000 standard deduction, no tax up to ₹12 lakh taxable with the 87A rebate; old regime: ₹50,000). Professional tax is ₹2,500 in Tamil Nadu and Maharashtra, nil in some states. An estimate, not tax advice.</Note>
    </div>
  );
}

export function HraCalculator() {
  const [basic, setBasic] = useState("50000"), [hra, setHra] = useState("20000"), [rent, setRent] = useState("18000"), [metro, setMetro] = useState(true), [per, setPer] = useState<"m" | "y">("m");
  const k = per === "m" ? 12 : 1;
  const res = hraExemption(num(basic) * k, num(hra) * k, num(rent) * k, metro);
  const ok = num(basic) > 0 && num(hra) >= 0 && num(rent) >= 0;
  return (
    <div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={per === "m"} onClick={() => setPer("m")}>Monthly figures</button>
        <button type="button" className="ft-chip" aria-pressed={per === "y"} onClick={() => setPer("y")}>Yearly figures</button>
      </div>
      <div className="ft-row"><NumIn label="Basic + DA (₹)" v={basic} set={setBasic} /><NumIn label="HRA received (₹)" v={hra} set={setHra} /><NumIn label="Rent paid (₹)" v={rent} set={setRent} /></div>
      <label className="ft-check" style={{ marginTop: ".5rem" }}><input type="checkbox" checked={metro} onChange={(e) => setMetro(e.target.checked)} /> I live in Delhi, Mumbai, Kolkata or Chennai (50% rule)</label>
      {!ok ? <Err>Enter basic salary, HRA and rent.</Err> : <>
        <table className="ft-table" style={{ marginTop: "1rem" }}><thead><tr><th>Rule (per year)</th><th>Amount</th></tr></thead><tbody>
          <tr><td>Actual HRA received</td><td>{inr(res.a)}</td></tr>
          <tr><td>Rent paid − 10% of basic + DA</td><td>{inr(res.b)}</td></tr>
          <tr><td>{metro ? "50%" : "40%"} of basic + DA</td><td>{inr(res.c)}</td></tr>
        </tbody></table>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="HRA exempt / year" value={inr(res.exempt)} /><Stat label="Taxable HRA / year" value={inr(res.taxable)} /><Stat label="Exempt per month" value={inr(res.exempt / 12)} /></div>
      </>}
      <Note>Exemption under Section 10(13A) is the lowest of the three amounts, and only in the old tax regime. Rent above ₹1 lakh a year needs your landlord&apos;s PAN; keep rent receipts.</Note>
    </div>
  );
}

export function GratuityCalculator() {
  const [s, setS] = useState("60000"), [y, setY] = useState("7"), [m, setM] = useState("8"), [cov, setCov] = useState(true);
  const res = gratuity(num(s), Math.floor(num(y)), Math.floor(num(m)) || 0, cov);
  return (
    <div>
      <div className="ft-row"><NumIn label="Last monthly basic + DA (₹)" v={s} set={setS} /><NumIn label="Years of service" v={y} set={setY} /><NumIn label="Extra months" v={m} set={setM} /></div>
      <label className="ft-check" style={{ marginTop: ".5rem" }}><input type="checkbox" checked={cov} onChange={(e) => setCov(e.target.checked)} /> Employer is covered by the Payment of Gratuity Act (10+ employees)</label>
      {!res ? <Err>Enter your salary and service.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Gratuity" value={inr(res.amount)} /><Stat label="Service counted" value={`${res.serviceYears} years`} /><Stat label="Tax-free (up to ₹20 lakh)" value={inr(res.exempt)} />{res.taxable > 0 && <Stat label="Taxable" value={inr(res.taxable)} />}</div>
        <p className="ft-muted">Formula: {cov ? "15 × salary × years ÷ 26 (a part-year over 6 months counts as a full year)" : "15 × salary × completed years ÷ 30"}.</p>
        {!res.eligible && <Err>Gratuity is normally payable only after 5 years of continuous service (except on death or disability).</Err>}
      </>}
    </div>
  );
}

export function EpfCalculator() {
  const [b, setB] = useState("25000"), [age, setAge] = useState("28"), [ret, setRet] = useState("58"), [bal, setBal] = useState("150000"), [g, setG] = useState("5"), [r, setR] = useState("8.25");
  const res = epf(num(b), num(age), num(ret), num(bal) || 0, num(g) || 0, num(r) || 0);
  return (
    <div>
      <div className="ft-row"><NumIn label="Monthly basic + DA (₹)" v={b} set={setB} /><NumIn label="Current age" v={age} set={setAge} /><NumIn label="Retirement age" v={ret} set={setRet} /></div>
      <div className="ft-row" style={{ marginTop: ".6rem" }}><NumIn label="Current EPF balance (₹)" v={bal} set={setBal} /><NumIn label="Yearly salary increase (%)" v={g} set={setG} /><NumIn label="EPF interest rate (%)" v={r} set={setR} /></div>
      {!res ? <Err>Enter your basic salary and an age below retirement.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="EPF at retirement" value={inr(res.balance)} /><Stat label="Your contribution" value={inr(res.employee)} /><Stat label="Employer contribution" value={inr(res.employer)} /><Stat label="Interest earned" value={inr(res.interest)} /></div>
        <div style={{ overflowX: "auto", marginTop: "1rem" }}><table className="ft-table"><thead><tr><th>Year</th><th>You</th><th>Employer</th><th>Interest</th><th>Balance</th></tr></thead>
          <tbody>{res.rows.map((x) => <tr key={x.year}><td>{x.year}</td><td>{inr(x.employee)}</td><td>{inr(x.employer)}</td><td>{inr(x.interest)}</td><td>{inr(x.balance)}</td></tr>)}</tbody></table></div>
      </>}
      <Note>You pay 12% of basic + DA. Of the employer&apos;s 12%, 8.33% (max ₹1,250/month) goes to the pension scheme (EPS) and the rest to EPF. Interest (8.25% for FY 2024-25) is calculated on the monthly running balance and credited yearly.</Note>
    </div>
  );
}

export function GoldPriceCalculator() {
  const [rate, setRate] = useState("7200"), [k, setK] = useState("22"), [base, setBase] = useState<"purity" | "24">("purity"), [g, setG] = useState("10"), [mk, setMk] = useState("12"), [mode, setMode] = useState<"pct" | "g">("pct");
  const per = base === "24" ? (num(rate) * num(k)) / 24 : num(rate);
  const res = goldPrice(per, num(g), num(mk), mode === "pct");
  return (
    <div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={base === "purity"} onClick={() => setBase("purity")}>Rate is for the chosen purity</button>
        <button type="button" className="ft-chip" aria-pressed={base === "24"} onClick={() => setBase("24")}>Rate is for 24K</button>
      </div>
      <div className="ft-row">
        <NumIn label="Gold rate per gram (₹)" v={rate} set={setRate} />
        <F label="Purity"><select value={k} onChange={(e) => setK(e.target.value)}><option value="24">24K (999)</option><option value="22">22K (916)</option><option value="18">18K (750)</option><option value="14">14K (585)</option></select></F>
        <NumIn label="Weight (grams)" v={g} set={setG} />
      </div>
      <div className="ft-row" style={{ marginTop: ".6rem" }}>
        <NumIn label={mode === "pct" ? "Making charges (%)" : "Making charges (₹ per gram)"} v={mk} set={setMk} />
        <F label="Making charge type"><select value={mode} onChange={(e) => setMode(e.target.value as "pct")}><option value="pct">Percent of gold value</option><option value="g">Rupees per gram</option></select></F>
      </div>
      {!res ? <Err>Enter the gold rate and weight.</Err> : <>
        <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label={`Gold value (${k}K @ ₹${per.toLocaleString("en-IN", { maximumFractionDigits: 2 })}/g)`} value={inr(res.gold)} /><Stat label="Making charges" value={inr(res.making)} /><Stat label="GST 3%" value={inr(res.gst)} /><Stat label="Final price" value={inr(res.total)} /></div>
        <CopyBtn text={`${g} g ${k}K: gold ${inr(res.gold)} + making ${inr(res.making)} + GST ${inr(res.gst)} = ${inr(res.total)}`} label="Copy bill" />
      </>}
      <Note>GST on jewellery is 3% of gold value plus making charges. Always check for the BIS hallmark (HUID). Old-gold exchange value and stone weight are not included.</Note>
    </div>
  );
}

/* ---------- Business generators ---------- */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function RentReceipt() {
  const [tenant, setTenant] = useState("Priya Raman"), [owner, setOwner] = useState("S. Kumar"), [pan, setPan] = useState(""), [addr, setAddr] = useState("12, Gandhi Street, T. Nagar, Chennai 600017");
  const [rent, setRent] = useState("18000"), [from, setFrom] = useState(() => { const d = new Date(); const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-04`; }), [count, setCount] = useState("3"), [mode, setMode] = useState("UPI");
  const R = num(rent), n = Math.max(1, Math.min(12, Math.floor(num(count) || 1)));
  const months = useMemo(() => { const [y, m] = from.split("-").map(Number); return Array.from({ length: n }, (_, i) => { const d = new Date(y, m - 1 + i, 1); return { label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, last: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() }; }); }, [from, n]);
  const words = R > 0 ? `Rupees ${toIndianWords(Math.round(R))} Only` : "";
  const needPan = R * 12 > 100000 && !checkPan(pan).ok;
  return (
    <div>
      <div className="ft-grid2">
        <div style={{ display: "grid", gap: ".6rem", alignContent: "start" }}>
          <F label="Tenant name"><input value={tenant} onChange={(e) => setTenant(e.target.value)} /></F>
          <F label="Landlord name"><input value={owner} onChange={(e) => setOwner(e.target.value)} /></F>
          <F label="Landlord PAN (needed if rent > ₹1 lakh/year)"><input value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} maxLength={10} /></F>
          <F label="Rented property address"><textarea className="ft-prose" rows={2} style={{ minHeight: 70 }} value={addr} onChange={(e) => setAddr(e.target.value)} /></F>
          <div className="ft-row"><NumIn label="Monthly rent (₹)" v={rent} set={setRent} /><F label="Paid by"><select value={mode} onChange={(e) => setMode(e.target.value)}><option>UPI</option><option>Bank transfer</option><option>Cash</option><option>Cheque</option></select></F></div>
          <div className="ft-row"><F label="First month"><input type="month" value={from} onChange={(e) => setFrom(e.target.value)} /></F><NumIn label="Number of months (1–12)" v={count} set={setCount} /></div>
          {needPan && <Err>Annual rent is above ₹1,00,000, so enter the landlord&apos;s valid PAN for your HRA claim.</Err>}
          {mode === "Cash" && R > 5000 && <p className="ft-muted">Cash receipts above ₹5,000 should carry a ₹1 revenue stamp signed by the landlord.</p>}
          <button type="button" className="ft-btn primary" onClick={() => window.print()} disabled={!(R > 0)}>Print / Save {n} receipts as PDF</button>
        </div>
        <div className="ft-print-area" id="rent-receipts">
          {months.map((m, i) => (
            <article key={i} className="ft-receipt">
              <h3>Rent Receipt <span className="ft-muted">#{i + 1} · {m.label}</span></h3>
              <p>Received a sum of <b>{inr(R)}</b> ({words}) from <b>{tenant || "—"}</b> towards the rent of <b>{addr || "—"}</b> for the period 1 to {m.last} {m.label}, paid by {mode}.</p>
              <div className="ft-receipt-foot"><span>Landlord: <b>{owner || "—"}</b>{pan ? ` · PAN ${pan}` : ""}</span><span>Signature: ____________</span></div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InvoiceNumberGenerator() {
  const [prefix, setPrefix] = useState("INV"), [fy, setFy] = useState<"short" | "long" | "none">("short"), [sep, setSep] = useState("/"), [start, setStart] = useState("1"), [pad, setPad] = useState("4"), [count, setCount] = useState("10"), [date, setDate] = useState(localISODate);
  const d = new Date(date + "T00:00:00");
  const fyS = fy === "none" || isNaN(+d) ? "" : fyLabel(d, fy);
  const n = Math.max(1, Math.min(1000, Math.floor(num(count) || 1))), s0 = Math.max(0, Math.floor(num(start) || 0)), p = Math.max(1, Math.min(10, Math.floor(num(pad) || 1)));
  const list = Array.from({ length: n }, (_, i) => [prefix.trim(), fyS, String(s0 + i).padStart(p, "0")].filter(Boolean).join(sep));
  const tooLong = list.some((x) => x.length > 16), badChars = list.some((x) => /[^A-Za-z0-9/-]/.test(x));
  return (
    <div>
      <div className="ft-row">
        <F label="Prefix"><input value={prefix} onChange={(e) => setPrefix(e.target.value.toUpperCase())} maxLength={8} /></F>
        <F label="Financial year"><select value={fy} onChange={(e) => setFy(e.target.value as "short")}><option value="short">Short (26-27)</option><option value="long">Long (2026-2027)</option><option value="none">Don&apos;t include</option></select></F>
        <F label="Separator"><select value={sep} onChange={(e) => setSep(e.target.value)}><option value="/">Slash /</option><option value="-">Hyphen -</option><option value="">None</option></select></F>
      </div>
      <div className="ft-row" style={{ marginTop: ".6rem" }}>
        <F label="Invoice date (sets the FY)"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></F>
        <NumIn label="Start number" v={start} set={setStart} /><NumIn label="Digits (zero-padded)" v={pad} set={setPad} /><NumIn label="How many" v={count} set={setCount} />
      </div>
      <div className="ft-out ft-mono" style={{ marginTop: "1rem", fontSize: "1.3rem" }} aria-live="polite">{list[0]}</div>
      {tooLong && <Err>GST rules allow at most 16 characters per invoice number. Shorten the prefix or FY.</Err>}
      {badChars && <Err>Only letters, numbers, hyphen (-) and slash (/) are allowed.</Err>}
      {!tooLong && !badChars && <p className="ft-ok">✓ Valid under GST Rule 46 (≤ 16 characters, unique and consecutive in the financial year).</p>}
      <textarea readOnly rows={8} value={list.join("\n")} aria-label="Invoice numbers" style={{ marginTop: ".6rem" }} />
      <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={list.join("\n")} label="Copy all" /><DownloadBtn text={"invoice_number\n" + list.join("\n")} name="invoice-numbers.csv" mime="text/csv" label="CSV" /></div>
    </div>
  );
}

/* ---------- Lookups & validators ---------- */
export function IfscFinder() {
  const [v, setV] = useState("HDFC0001234"), [q, setQ] = useState("");
  const r = checkIfsc(v);
  const bank = BANKS[r.bank];
  const hits = q.trim().length >= 2 ? Object.entries(BANKS).filter(([c, n]) => c.includes(q.toUpperCase()) || n.toLowerCase().includes(q.toLowerCase())).slice(0, 20) : [];
  return (
    <div>
      <F label="IFSC code"><input value={v} onChange={(e) => setV(e.target.value.toUpperCase())} maxLength={11} className="ft-mono" /></F>
      {r.s && (r.ok ? <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite"><Stat label="Format" value="✓ Valid IFSC format" /><Stat label="Bank code" value={r.bank} /><Stat label="Bank" value={bank || "Not in our list (smaller bank)"} /><Stat label="Branch code" value={r.branch} /></div>
        : <Err>An IFSC has 11 characters: 4 letters (bank), the digit 0, then 6 letters/digits (branch). Example: SBIN0000300.</Err>)}
      <div style={{ marginTop: "1.2rem" }}><F label="Find a bank's IFSC prefix"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Indian Bank or IOBA" /></F></div>
      {hits.length > 0 && <table className="ft-table" style={{ marginTop: ".6rem" }}><thead><tr><th>Prefix</th><th>Bank</th></tr></thead><tbody>{hits.map(([c, n]) => <tr key={c}><td className="ft-mono">{c}</td><td>{n}</td></tr>)}</tbody></table>}
      <Note>This tool works offline from a built-in list of {Object.keys(BANKS).length} bank codes; it checks the format and identifies the bank but cannot confirm that a specific branch exists. Confirm the full branch on your cheque leaf, passbook or the RBI website before sending money.</Note>
    </div>
  );
}

export function PincodeFinder() {
  const [v, setV] = useState("600017");
  const s = v.replace(/\s/g, "");
  const ok = /^[1-9][0-9]{5}$/.test(s);
  const r = ok ? pinRegion(s) : null;
  return (
    <div>
      <F label="6-digit PIN code"><input inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} maxLength={7} className="ft-mono" /></F>
      {!ok ? <Err>Indian PIN codes have 6 digits and never start with 0.</Err> : r && <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite">
        <Stat label="Postal zone (1st digit)" value={`${s[0]} · ${r.zone}`} /><Stat label="State / circle" value={r.state} /><Stat label="Sorting district" value={s.slice(0, 3)} /><Stat label="Delivery post office" value={s.slice(3)} />
      </div>}
      <Note>India Post PIN codes: the 1st digit is the zone, the first 2 the postal circle (usually a state), the 3rd the sorting district, and the last 3 the delivery post office. This offline tool identifies the region; check the exact post office on the India Post website.</Note>
    </div>
  );
}

export function GstinValidator() {
  const [v, setV] = useState("33AAACE1234F1ZD");
  const r = checkGstin(v);
  return (
    <div>
      <F label="GSTIN (15 characters)"><input value={v} onChange={(e) => setV(e.target.value.toUpperCase())} maxLength={15} className="ft-mono" /></F>
      {r.s.length > 0 && <>
        <p className={r.ok ? "ft-ok" : "ft-err"} style={{ marginTop: ".8rem" }} aria-live="polite">{r.ok ? "✓ Valid GSTIN (format, state code and check digit all correct)" : !r.format ? "✗ Wrong format: 2-digit state code + 10-character PAN + entity number + Z + check character." : !r.state ? "✗ Unknown state code." : `✗ Check digit is wrong — expected ${r.expected}, found ${r.s[14]}. There is a typo.`}</p>
        <table className="ft-table"><tbody>
          <tr><td>State code</td><td>{r.s.slice(0, 2)} · {r.state || "—"}</td></tr>
          <tr><td>PAN</td><td className="ft-mono">{r.pan}{r.pan4 ? ` · ${r.pan4}` : ""}</td></tr>
          <tr><td>Registration number in state</td><td>{r.entity}</td></tr>
          <tr><td>Check character</td><td className="ft-mono">{r.s[14] || "—"} {r.expected && `(expected ${r.expected})`}</td></tr>
        </tbody></table>
      </>}
      <Note>Checks the structure and the official mod-36 check digit offline. To confirm the business name and that the registration is active, use “Search Taxpayer” on gst.gov.in.</Note>
    </div>
  );
}

export function PanValidator() {
  const [v, setV] = useState("ABCPK1234F");
  const r = checkPan(v);
  return (
    <div>
      <F label="PAN (10 characters)"><input value={v} onChange={(e) => setV(e.target.value.toUpperCase())} maxLength={10} className="ft-mono" /></F>
      {r.s && <>
        <p className={r.ok ? "ft-ok" : "ft-err"} style={{ marginTop: ".8rem" }} aria-live="polite">{r.ok ? "✓ Valid PAN format" : r.format ? `✗ The 4th character “${r.s[3]}” is not a valid holder type.` : "✗ Format must be 5 letters, 4 digits, 1 letter (e.g. ABCPK1234F)."}</p>
        {r.ok && <table className="ft-table"><tbody><tr><td>Holder type (4th character)</td><td>{r.s[3]} · {r.type}</td></tr><tr><td>{r.s[3] === "P" ? "Surname initial" : "Name initial"} (5th character)</td><td>{r.initial}</td></tr><tr><td>Sequence</td><td className="ft-mono">{r.s.slice(5, 9)}</td></tr><tr><td>Check letter</td><td className="ft-mono">{r.s[9]}</td></tr></tbody></table>}
      </>}
      <Note>Format check only, done in your browser. It cannot tell whether a PAN is issued or linked to Aadhaar; use the Income Tax e-filing portal for that.</Note>
    </div>
  );
}
