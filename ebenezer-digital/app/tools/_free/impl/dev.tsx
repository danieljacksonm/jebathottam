"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyBtn, DownloadBtn, FileDrop, fmtBytes } from "../ui";
import { b64decode, b64encode, contrast, hexToRgb, hslToHex, jsonErrorPosition, randInt, rgbToHex, rgbToHsl, sortKeys } from "./logic";

const SETS = { upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", lower: "abcdefghijklmnopqrstuvwxyz", digits: "0123456789", symbols: "!@#$%^&*()-_=+[]{};:,.?/~" };
const SIMILAR = /[O0Il1|`'"]/g;

export function PasswordGenerator() {
  const [len, setLen] = useState(16);
  const [opts, setOpts] = useState({ upper: true, lower: true, digits: true, symbols: true, similar: true });
  const [count, setCount] = useState(5);
  const [list, setList] = useState<string[]>([]);
  const gen = () => {
    const sets = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => opts[k]).map((k) => (opts.similar ? SETS[k].replace(SIMILAR, "") : SETS[k]));
    if (!sets.length) return setList([]);
    const all = sets.join("");
    const out: string[] = [];
    for (let c = 0; c < count; c++) {
      const chars = sets.map((s) => s[randInt(s.length)]); // guarantee one of each
      while (chars.length < len) chars.push(all[randInt(all.length)]);
      for (let i = chars.length - 1; i > 0; i--) { const j = randInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
      out.push(chars.slice(0, len).join(""));
    }
    setList(out);
  };
  useEffect(gen, [len, opts, count]); // eslint-disable-line react-hooks/exhaustive-deps
  const pool = (Object.keys(SETS) as (keyof typeof SETS)[]).filter((k) => opts[k]).reduce((n, k) => n + (opts.similar ? SETS[k].replace(SIMILAR, "") : SETS[k]).length, 0);
  const bits = pool ? Math.round(len * Math.log2(pool)) : 0;
  const strength = bits >= 100 ? ["Very strong", "var(--ok)"] : bits >= 75 ? ["Strong", "var(--ok)"] : bits >= 50 ? ["Fair", "#d97706"] : ["Weak", "var(--err)"];
  return (
    <div>
      <label className="ft-field">Length: {len}<input type="range" min={6} max={64} value={len} onChange={(e) => setLen(+e.target.value)} /></label>
      <div className="ft-chips">
        {([["upper", "A–Z"], ["lower", "a–z"], ["digits", "0–9"], ["symbols", "!@#"], ["similar", "Avoid look-alikes (O0Il1)"]] as const).map(([k, l]) => (
          <button key={k} type="button" className="ft-chip" aria-pressed={opts[k]} onClick={() => setOpts({ ...opts, [k]: !opts[k] })}>{l}</button>
        ))}
        <label className="ft-field" style={{ flex: "0 1 120px" }}>How many<input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, +e.target.value || 1)))} /></label>
      </div>
      {!list.length ? <p className="ft-err">Select at least one character set.</p> : (
        <>
          <p>Strength: <b style={{ color: strength[1] }}>{strength[0]}</b> <span className="ft-muted">(~{bits} bits of entropy)</span></p>
          <ul className="ft-list">
            {list.map((p, i) => <li key={i}><span className="grow ft-mono" style={{ fontSize: "1.05rem" }}>{p}</span><CopyBtn text={p} /></li>)}
          </ul>
          <div className="ft-row" style={{ marginTop: ".6rem" }}>
            <button type="button" className="ft-btn primary" onClick={gen}>↻ Generate new</button>
            <CopyBtn text={list.join("\n")} label="Copy all" />
          </div>
        </>
      )}
    </div>
  );
}

export function UuidGenerator() {
  const [n, setN] = useState(10);
  const [upper, setUpper] = useState(false);
  const [hyph, setHyph] = useState(true);
  const [seed, setSeed] = useState(0);
  const list = useMemo(() => {
    const mk = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)));
    return Array.from({ length: Math.max(1, Math.min(1000, n || 1)) }, () => { let u = mk(); if (!hyph) u = u.replace(/-/g, ""); return upper ? u.toUpperCase() : u; });
  }, [n, upper, hyph, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const text = list.join("\n");
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field">How many (1–1000)<input type="number" min={1} max={1000} value={n} onChange={(e) => setN(+e.target.value)} /></label>
        <button type="button" className="ft-btn primary" onClick={() => setSeed(seed + 1)}>↻ Generate</button>
      </div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={upper} onClick={() => setUpper(!upper)}>UPPERCASE</button>
        <button type="button" className="ft-chip" aria-pressed={hyph} onClick={() => setHyph(!hyph)}>Hyphens</button>
      </div>
      <textarea readOnly rows={10} value={text} aria-label="UUIDs" />
      <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={text} label="Copy all" /><DownloadBtn text={text} name="uuids.txt" /></div>
    </div>
  );
}

const ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
export function HashGenerator() {
  const [t, setT] = useState("hello");
  const [file, setFile] = useState<File | null>(null);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [cmp, setCmp] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    let off = false;
    (async () => {
      try {
        setErr("");
        if (!crypto?.subtle) throw new Error("Web Crypto is unavailable (needs HTTPS).");
        const data = file ? await file.arrayBuffer() : new TextEncoder().encode(t);
        const out: Record<string, string> = {};
        for (const a of ALGOS) out[a] = hex(await crypto.subtle.digest(a, data));
        if (!off) setHashes(out);
      } catch (e) { if (!off) setErr((e as Error).message); }
    })();
    return () => { off = true; };
  }, [t, file]);
  const c = cmp.trim().toLowerCase();
  return (
    <div>
      {file ? (
        <p>File: <b>{file.name}</b> ({fmtBytes(file.size)}) <button type="button" className="ft-btn sm" onClick={() => setFile(null)}>Use text instead</button></p>
      ) : (
        <>
          <label className="ft-field">Text<textarea rows={4} value={t} onChange={(e) => setT(e.target.value)} /></label>
          <div style={{ marginTop: ".6rem" }}><FileDrop accept="*/*" onFiles={(f) => setFile(f[0])}>Or choose a file to hash</FileDrop></div>
        </>
      )}
      {err && <p className="ft-err">{err}</p>}
      <ul className="ft-list">
        {ALGOS.map((a) => (
          <li key={a}><b style={{ width: 80 }}>{a}</b><span className="grow ft-mono" style={{ fontSize: ".82rem" }}>{hashes[a] || "…"}</span>{c && (hashes[a] === c ? <span className="ft-ok">✓ match</span> : null)}<CopyBtn text={hashes[a] || ""} /></li>
        ))}
      </ul>
      <label className="ft-field" style={{ marginTop: ".8rem" }}>Compare with expected hash<input value={cmp} onChange={(e) => setCmp(e.target.value)} placeholder="Paste a checksum to verify" /></label>
      {c && (Object.values(hashes).includes(c) ? <p className="ft-ok">✓ Matches</p> : <p className="ft-err">✗ No match</p>)}
    </div>
  );
}

export function JsonFormatter() {
  const [src, setSrc] = useState('{"name":"Ebenezer","tools":["json","qr"],"free":true}');
  const [out, setOut] = useState("");
  const [err, setErr] = useState("");
  const [indent, setIndent] = useState("2");
  const run = (mode: "format" | "minify" | "sort") => {
    try {
      let v = JSON.parse(src);
      if (mode === "sort") v = sortKeys(v);
      const ind = indent === "tab" ? "\t" : +indent;
      setOut(mode === "minify" ? JSON.stringify(v) : JSON.stringify(v, null, ind));
      setErr("");
    } catch (e) {
      const msg = (e as Error).message;
      const pos = jsonErrorPosition(src, msg);
      setErr(pos ? `${msg} — line ${pos.line}, column ${pos.col}` : msg);
      setOut("");
    }
  };
  return (
    <div>
      <div className="ft-grid2">
        <label className="ft-field">Input JSON<textarea rows={14} value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} /></label>
        <label className="ft-field">Output<textarea rows={14} readOnly value={out} spellCheck={false} /></label>
      </div>
      {err && <p className="ft-err" role="alert">✗ {err}</p>}
      {!err && out && <p className="ft-ok">✓ Valid JSON</p>}
      <div className="ft-row" style={{ marginTop: ".5rem" }}>
        <button type="button" className="ft-btn primary" onClick={() => run("format")}>Format / Validate</button>
        <button type="button" className="ft-btn" onClick={() => run("minify")}>Minify</button>
        <button type="button" className="ft-btn" onClick={() => run("sort")}>Sort keys</button>
        <label className="ft-field" style={{ flex: "0 1 130px" }}>Indent<select value={indent} onChange={(e) => setIndent(e.target.value)}><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="tab">Tab</option></select></label>
        <CopyBtn text={out} />
        <DownloadBtn text={out} name="formatted.json" mime="application/json" />
      </div>
    </div>
  );
}

export function Base64Tool() {
  const [mode, setMode] = useState<"enc" | "dec">("enc");
  const [t, setT] = useState("வணக்கம் Hello");
  const [safe, setSafe] = useState(false);
  const [fileOut, setFileOut] = useState("");
  let out = "", err = "";
  try { out = t ? (mode === "enc" ? b64encode(t, safe) : b64decode(t)) : ""; } catch { err = mode === "dec" ? "Not valid Base64, or it decodes to binary data (not UTF-8 text)." : "Could not encode."; }
  return (
    <div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={mode === "enc"} onClick={() => setMode("enc")}>Encode</button>
        <button type="button" className="ft-chip" aria-pressed={mode === "dec"} onClick={() => setMode("dec")}>Decode</button>
        <button type="button" className="ft-chip" aria-pressed={safe} onClick={() => setSafe(!safe)}>URL-safe</button>
      </div>
      <div className="ft-grid2">
        <label className="ft-field">{mode === "enc" ? "Text" : "Base64"}<textarea rows={8} value={t} onChange={(e) => setT(e.target.value)} /></label>
        <label className="ft-field">Result<textarea rows={8} readOnly value={out} /></label>
      </div>
      {err && <p className="ft-err">{err}</p>}
      <div className="ft-row" style={{ margin: ".5rem 0 1rem" }}>
        <CopyBtn text={out} />
        <button type="button" className="ft-btn sm" disabled={!out} onClick={() => (setT(out), setMode(mode === "enc" ? "dec" : "enc"))}>⇄ Swap</button>
      </div>
      <FileDrop accept="*/*" onFiles={(f) => { const r = new FileReader(); r.onload = () => setFileOut(String(r.result)); r.readAsDataURL(f[0]); }}>File → Base64 data URI</FileDrop>
      {fileOut && (<><textarea readOnly rows={4} value={fileOut} style={{ marginTop: ".6rem" }} aria-label="Data URI" /><div className="ft-row"><CopyBtn text={fileOut} label="Copy data URI" /><span className="ft-muted">{fmtBytes(fileOut.length)}</span></div></>)}
    </div>
  );
}

export function UrlTool() {
  const [t, setT] = useState("https://example.com/search?q=தமிழ் tools&lang=ta");
  const [mode, setMode] = useState<"comp" | "full" | "dec">("comp");
  let out = "", err = "";
  try { out = mode === "comp" ? encodeURIComponent(t) : mode === "full" ? encodeURI(t) : decodeURIComponent(t.replace(/\+/g, " ")); } catch { err = "Malformed input: a % must be followed by two hex digits."; }
  let parts: URL | null = null;
  try { parts = new URL(mode === "dec" ? out : t); } catch { parts = null; }
  return (
    <div>
      <div className="ft-chips">
        <button type="button" className="ft-chip" aria-pressed={mode === "comp"} onClick={() => setMode("comp")}>Encode component</button>
        <button type="button" className="ft-chip" aria-pressed={mode === "full"} onClick={() => setMode("full")}>Encode full URL</button>
        <button type="button" className="ft-chip" aria-pressed={mode === "dec"} onClick={() => setMode("dec")}>Decode</button>
      </div>
      <div className="ft-grid2">
        <label className="ft-field">Input<textarea rows={6} value={t} onChange={(e) => setT(e.target.value)} /></label>
        <label className="ft-field">Result<textarea rows={6} readOnly value={out} /></label>
      </div>
      {err && <p className="ft-err">{err}</p>}
      <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={out} /></div>
      {parts && (
        <table className="ft-table" style={{ marginTop: "1rem" }}>
          <tbody>
            {[["Protocol", parts.protocol], ["Host", parts.host], ["Path", decodeURIComponent(parts.pathname)], ["Hash", parts.hash]].filter((r) => r[1]).map(([k, v]) => <tr key={k}><td>{k}</td><td className="ft-mono" style={{ textAlign: "left" }}>{v}</td></tr>)}
            {Array.from(parts.searchParams.entries()).map(([k, v], i) => <tr key={i}><td>?{k}</td><td className="ft-mono" style={{ textAlign: "left" }}>{v}</td></tr>)}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function ColorPicker() {
  const [hexv, setHex] = useState("#4f46e5");
  const [input, setInput] = useState("#4f46e5");
  const rgb = hexToRgb(hexv)!;
  const [h, s, l] = rgbToHsl(...rgb);
  const set = (v: string) => { setInput(v); const r = hexToRgb(v); if (r) setHex(rgbToHex(...r)); };
  const shades = [95, 85, 70, 55, 40, 28, 18].map((L) => hslToHex(h, s, L));
  const harmony: [string, number[]][] = [["Complementary", [0, 180]], ["Analogous", [-30, 0, 30]], ["Triadic", [0, 120, 240]], ["Split", [0, 150, 210]], ["Tetradic", [0, 90, 180, 270]]];
  const formats = [hexv.toUpperCase(), `rgb(${rgb.join(", ")})`, `hsl(${h}, ${s}%, ${l}%)`];
  const cw = contrast(hexv, "#ffffff"), cb = contrast(hexv, "#000000");
  const eye = typeof window !== "undefined" && "EyeDropper" in window;
  const grade = (c: number) => (c >= 7 ? "AAA" : c >= 4.5 ? "AA" : c >= 3 ? "AA large" : "Fail");
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field" style={{ flex: "0 0 90px" }}>Pick<input type="color" value={hexv} onChange={(e) => set(e.target.value)} style={{ width: 80, height: 48, border: 0, background: "none", padding: 0 }} /></label>
        <label className="ft-field">HEX<input value={input} onChange={(e) => set(e.target.value)} /></label>
        {eye && <button type="button" className="ft-btn" onClick={async () => { try { const r = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open(); set(r.sRGBHex); } catch { /* cancelled */ } }}>🎯 Eyedropper</button>}
      </div>
      {!hexToRgb(input) && <p className="ft-err">Enter a 3- or 6-digit HEX colour like #4f46e5.</p>}
      <ul className="ft-list">{formats.map((f) => <li key={f}><span className="grow ft-mono">{f}</span><CopyBtn text={f} /></li>)}</ul>
      <div className="ft-stats" style={{ marginTop: "1rem" }}>
        <div className="ft-stat" style={{ background: hexv, color: "#fff" }}><span style={{ color: "#fff" }}>White text</span><b>{cw.toFixed(2)}:1 · {grade(cw)}</b></div>
        <div className="ft-stat" style={{ background: hexv, color: "#000" }}><span style={{ color: "#000" }}>Black text</span><b>{cb.toFixed(2)}:1 · {grade(cb)}</b></div>
      </div>
      <h3 style={{ fontSize: "1rem", marginTop: "1.2rem" }}>Tints & shades</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: ".4rem" }}>
        {shades.map((c) => <button key={c} type="button" className="ft-swatch" style={{ background: c }} title={`${c} — click to copy`} aria-label={`Copy ${c}`} onClick={() => navigator.clipboard?.writeText(c)} />)}
      </div>
      <div className="ft-row ft-muted" style={{ justifyContent: "space-between" }}>{shades.map((c) => <span key={c} className="ft-mono" style={{ fontSize: ".7rem" }}>{c}</span>)}</div>
      {harmony.map(([name, offs]) => (
        <div key={name} style={{ marginTop: ".8rem" }}>
          <b style={{ fontSize: ".85rem" }}>{name}</b>
          <div className="ft-row">
            {offs.map((o) => { const c = hslToHex((h + o + 360) % 360, s, l); return <button key={o} type="button" className="ft-btn sm" onClick={() => set(c)} style={{ background: c, color: contrast(c, "#fff") > 3 ? "#fff" : "#000", borderColor: c }}>{c}</button>; })}
          </div>
        </div>
      ))}
    </div>
  );
}
