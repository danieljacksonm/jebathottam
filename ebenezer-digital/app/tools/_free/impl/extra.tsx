"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CopyBtn, DownloadBtn, FileDrop, downloadBlob, inr, loadScript, localISODate, num } from "../ui";
import { randInt } from "./logic";

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="ft-stat"><span>{label}</span><b>{value}</b></div>
);
const F = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="ft-field">{label}{children}</label>
);
const n2 = (n: number) => (Number.isFinite(n) ? n.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "—");

/* ---------- Text ---------- */
export function TextDiff() {
  const [a, setA] = useState("The quick brown fox\njumps over\nthe lazy dog");
  const [b, setB] = useState("The quick brown fox\nleaps over\nthe lazy dog\nagain");
  const rows = useMemo(() => {
    const x = a.split("\n"), y = b.split("\n");
    const m = x.length, n = y.length;
    if (m * n > 4_000_000) return null;
    const L: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out: { t: " " | "+" | "-"; s: string }[] = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (x[i] === y[j]) { out.push({ t: " ", s: x[i] }); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: "-", s: x[i++] });
      else out.push({ t: "+", s: y[j++] });
    }
    while (i < m) out.push({ t: "-", s: x[i++] });
    while (j < n) out.push({ t: "+", s: y[j++] });
    return out;
  }, [a, b]);
  const add = rows?.filter((r) => r.t === "+").length ?? 0, del = rows?.filter((r) => r.t === "-").length ?? 0;
  return (
    <div>
      <div className="ft-grid2">
        <F label="Original"><textarea value={a} onChange={(e) => setA(e.target.value)} /></F>
        <F label="Changed"><textarea value={b} onChange={(e) => setB(e.target.value)} /></F>
      </div>
      <div className="ft-stats" style={{ margin: "1rem 0" }}><Stat label="Lines added" value={String(add)} /><Stat label="Lines removed" value={String(del)} /></div>
      {!rows ? <p className="ft-err">Text too large to compare in the browser.</p> : (
        <pre className="ft-out ft-mono ft-diff">{rows.map((r, k) => <div key={k} className={r.t === "+" ? "add" : r.t === "-" ? "del" : ""}>{r.t} {r.s || " "}</div>)}</pre>
      )}
    </div>
  );
}

export function LineTools() {
  const [t, setT] = useState("banana\napple\nBanana\ncherry\napple\n\n");
  const [dedupe, setDedupe] = useState(true), [ci, setCi] = useState(false), [sort, setSort] = useState("none"), [trim, setTrim] = useState(true), [blank, setBlank] = useState(true);
  const out = useMemo(() => {
    let l = t.split(/\r?\n/);
    if (trim) l = l.map((s) => s.trim());
    if (blank) l = l.filter((s) => s !== "");
    if (dedupe) { const seen = new Set<string>(); l = l.filter((s) => { const k = ci ? s.toLowerCase() : s; if (seen.has(k)) return false; seen.add(k); return true; }); }
    const c = new Intl.Collator("en", { sensitivity: ci ? "base" : "variant", numeric: true });
    if (sort === "az") l.sort(c.compare); else if (sort === "za") l.sort((p, q) => c.compare(q, p)); else if (sort === "len") l.sort((p, q) => p.length - q.length); else if (sort === "rev") l.reverse(); else if (sort === "shuffle") for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l.join("\n");
  }, [t, dedupe, ci, sort, trim, blank]);
  const ck = (v: boolean, s: (b: boolean) => void, label: string) => <label className="ft-check"><input type="checkbox" checked={v} onChange={(e) => s(e.target.checked)} /> {label}</label>;
  return (
    <div>
      <div className="ft-row" style={{ marginBottom: ".8rem" }}>
        {ck(dedupe, setDedupe, "Remove duplicates")}{ck(ci, setCi, "Ignore case")}{ck(trim, setTrim, "Trim spaces")}{ck(blank, setBlank, "Drop empty lines")}
        <F label="Order"><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="none">Keep order</option><option value="az">A → Z</option><option value="za">Z → A</option><option value="len">By length</option><option value="rev">Reverse</option><option value="shuffle">Shuffle</option></select></F>
      </div>
      <div className="ft-grid2">
        <F label={`Input (${t.split(/\r?\n/).length} lines)`}><textarea value={t} onChange={(e) => setT(e.target.value)} /></F>
        <F label={`Result (${out ? out.split("\n").length : 0} lines)`}><textarea readOnly value={out} /></F>
      </div>
      <div className="ft-row" style={{ marginTop: ".6rem" }}><CopyBtn text={out} /><DownloadBtn text={out} name="lines.txt" /></div>
    </div>
  );
}

export function slugify(s: string, sep = "-") {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^\\${sep}+|\\${sep}+$`, "g"), "");
}
export function SlugGenerator() {
  const [t, setT] = useState("10 Best Free Tools for Small Business in 2026!");
  const [sep, setSep] = useState("-");
  const lines = t.split("\n").map((l) => slugify(l, sep)).join("\n");
  return (
    <div>
      <F label="Titles (one per line)"><textarea className="ft-prose" value={t} onChange={(e) => setT(e.target.value)} /></F>
      <div className="ft-row" style={{ margin: ".8rem 0" }}><F label="Separator"><select value={sep} onChange={(e) => setSep(e.target.value)}><option value="-">Hyphen (-)</option><option value="_">Underscore (_)</option></select></F></div>
      <pre className="ft-out ft-mono">{lines}</pre>
      <CopyBtn text={lines} />
    </div>
  );
}

const TO_ROMAN: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function toRoman(n: number) { let s = ""; for (const [v, r] of TO_ROMAN) while (n >= v) { s += r; n -= v; } return s; }
export function fromRoman(s: string) {
  const m: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const u = s.toUpperCase().trim(); let t = 0;
  for (let i = 0; i < u.length; i++) { const a = m[u[i]], b = m[u[i + 1]]; if (!a) return NaN; t += b > a ? -a : a; }
  return toRoman(t) === u ? t : NaN;
}
export function RomanConverter() {
  const [a, setA] = useState("2026"), [r, setR] = useState("MMXXVI");
  const n = Math.floor(num(a));
  const back = fromRoman(r);
  return (
    <div className="ft-grid2">
      <div><F label="Number (1 – 3999)"><input type="number" min={1} max={3999} value={a} onChange={(e) => setA(e.target.value)} /></F>
        <div className="ft-out ft-mono" style={{ marginTop: ".6rem", fontSize: "1.4rem" }}>{n >= 1 && n <= 3999 ? toRoman(n) : "Enter 1 – 3999"}</div></div>
      <div><F label="Roman numeral"><input type="text" value={r} onChange={(e) => setR(e.target.value)} /></F>
        <div className="ft-out ft-mono" style={{ marginTop: ".6rem", fontSize: "1.4rem" }}>{Number.isFinite(back) ? back : "Not a valid numeral"}</div></div>
    </div>
  );
}

/* ---------- Developer ---------- */
export function RegexTester() {
  const [p, setP] = useState("\\b[\\w.+-]+@[\\w-]+\\.[\\w.]+\\b"), [fl, setFl] = useState("gi");
  const [t, setT] = useState("Contact sales@example.com or support@ebenezer.in for help.");
  const [rep, setRep] = useState("[email]");
  let re: RegExp | null = null, err = "";
  try { re = new RegExp(p, fl.includes("g") ? fl : fl + "g"); } catch (e) { err = (e as Error).message; }
  const matches = re ? Array.from(t.matchAll(re)).slice(0, 500) : [];
  let html: ReactNode[] = [t];
  if (re && matches.length) {
    html = []; let last = 0;
    matches.forEach((m, i) => { const s = m.index ?? 0; html.push(t.slice(last, s), <mark key={i}>{m[0]}</mark>); last = s + m[0].length; });
    html.push(t.slice(last));
  }
  return (
    <div>
      <div className="ft-row"><F label="Pattern"><input type="text" className="ft-mono" value={p} onChange={(e) => setP(e.target.value)} /></F><div style={{ flex: "0 0 110px" }}><F label="Flags"><input type="text" value={fl} onChange={(e) => setFl(e.target.value.replace(/[^gimsuy]/g, ""))} /></F></div></div>
      {err && <p className="ft-err">{err}</p>}
      <div style={{ marginTop: ".8rem" }}><F label="Test text"><textarea value={t} onChange={(e) => setT(e.target.value)} /></F></div>
      <p className="ft-muted">{matches.length} match{matches.length === 1 ? "" : "es"}</p>
      <div className="ft-out ft-hl" style={{ whiteSpace: "pre-wrap" }}>{html}</div>
      {matches.length > 0 && <table className="ft-table" style={{ marginTop: ".8rem" }}><thead><tr><th>#</th><th>Match</th><th>Index</th><th>Groups</th></tr></thead><tbody>{matches.slice(0, 50).map((m, i) => <tr key={i}><td>{i + 1}</td><td className="ft-mono">{m[0]}</td><td>{m.index}</td><td className="ft-mono">{m.slice(1).join(", ") || "—"}</td></tr>)}</tbody></table>}
      <div className="ft-row" style={{ marginTop: ".8rem" }}><F label="Replace with ($1 for groups)"><input type="text" value={rep} onChange={(e) => setRep(e.target.value)} /></F></div>
      {re && <pre className="ft-out" style={{ whiteSpace: "pre-wrap", marginTop: ".6rem" }}>{t.replace(re, rep)}</pre>}
    </div>
  );
}

function b64url(s: string) {
  s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  const bin = atob(s); const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
export function JwtDecoder() {
  const [t, setT] = useState("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFzaGEiLCJpYXQiOjE3NjAwMDAwMDAsImV4cCI6MTk5OTk5OTk5OX0.signature");
  let h = "", p = "", err = "", exp = "";
  try {
    const [a, b] = t.trim().split(".");
    h = JSON.stringify(JSON.parse(b64url(a)), null, 2); const po = JSON.parse(b64url(b)); p = JSON.stringify(po, null, 2);
    if (po.exp) { const d = new Date(po.exp * 1000); exp = `${d.toLocaleString("en-IN")} — ${d.getTime() < Date.now() ? "EXPIRED" : "valid (not expired)"}`; }
  } catch { err = "Not a valid JWT (expected header.payload.signature in base64url)."; }
  return (
    <div>
      <F label="JWT token"><textarea value={t} onChange={(e) => setT(e.target.value)} style={{ minHeight: 100 }} /></F>
      {err ? <p className="ft-err">{err}</p> : <>
        {exp && <p className="ft-muted">Expiry: {exp}</p>}
        <div className="ft-grid2" style={{ marginTop: ".6rem" }}>
          <div><b>Header</b><pre className="ft-out ft-mono">{h}</pre></div>
          <div><b>Payload</b><pre className="ft-out ft-mono">{p}</pre><CopyBtn text={p} /></div>
        </div>
        <p className="ft-muted">The signature is not verified — never paste production secrets into any website.</p>
      </>}
    </div>
  );
}

export function TimestampConverter() {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const i = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(i); }, []);
  const [ts, setTs] = useState(String(Math.floor(Date.now() / 1000)));
  const [dt, setDt] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  const v = num(ts); const d = Number.isFinite(v) ? new Date(String(Math.trunc(v)).length > 11 ? v : v * 1000) : null;
  const back = new Date(dt);
  return (
    <div>
      <div className="ft-stats"><Stat label="Current Unix time" value={String(now)} /></div>
      <div className="ft-grid2" style={{ marginTop: "1rem" }}>
        <div><F label="Unix timestamp (seconds or ms)"><input type="text" value={ts} onChange={(e) => setTs(e.target.value)} /></F>
          {d && !isNaN(+d) ? <table className="ft-table" style={{ marginTop: ".6rem" }}><tbody>
            <tr><td>Local</td><td>{d.toLocaleString()}</td></tr><tr><td>IST</td><td>{d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td></tr><tr><td>UTC / ISO</td><td className="ft-mono">{d.toISOString()}</td></tr></tbody></table> : <p className="ft-err">Invalid timestamp</p>}</div>
        <div><F label="Date & time (local)"><input type="datetime-local" value={dt} onChange={(e) => setDt(e.target.value)} /></F>
          {!isNaN(+back) && <table className="ft-table" style={{ marginTop: ".6rem" }}><tbody><tr><td>Seconds</td><td className="ft-mono">{Math.floor(+back / 1000)}</td></tr><tr><td>Milliseconds</td><td className="ft-mono">{+back}</td></tr></tbody></table>}</div>
      </div>
    </div>
  );
}

function parseCsv(text: string, delim: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === delim) { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ""));
}
const csvCell = (v: unknown, d: string) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /["\n\r]/.test(s) || s.includes(d) ? `"${s.replace(/"/g, '""')}"` : s; };
export function CsvJson() {
  const [mode, setMode] = useState<"c2j" | "j2c">("c2j");
  const [d, setD] = useState(",");
  const [t, setT] = useState("name,city,amount\nAsha,Chennai,1200\nRavi,\"Madurai, TN\",850");
  let out = "", err = "";
  try {
    if (mode === "c2j") { const r = parseCsv(t, d); const [h, ...b] = r; out = JSON.stringify(b.map((x) => Object.fromEntries(h.map((k, i) => [k, x[i] ?? ""]))), null, 2); }
    else { const a = JSON.parse(t); const arr = Array.isArray(a) ? a : [a]; const keys = Array.from(new Set(arr.flatMap((o) => Object.keys(o ?? {})))); out = [keys.join(d), ...arr.map((o) => keys.map((k) => csvCell(o?.[k], d)).join(d))].join("\n"); }
  } catch (e) { err = (e as Error).message; }
  return (
    <div>
      <div className="ft-row" style={{ marginBottom: ".8rem" }}>
        <div className="ft-tabs" style={{ margin: 0 }}><button type="button" className="ft-chip" aria-pressed={mode === "c2j"} onClick={() => setMode("c2j")}>CSV → JSON</button><button type="button" className="ft-chip" aria-pressed={mode === "j2c"} onClick={() => { setMode("j2c"); if (!err && mode === "c2j") setT(out); }}>JSON → CSV</button></div>
        <div style={{ flex: "0 0 160px" }}><F label="Delimiter"><select value={d} onChange={(e) => setD(e.target.value)}><option value=",">Comma</option><option value=";">Semicolon</option><option value={"\t"}>Tab</option><option value="|">Pipe</option></select></F></div>
      </div>
      <div className="ft-grid2">
        <F label={mode === "c2j" ? "CSV" : "JSON (array of objects)"}><textarea value={t} onChange={(e) => setT(e.target.value)} /></F>
        <F label={mode === "c2j" ? "JSON" : "CSV"}><textarea readOnly value={err ? "" : out} /></F>
      </div>
      {err && <p className="ft-err">{err}</p>}
      <div className="ft-row" style={{ marginTop: ".6rem" }}><CopyBtn text={err ? "" : out} /><DownloadBtn text={err ? "" : out} name={mode === "c2j" ? "data.json" : "data.csv"} mime={mode === "c2j" ? "application/json" : "text/csv"} /></div>
    </div>
  );
}

function esc(s: string) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function inline(s: string) {
  return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, a, h) => /^(https?:|mailto:|\/|#)/.test(h) ? `<a href="${h}">${a}</a>` : a).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/~~([^~]+)~~/g, "<del>$1</del>");
}
export function mdToHtml(md: string) {
  const L = md.replace(/\r/g, "").split("\n"); const out: string[] = []; let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) { const buf: string[] = []; i++; while (i < L.length && !/^```/.test(L[i])) buf.push(esc(L[i++])); i++; out.push(`<pre><code>${buf.join("\n")}</code></pre>`); continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(l); if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); i++; continue; }
    if (/^(-{3,}|\*{3,})$/.test(l.trim())) { out.push("<hr>"); i++; continue; }
    if (/^>\s?/.test(l)) { const b: string[] = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(inline(L[i++].replace(/^>\s?/, ""))); out.push(`<blockquote><p>${b.join(" ")}</p></blockquote>`); continue; }
    if (/^\s*([-*+]|\d+\.)\s+/.test(l)) { const ol = /^\s*\d+\./.test(l); const b: string[] = []; while (i < L.length && /^\s*([-*+]|\d+\.)\s+/.test(L[i])) b.push(`<li>${inline(L[i++].replace(/^\s*([-*+]|\d+\.)\s+/, ""))}</li>`); out.push(`<${ol ? "ol" : "ul"}>${b.join("")}</${ol ? "ol" : "ul"}>`); continue; }
    if (!l.trim()) { i++; continue; }
    const p: string[] = []; while (i < L.length && L[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+\.)\s)/.test(L[i])) p.push(inline(L[i++])); out.push(`<p>${p.join("<br>")}</p>`);
  }
  return out.join("\n");
}
export function MarkdownToHtml() {
  const [t, setT] = useState("# Weekly update\n\nWe shipped **20 new tools** and a faster *mobile* layout.\n\n- Private by default\n- No sign-up\n\n> Built in Tamil Nadu.\n\n[Visit Ebenezer](https://ebenezerdigital.com)");
  const html = mdToHtml(t);
  return (
    <div>
      <div className="ft-grid2">
        <F label="Markdown"><textarea value={t} onChange={(e) => setT(e.target.value)} style={{ minHeight: 260 }} /></F>
        <div><b>Preview</b><div className="ft-out ft-md" dangerouslySetInnerHTML={{ __html: html }} /></div>
      </div>
      <b style={{ display: "block", marginTop: "1rem" }}>HTML</b>
      <pre className="ft-out ft-mono" style={{ whiteSpace: "pre-wrap" }}>{html}</pre>
      <div className="ft-row"><CopyBtn text={html} label="Copy HTML" /><DownloadBtn text={html} name="document.html" mime="text/html" /></div>
    </div>
  );
}

function lum(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); if (!m) return NaN;
  const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrastRatio(a: string, b: string) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
export function ContrastChecker() {
  const [fg, setFg] = useState("#1f2937"), [bg, setBg] = useState("#f5f1e8");
  const r = contrastRatio(fg, bg);
  const pass = (t: number) => (r >= t ? "Pass" : "Fail");
  return (
    <div>
      <div className="ft-row">
        <F label="Text colour"><div className="ft-row"><input type="color" value={/^#[0-9a-f]{6}$/i.test(fg) ? fg : "#000000"} onChange={(e) => setFg(e.target.value)} style={{ width: 52, height: 44 }} /><input type="text" value={fg} onChange={(e) => setFg(e.target.value)} style={{ flex: 1 }} /></div></F>
        <F label="Background"><div className="ft-row"><input type="color" value={/^#[0-9a-f]{6}$/i.test(bg) ? bg : "#ffffff"} onChange={(e) => setBg(e.target.value)} style={{ width: 52, height: 44 }} /><input type="text" value={bg} onChange={(e) => setBg(e.target.value)} style={{ flex: 1 }} /></div></F>
        <button type="button" className="ft-btn" onClick={() => { setFg(bg); setBg(fg); }}>Swap</button>
      </div>
      <div style={{ background: bg, color: fg, borderRadius: 12, padding: "1.4rem", margin: "1rem 0", border: "1px solid var(--line)" }}>
        <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>Large heading text</div><p style={{ margin: ".4rem 0 0" }}>Body text at normal size should stay easy to read for everyone.</p>
      </div>
      <div className="ft-stats"><Stat label="Contrast ratio" value={Number.isFinite(r) ? `${r.toFixed(2)} : 1` : "—"} /><Stat label="AA normal (4.5)" value={pass(4.5)} /><Stat label="AA large (3)" value={pass(3)} /><Stat label="AAA normal (7)" value={pass(7)} /></div>
    </div>
  );
}

/* ---------- Calculators ---------- */
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function two(n: number) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : ""); }
function three(n: number) { return (n >= 100 ? ONES[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " : "") : "") + two(n % 100); }
export function toIndianWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = []; const cr = Math.floor(n / 1e7); n %= 1e7;
  if (cr) parts.push((cr >= 1000 ? toIndianWords(cr) : three(cr)) + " Crore");
  const l = Math.floor(n / 1e5); n %= 1e5; if (l) parts.push(two(l) + " Lakh");
  const t = Math.floor(n / 1000); n %= 1000; if (t) parts.push(two(t) + " Thousand");
  if (n) parts.push(three(n));
  return parts.join(" ");
}
function toIntlWords(n: number): string {
  if (n === 0) return "Zero";
  const sc = ["", " Thousand", " Million", " Billion", " Trillion"]; const p: string[] = []; let i = 0;
  while (n > 0 && i < sc.length) { const c = n % 1000; if (c) p.unshift(three(c) + sc[i]); n = Math.floor(n / 1000); i++; }
  return p.join(" ");
}
export function NumberToWords() {
  const [v, setV] = useState("125450.75"), [sys, setSys] = useState("in");
  const x = num(v); const ok = Number.isFinite(x) && x >= 0 && x < 1e15;
  const cents = Math.round(x * 100), r = Math.floor(cents / 100), p = cents % 100;
  const words = ok ? (sys === "in" ? toIndianWords(r) : toIntlWords(r)) : "";
  const cheque = ok ? `Rupees ${toIndianWords(r)}${p ? ` and ${two(p)} Paise` : ""} Only` : "";
  return (
    <div>
      <div className="ft-row"><F label="Number / amount"><input type="text" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></F>
        <F label="System"><select value={sys} onChange={(e) => setSys(e.target.value)}><option value="in">Indian (lakh, crore)</option><option value="intl">International (million)</option></select></F></div>
      {!ok ? <p className="ft-err">Enter a positive number below 1,000 trillion.</p> : <>
        <p className="ft-muted" style={{ marginTop: "1rem" }}>In words</p><div className="ft-out" style={{ fontSize: "1.1rem" }}>{words}</div><CopyBtn text={words} />
        <p className="ft-muted" style={{ marginTop: "1rem" }}>Cheque / invoice format</p><div className="ft-out" style={{ fontSize: "1.1rem" }}>{cheque}</div><CopyBtn text={cheque} />
        <p className="ft-muted">Formatted: {r.toLocaleString(sys === "in" ? "en-IN" : "en-US")}{p ? `.${String(p).padStart(2, "0")}` : ""}</p>
      </>}
    </div>
  );
}

export function DiscountCalculator() {
  const [price, setPrice] = useState("2499"), [d1, setD1] = useState("20"), [d2, setD2] = useState(""), [tax, setTax] = useState("");
  const p = num(price), a = num(d1) || 0, b = num(d2) || 0, t = num(tax) || 0;
  const after = p * (1 - a / 100) * (1 - b / 100); const final = after * (1 + t / 100);
  return (
    <div>
      <div className="ft-row"><F label="Original price (₹)"><input type="number" value={price} onChange={(e) => setPrice(e.target.value)} /></F><F label="Discount %"><input type="number" value={d1} onChange={(e) => setD1(e.target.value)} /></F><F label="Extra discount % (optional)"><input type="number" value={d2} onChange={(e) => setD2(e.target.value)} /></F><F label="GST / tax % (optional)"><input type="number" value={tax} onChange={(e) => setTax(e.target.value)} /></F></div>
      <div className="ft-stats" style={{ marginTop: "1rem" }}><Stat label="You pay" value={inr(final)} /><Stat label="You save" value={inr(p - after)} /><Stat label="Effective discount" value={Number.isFinite(p) && p ? `${n2((1 - after / p) * 100)}%` : "—"} />{t ? <Stat label="Tax added" value={inr(final - after)} /> : null}</div>
    </div>
  );
}

export function InterestCalculator() {
  const [pr, setPr] = useState("100000"), [rate, setRate] = useState("8"), [yrs, setYrs] = useState("5"), [freq, setFreq] = useState("4");
  const P = num(pr), r = num(rate) / 100, t = num(yrs), n = +freq;
  const si = P * r * t, ci = P * Math.pow(1 + r / n, n * t) - P;
  const rows = Array.from({ length: Math.min(Math.ceil(t) || 0, 40) }, (_, i) => { const y = Math.min(i + 1, t); return { y, s: P + P * r * y, c: P * Math.pow(1 + r / n, n * y) }; });
  return (
    <div>
      <div className="ft-row"><F label="Principal (₹)"><input type="number" value={pr} onChange={(e) => setPr(e.target.value)} /></F><F label="Annual rate %"><input type="number" value={rate} onChange={(e) => setRate(e.target.value)} /></F><F label="Years"><input type="number" value={yrs} onChange={(e) => setYrs(e.target.value)} /></F><F label="Compounding"><select value={freq} onChange={(e) => setFreq(e.target.value)}><option value="1">Yearly</option><option value="2">Half-yearly</option><option value="4">Quarterly</option><option value="12">Monthly</option><option value="365">Daily</option></select></F></div>
      <div className="ft-stats" style={{ marginTop: "1rem" }}><Stat label="Simple interest" value={inr(si)} /><Stat label="Total (simple)" value={inr(P + si)} /><Stat label="Compound interest" value={inr(ci)} /><Stat label="Total (compound)" value={inr(P + ci)} /></div>
      {rows.length > 0 && <table className="ft-table" style={{ marginTop: "1rem" }}><thead><tr><th>Year</th><th>Simple</th><th>Compound</th></tr></thead><tbody>{rows.map((x) => <tr key={x.y}><td>{n2(x.y)}</td><td>{inr(x.s)}</td><td>{inr(x.c)}</td></tr>)}</tbody></table>}
    </div>
  );
}

export function FdRdCalculator() {
  const [mode, setMode] = useState<"fd" | "rd">("fd");
  const [amt, setAmt] = useState("100000"), [rate, setRate] = useState("7.1"), [months, setMonths] = useState("24");
  const A = num(amt), r = num(rate) / 100, m = num(months);
  let invested = 0, maturity = 0;
  if (mode === "fd") { invested = A; maturity = A * Math.pow(1 + r / 4, (4 * m) / 12); }
  else { invested = A * m; for (let k = 1; k <= m; k++) maturity += A * Math.pow(1 + r / 4, (4 * k) / 12); }
  return (
    <div>
      <div className="ft-tabs"><button type="button" className="ft-chip" aria-pressed={mode === "fd"} onClick={() => setMode("fd")}>Fixed deposit</button><button type="button" className="ft-chip" aria-pressed={mode === "rd"} onClick={() => { setMode("rd"); setAmt("5000"); }}>Recurring deposit</button></div>
      <div className="ft-row"><F label={mode === "fd" ? "Deposit amount (₹)" : "Monthly instalment (₹)"}><input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} /></F><F label="Interest rate % p.a."><input type="number" value={rate} onChange={(e) => setRate(e.target.value)} /></F><F label="Tenure (months)"><input type="number" value={months} onChange={(e) => setMonths(e.target.value)} /></F></div>
      <div className="ft-stats" style={{ marginTop: "1rem" }}><Stat label="Invested" value={inr(invested)} /><Stat label="Interest earned" value={inr(maturity - invested)} /><Stat label="Maturity value" value={inr(maturity)} /></div>
      <p className="ft-muted">Uses quarterly compounding, the convention most Indian banks follow. Actual bank figures may differ slightly; TDS is not deducted.</p>
    </div>
  );
}

export function newRegimeTax(taxable: number) {
  const slabs: [number, number][] = [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]];
  let tax = 0, prev = 0;
  for (const [cap, rt] of slabs) { if (taxable > prev) tax += (Math.min(taxable, cap) - prev) * rt; prev = cap; }
  if (taxable <= 1200000) tax = 0; else tax = Math.min(tax, taxable - 1200000);
  return tax;
}
export function oldRegimeTax(taxable: number, age: number) {
  const exempt = age >= 80 ? 500000 : age >= 60 ? 300000 : 250000;
  let tax = 0;
  if (taxable > exempt) tax += (Math.min(taxable, 500000) - exempt) * 0.05;
  if (taxable > 500000) tax += (Math.min(taxable, 1000000) - 500000) * 0.2;
  if (taxable > 1000000) tax += (taxable - 1000000) * 0.3;
  if (taxable <= 500000) tax = 0;
  return Math.max(0, tax);
}
export function IncomeTaxCalculator() {
  const [inc, setInc] = useState("1500000"), [sal, setSal] = useState(true), [ded, setDed] = useState("150000"), [age, setAge] = useState("30");
  const I = num(inc) || 0, D = num(ded) || 0;
  const tNew = Math.max(0, I - (sal ? 75000 : 0)), tOld = Math.max(0, I - (sal ? 50000 : 0) - D);
  const nT = newRegimeTax(tNew) * 1.04, oT = oldRegimeTax(tOld, num(age) || 30) * 1.04;
  return (
    <div>
      <div className="ft-row"><F label="Annual income (₹)"><input type="number" value={inc} onChange={(e) => setInc(e.target.value)} /></F><F label="Old-regime deductions (80C, 80D, HRA…)"><input type="number" value={ded} onChange={(e) => setDed(e.target.value)} /></F><F label="Age"><input type="number" value={age} onChange={(e) => setAge(e.target.value)} /></F></div>
      <label className="ft-check" style={{ marginTop: ".6rem" }}><input type="checkbox" checked={sal} onChange={(e) => setSal(e.target.checked)} /> Salaried / pensioner (standard deduction)</label>
      <table className="ft-table" style={{ marginTop: "1rem" }}><thead><tr><th></th><th>New regime</th><th>Old regime</th></tr></thead><tbody>
        <tr><td>Taxable income</td><td>{inr(tNew)}</td><td>{inr(tOld)}</td></tr>
        <tr><td>Tax incl. 4% cess</td><td><b>{inr(nT)}</b></td><td><b>{inr(oT)}</b></td></tr>
        <tr><td>Monthly take-home (approx.)</td><td>{inr((I - nT) / 12)}</td><td>{inr((I - oT) / 12)}</td></tr></tbody></table>
      <p className="ft-ok" style={{ marginTop: ".8rem" }}>{nT === oT ? "Both regimes cost the same." : `${nT < oT ? "New" : "Old"} regime saves you ${inr(Math.abs(nT - oT))}.`}</p>
      <p className="ft-muted">FY 2025-26 (AY 2026-27) slabs with Section 87A rebate and marginal relief. Surcharge above ₹50 lakh is not included. An estimate, not tax advice.</p>
    </div>
  );
}

export function MarginCalculator() {
  const [cost, setCost] = useState("800"), [price, setPrice] = useState("1200"), [target, setTarget] = useState("30");
  const c = num(cost), p = num(price), t = num(target);
  return (
    <div>
      <div className="ft-row"><F label="Cost price (₹)"><input type="number" value={cost} onChange={(e) => setCost(e.target.value)} /></F><F label="Selling price (₹)"><input type="number" value={price} onChange={(e) => setPrice(e.target.value)} /></F></div>
      <div className="ft-stats" style={{ marginTop: "1rem" }}><Stat label="Profit" value={inr(p - c)} /><Stat label="Margin" value={p ? `${n2(((p - c) / p) * 100)}%` : "—"} /><Stat label="Markup" value={c ? `${n2(((p - c) / c) * 100)}%` : "—"} /></div>
      <div className="ft-row" style={{ marginTop: "1.2rem" }}><F label="Target margin %"><input type="number" value={target} onChange={(e) => setTarget(e.target.value)} /></F></div>
      <p style={{ marginTop: ".6rem" }}>To earn a <b>{n2(t)}%</b> margin, sell at <b>{t < 100 ? inr(c / (1 - t / 100)) : "—"}</b> (markup {t < 100 ? `${n2((t / (100 - t)) * 100)}%` : "—"}).</p>
    </div>
  );
}

/** Add months without overflowing: 31 Jan + 1 month = 28/29 Feb (not 3 Mar). */
export function addMonthsClamped(d: Date, k: number) {
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + k);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}
export function DateCalculator() {
  const today = localISODate();
  const [a, setA] = useState(today), [b, setB] = useState(() => localISODate(new Date(Date.now() + 90 * 864e5))), [inc, setInc] = useState(false);
  const [base, setBase] = useState(today), [add, setAdd] = useState("45"), [unit, setUnit] = useState("d");
  const da = new Date(a + "T00:00:00"), db = new Date(b + "T00:00:00");
  const days = Math.round((+db - +da) / 864e5) + (inc ? Math.sign(+db - +da || 1) : 0);
  let wd = 0; if (Math.abs(days) < 40000) { const s = da < db ? da : db, e = da < db ? db : da; for (let d = new Date(s); d < e || (inc && +d === +e); d.setDate(d.getDate() + 1)) { const w = d.getDay(); if (w && w !== 6) wd++; } }
  const r = new Date(base + "T00:00:00"); const k = Math.trunc(num(add) || 0);
  if (unit === "d") r.setDate(r.getDate() + k); else if (unit === "w") r.setDate(r.getDate() + 7 * k); else addMonthsClamped(r, unit === "m" ? k : 12 * k);
  return (
    <div>
      <h3 className="ft-h3">Days between two dates</h3>
      <div className="ft-row"><F label="Start"><input type="date" value={a} onChange={(e) => setA(e.target.value)} /></F><F label="End"><input type="date" value={b} onChange={(e) => setB(e.target.value)} /></F></div>
      <label className="ft-check" style={{ marginTop: ".5rem" }}><input type="checkbox" checked={inc} onChange={(e) => setInc(e.target.checked)} /> Include end date</label>
      <div className="ft-stats" style={{ marginTop: ".8rem" }}><Stat label="Days" value={Number.isFinite(days) ? days.toLocaleString("en-IN") : "—"} /><Stat label="Weeks" value={n2(days / 7)} /><Stat label="Working days (Mon–Fri)" value={wd.toLocaleString("en-IN")} /></div>
      <h3 className="ft-h3" style={{ marginTop: "1.6rem" }}>Add or subtract time</h3>
      <div className="ft-row"><F label="From"><input type="date" value={base} onChange={(e) => setBase(e.target.value)} /></F><F label="Amount (negative to subtract)"><input type="number" value={add} onChange={(e) => setAdd(e.target.value)} /></F><F label="Unit"><select value={unit} onChange={(e) => setUnit(e.target.value)}><option value="d">Days</option><option value="w">Weeks</option><option value="m">Months</option><option value="y">Years</option></select></F></div>
      <div className="ft-out" style={{ marginTop: ".6rem", fontSize: "1.15rem" }}>{isNaN(+r) ? "—" : r.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
    </div>
  );
}

export function BillSplitter() {
  const [bill, setBill] = useState("2840"), [tip, setTip] = useState("10"), [ppl, setPpl] = useState("4"), [round, setRound] = useState(true);
  const B = num(bill) || 0, T = B * ((num(tip) || 0) / 100), N = Math.max(1, Math.floor(num(ppl) || 1));
  const each = (B + T) / N; const shown = round ? Math.ceil(each) : each;
  return (
    <div>
      <div className="ft-row"><F label="Bill amount (₹)"><input type="number" value={bill} onChange={(e) => setBill(e.target.value)} /></F><F label="Tip / service %"><input type="number" value={tip} onChange={(e) => setTip(e.target.value)} /></F><F label="People"><input type="number" min={1} value={ppl} onChange={(e) => setPpl(e.target.value)} /></F></div>
      <div className="ft-chips">{[0, 5, 10, 15, 20].map((p) => <button key={p} type="button" className="ft-chip" aria-pressed={num(tip) === p} onClick={() => setTip(String(p))}>{p}%</button>)}</div>
      <label className="ft-check"><input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} /> Round up per person</label>
      <div className="ft-stats" style={{ marginTop: ".8rem" }}><Stat label="Tip" value={inr(T)} /><Stat label="Total" value={inr(B + T)} /><Stat label="Each person pays" value={round ? inr(shown) : `₹${n2(shown)}`} /></div>
    </div>
  );
}

/* ---------- Generators ---------- */
export function WhatsappLink() {
  const [ph, setPh] = useState("919876543210"), [msg, setMsg] = useState("Hi! I'd like to know more about your services.");
  const digits = ph.replace(/\D/g, "");
  const link = digits.length >= 10 ? `https://wa.me/${digits}${msg ? `?text=${encodeURIComponent(msg)}` : ""}` : "";
  return (
    <div>
      <div className="ft-row"><F label="Phone with country code (e.g. 91 for India)"><input type="tel" value={ph} onChange={(e) => setPh(e.target.value)} /></F></div>
      <div style={{ marginTop: ".8rem" }}><F label="Pre-filled message (optional)"><textarea className="ft-prose" value={msg} onChange={(e) => setMsg(e.target.value)} style={{ minHeight: 100 }} /></F></div>
      {link ? <><div className="ft-out ft-mono" style={{ marginTop: ".8rem" }}>{link}</div>
        <div className="ft-row" style={{ marginTop: ".6rem" }}><CopyBtn text={link} label="Copy link" /><a className="ft-btn sm primary" href={link} target="_blank" rel="noopener">Test in WhatsApp ↗</a><CopyBtn text={`<a href="${link}">Chat on WhatsApp</a>`} label="Copy HTML button" /></div></>
        : <p className="ft-err">Enter at least 10 digits including the country code.</p>}
    </div>
  );
}

type QRF = { (t: number, e: string): { addData(s: string): void; make(): void; createDataURL(c: number, m: number): string }; stringToBytes: unknown; stringToBytesFuncs: Record<string, unknown> };
export function UpiQr() {
  const [vpa, setVpa] = useState(""), [name, setName] = useState(""), [amt, setAmt] = useState(""), [note, setNote] = useState("");
  const [lib, setLib] = useState<QRF | null>(null), [err, setErr] = useState("");
  useEffect(() => { loadScript("qrcode-generator.js").then(() => { const q = (window as unknown as { qrcode: QRF }).qrcode; q.stringToBytes = q.stringToBytesFuncs["UTF-8"]; setLib(() => q); }).catch((e) => setErr(e.message)); }, []);
  const valid = /^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9.]{1,64}$/.test(vpa.trim());
  const uri = valid ? (() => { const p = new URLSearchParams({ pa: vpa.trim(), pn: name.trim() || vpa.trim(), cu: "INR" }); if (num(amt) > 0) p.set("am", num(amt).toFixed(2)); if (note) p.set("tn", note); return `upi://pay?${p.toString().replace(/\+/g, "%20").replace(/%40/g, "@")}`; })() : "";
  const src = useMemo(() => { if (!lib || !uri) return ""; const q = lib(0, "M"); q.addData(uri); q.make(); return q.createDataURL(8, 16); }, [lib, uri]);
  const save = async () => { const c = document.createElement("canvas"); const img = new Image(); img.src = src; await img.decode(); c.width = img.width; c.height = img.height + 90; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0); x.fillStyle = "#111"; x.font = "bold 26px sans-serif"; x.textAlign = "center"; x.fillText(name || vpa, c.width / 2, img.height + 30); x.font = "20px sans-serif"; x.fillText(`${vpa}${num(amt) > 0 ? "  ·  ₹" + num(amt).toFixed(2) : ""}`, c.width / 2, img.height + 64); c.toBlob((b) => b && downloadBlob(b, "upi-qr.png")); };
  return (
    <div className="ft-grid2">
      <div>
        <F label="UPI ID (VPA)"><input type="text" placeholder="yourname@okhdfcbank" value={vpa} onChange={(e) => setVpa(e.target.value)} /></F>
        <div style={{ height: ".6rem" }} /><F label="Payee / shop name"><input type="text" value={name} onChange={(e) => setName(e.target.value)} /></F>
        <div style={{ height: ".6rem" }} /><F label="Fixed amount ₹ (optional)"><input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} /></F>
        <div style={{ height: ".6rem" }} /><F label="Note (optional)"><input type="text" maxLength={50} value={note} onChange={(e) => setNote(e.target.value)} /></F>
        {err && <p className="ft-err">{err}</p>}
      </div>
      <div style={{ textAlign: "center" }}>
        {src ? <><img src={src} alt="UPI payment QR code" style={{ width: "100%", maxWidth: 280, background: "#fff", borderRadius: 12 }} /><div className="ft-row" style={{ justifyContent: "center", marginTop: ".6rem" }}><button type="button" className="ft-btn primary" onClick={save}>Download PNG</button><CopyBtn text={uri} label="Copy UPI link" /></div></>
          : <div className="ft-out ft-muted" style={{ minHeight: 220, display: "grid", placeItems: "center" }}>{vpa ? "Check the UPI ID format (name@bank)" : "Enter your UPI ID to create a QR"}</div>}
        <p className="ft-muted">Scan with GPay, PhonePe, Paytm or any UPI app. Always test with ₹1 before printing.</p>
      </div>
    </div>
  );
}

export function RandomPicker() {
  const [mode, setMode] = useState<"num" | "list">("num");
  const [min, setMin] = useState("1"), [max, setMax] = useState("100"), [count, setCount] = useState("1"), [uniq, setUniq] = useState(true);
  const [list, setList] = useState("Asha\nRavi\nPriya\nJohn\nFatima\nKarthik");
  const [res, setRes] = useState<string[]>([]);
  const rnd = randInt; // unbiased (rejection sampling)
  const go = () => {
    const k = Math.max(1, Math.min(1000, Math.floor(num(count) || 1)));
    if (mode === "num") { const lo = Math.ceil(num(min)), hi = Math.floor(num(max)); if (!(hi >= lo)) return setRes(["Max must be ≥ min"]); const span = hi - lo + 1; const out = new Set<number>(); const arr: number[] = []; while (arr.length < k && (!uniq || out.size < span)) { const v = lo + rnd(span); if (uniq && out.has(v)) continue; out.add(v); arr.push(v); } setRes(arr.map(String)); }
    else { const items = list.split("\n").map((s) => s.trim()).filter(Boolean); const pool = [...items]; const out: string[] = []; while (out.length < k && pool.length) { const i = rnd(pool.length); out.push(uniq ? pool.splice(i, 1)[0] : pool[i]); } setRes(out); }
  };
  return (
    <div>
      <div className="ft-tabs"><button type="button" className="ft-chip" aria-pressed={mode === "num"} onClick={() => setMode("num")}>Random number</button><button type="button" className="ft-chip" aria-pressed={mode === "list"} onClick={() => setMode("list")}>Pick from a list</button></div>
      {mode === "num" ? <div className="ft-row"><F label="Min"><input type="number" value={min} onChange={(e) => setMin(e.target.value)} /></F><F label="Max"><input type="number" value={max} onChange={(e) => setMax(e.target.value)} /></F><F label="How many"><input type="number" value={count} onChange={(e) => setCount(e.target.value)} /></F></div>
        : <div className="ft-row"><F label="Names / entries (one per line)"><textarea className="ft-prose" value={list} onChange={(e) => setList(e.target.value)} /></F><div style={{ flex: "0 0 140px" }}><F label="Winners"><input type="number" value={count} onChange={(e) => setCount(e.target.value)} /></F></div></div>}
      <label className="ft-check" style={{ marginTop: ".5rem" }}><input type="checkbox" checked={uniq} onChange={(e) => setUniq(e.target.checked)} /> No repeats</label>
      <div style={{ marginTop: ".8rem" }}><button type="button" className="ft-btn primary" onClick={go}>Pick now</button></div>
      {res.length > 0 && <><div className="ft-out" style={{ marginTop: ".8rem", fontSize: res.length === 1 ? "2.4rem" : "1.1rem", fontWeight: 700, textAlign: "center" }}>{res.join(", ")}</div><CopyBtn text={res.join("\n")} /></>}
      <p className="ft-muted">Uses the browser&apos;s cryptographic random generator — fair for giveaways and lucky draws.</p>
    </div>
  );
}

export function Stopwatch() {
  const [mode, setMode] = useState<"sw" | "cd">("sw");
  const [run, setRun] = useState(false), [el, setEl] = useState(0), [laps, setLaps] = useState<number[]>([]);
  const [mins, setMins] = useState("5"), [left, setLeft] = useState(300000);
  const start = useRef(0), base = useRef(0);
  useEffect(() => {
    if (!run) return;
    start.current = performance.now();
    const id = setInterval(() => {
      const d = performance.now() - start.current;
      if (mode === "sw") setEl(base.current + d);
      else { const l = base.current - d; if (l <= 0) { setLeft(0); setRun(false); try { new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play(); } catch {} if (navigator.vibrate) navigator.vibrate([300, 100, 300]); document.title = "⏰ Time's up"; } else setLeft(l); }
    }, 50);
    return () => clearInterval(id);
  }, [run, mode]);
  const fmt = (ms: number) => { const t = Math.max(0, ms); const h = Math.floor(t / 3.6e6), m = Math.floor((t % 3.6e6) / 6e4), s = Math.floor((t % 6e4) / 1000), cs = Math.floor((t % 1000) / 10); return `${h ? h + ":" : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`; };
  const toggle = () => { if (run) { const d = performance.now() - start.current; base.current = mode === "sw" ? base.current + d : base.current - d; setRun(false); } else { base.current = mode === "sw" ? el : left; setRun(true); } };
  const reset = () => { setRun(false); setEl(0); setLaps([]); setLeft((num(mins) || 0) * 60000); };
  return (
    <div style={{ textAlign: "center" }}>
      <div className="ft-tabs" style={{ justifyContent: "center" }}><button type="button" className="ft-chip" aria-pressed={mode === "sw"} onClick={() => { setRun(false); setMode("sw"); }}>Stopwatch</button><button type="button" className="ft-chip" aria-pressed={mode === "cd"} onClick={() => { setRun(false); setMode("cd"); setLeft((num(mins) || 0) * 60000); }}>Countdown timer</button></div>
      {mode === "cd" && !run && <div className="ft-row" style={{ justifyContent: "center" }}><div style={{ maxWidth: 200 }}><F label="Minutes"><input type="number" value={mins} onChange={(e) => { setMins(e.target.value); setLeft((num(e.target.value) || 0) * 60000); }} /></F></div></div>}
      <div className="ft-clock" aria-live="off">{fmt(mode === "sw" ? el : left)}</div>
      <div className="ft-row" style={{ justifyContent: "center" }}><button type="button" className="ft-btn primary" onClick={toggle}>{run ? "Pause" : "Start"}</button>{mode === "sw" && <button type="button" className="ft-btn" disabled={!run} onClick={() => setLaps([el, ...laps])}>Lap</button>}<button type="button" className="ft-btn" onClick={reset}>Reset</button></div>
      {laps.length > 0 && <ol className="ft-list" style={{ maxWidth: 360, margin: "1rem auto 0" }}>{laps.map((l, i) => <li key={i}><span className="grow">Lap {laps.length - i}</span><span className="ft-mono">{fmt(l)}</span></li>)}</ol>}
    </div>
  );
}

/* ---------- Image / PDF ---------- */
export function ImageToBase64() {
  const [d, setD] = useState(""), [name, setName] = useState(""), [size, setSize] = useState(0);
  return (
    <div>
      <FileDrop accept="image/*" onFiles={(f) => { const r = new FileReader(); r.onload = () => { setD(String(r.result)); setName(f[0].name); setSize(f[0].size); }; r.readAsDataURL(f[0]); }} />
      {d && <div style={{ marginTop: "1rem" }}>
        <div className="ft-row"><img src={d} alt={name} style={{ maxWidth: 140, maxHeight: 140, borderRadius: 8, border: "1px solid var(--line)" }} /><p className="ft-muted grow">{name} · {(size / 1024).toFixed(1)} KB → {(d.length / 1024).toFixed(1)} KB as Base64 (+33%)</p></div>
        <F label="Data URI"><textarea readOnly value={d} style={{ minHeight: 120 }} /></F>
        <div className="ft-row" style={{ marginTop: ".6rem" }}><CopyBtn text={d} label="Copy data URI" /><CopyBtn text={d.split(",")[1] || ""} label="Copy Base64 only" /><CopyBtn text={`<img src="${d}" alt="">`} label="Copy <img> tag" /><CopyBtn text={`background-image:url("${d}");`} label="Copy CSS" /></div>
      </div>}
    </div>
  );
}

export function ImageToPdf() {
  const [files, setFiles] = useState<{ f: File; u: string }[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [size, setSize] = useState("a4"), [margin, setMargin] = useState("24");
  const move = (i: number, d: number) => { const a = [...files]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setFiles(a); };
  const make = async () => {
    setBusy(true); setErr("");
    try {
      await loadScript("pdf-lib.min.js"); const PDFLib = (window as any).PDFLib; const doc = await PDFLib.PDFDocument.create(); const M = num(margin) || 0;
      for (const { f, u } of files) {
        const img = new Image(); img.src = u; await img.decode();
        const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
        const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.9));
        const emb = await doc.embedJpg(await blob.arrayBuffer());
        let pw = emb.width, ph = emb.height;
        if (size === "a4") { [pw, ph] = emb.width > emb.height ? [841.89, 595.28] : [595.28, 841.89]; } else if (size === "letter") { [pw, ph] = emb.width > emb.height ? [792, 612] : [612, 792]; }
        const page = doc.addPage([pw, ph]); const sc = size === "fit" ? 1 : Math.min((pw - 2 * M) / emb.width, (ph - 2 * M) / emb.height);
        const w = emb.width * sc, h = emb.height * sc; page.drawImage(emb, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h }); void f;
      }
      downloadBlob(new Blob([await doc.save()], { type: "application/pdf" }), "images.pdf");
    } catch (e) { setErr((e as Error).message || "Could not create PDF"); } finally { setBusy(false); }
  };
  return (
    <div>
      <FileDrop accept="image/*" multiple onFiles={(f) => setFiles([...files, ...f.map((x) => ({ f: x, u: URL.createObjectURL(x) }))])}>Choose photos or scans (JPG, PNG, WebP)</FileDrop>
      {files.length > 0 && <>
        <ul className="ft-list">{files.map((x, i) => <li key={x.u}><img src={x.u} alt="" /><span className="grow">{i + 1}. {x.f.name}</span><button type="button" className="ft-btn sm" onClick={() => move(i, -1)} aria-label="Move up">↑</button><button type="button" className="ft-btn sm" onClick={() => move(i, 1)} aria-label="Move down">↓</button><button type="button" className="ft-btn sm" onClick={() => setFiles(files.filter((_, k) => k !== i))} aria-label="Remove">✕</button></li>)}</ul>
        <div className="ft-row" style={{ marginTop: ".8rem" }}><F label="Page size"><select value={size} onChange={(e) => setSize(e.target.value)}><option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Same as image</option></select></F><F label="Margin (pt)"><input type="number" value={margin} onChange={(e) => setMargin(e.target.value)} disabled={size === "fit"} /></F>
          <button type="button" className="ft-btn primary" disabled={busy} onClick={make}>{busy ? "Creating…" : `Create PDF (${files.length} page${files.length > 1 ? "s" : ""})`}</button></div>
      </>}
      {err && <p className="ft-err">{err}</p>}
    </div>
  );
}

export function SocialCounter() {
  const [t, setT] = useState("");
  const LIM: [string, number][] = [["X / Twitter post", 280], ["Instagram caption", 2200], ["LinkedIn post", 3000], ["Facebook post", 63206], ["YouTube title", 100], ["YouTube description", 5000], ["Google title (approx.)", 60], ["Meta description", 160], ["SMS (1 part)", 160], ["WhatsApp status", 700]];
  const len = Array.from(t).length; const tags = (t.match(new RegExp("#[\\p{L}\\p{N}_]+", "gu")) || []).length;
  return (
    <div>
      <F label="Your post"><textarea className="ft-prose" value={t} onChange={(e) => setT(e.target.value)} placeholder="Type or paste your caption…" /></F>
      <p className="ft-muted">{len} characters · {t.trim() ? t.trim().split(/\s+/).length : 0} words · {tags} hashtags</p>
      <table className="ft-table"><thead><tr><th>Platform</th><th>Limit</th><th>Left</th></tr></thead><tbody>{LIM.map(([p, l]) => <tr key={p}><td>{p}</td><td>{l.toLocaleString("en-IN")}</td><td style={{ color: len > l ? "var(--err)" : undefined, fontWeight: 600 }}>{(l - len).toLocaleString("en-IN")}</td></tr>)}</tbody></table>
    </div>
  );
}
