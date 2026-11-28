"use client";

import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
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
  TwoCol,
  downloadText,
  parseNum,
  useNxT,
} from "./tool-ui";

type Beautifier = {
  js: (s: string, o?: Record<string, unknown>) => string;
  css: (s: string, o?: Record<string, unknown>) => string;
  html: (s: string, o?: Record<string, unknown>) => string;
};
let beautifierPromise: Promise<Beautifier> | null = null;
/** js-beautify is ~100 KB, so it loads only when someone formats code. */
function loadBeautifier(): Promise<Beautifier> {
  if (!beautifierPromise) {
    beautifierPromise = import("./vendor/beautifier").then((m) => {
      const mod = m as unknown as { default?: Beautifier } & Beautifier;
      return mod.default ?? mod;
    });
  }
  return beautifierPromise;
}

/**
 * Offset of the first JSON syntax error (strict RFC 8259 scan), or null when valid.
 * Browsers word JSON.parse errors differently and newer Chrome often omits the position,
 * so we find it ourselves to always show line + column.
 */
function locateJsonError(src: string): number | null {
  let i = 0;
  const n = src.length;
  const ws = () => {
    while (i < n && (src[i] === " " || src[i] === "\t" || src[i] === "\n" || src[i] === "\r")) i++;
  };
  const fail = (): never => {
    throw i;
  };
  const lit = (word: string) => {
    if (src.startsWith(word, i)) i += word.length;
    else fail();
  };
  const str = () => {
    i++; // opening quote
    while (i < n) {
      const c = src[i];
      if (c === '"') {
        i++;
        return;
      }
      if (c === "\\") {
        const e = src[i + 1];
        if (e === "u") {
          if (!/^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) {
            i += 1;
            fail();
          }
          i += 6;
        } else if (e !== undefined && '"\\/bfnrt'.includes(e)) i += 2;
        else {
          i += 1;
          fail();
        }
      } else if (c < " ") fail();
      else i++;
    }
    fail();
  };
  const num = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
    if (!m || !m[0] || m[0] === "-") fail();
    i += (m as RegExpExecArray)[0].length;
  };
  const value = (): void => {
    ws();
    const c = src[i];
    if (c === "{") {
      i++;
      ws();
      if (src[i] === "}") {
        i++;
        return;
      }
      for (;;) {
        ws();
        if (src[i] !== '"') fail();
        str();
        ws();
        if (src[i] !== ":") fail();
        i++;
        value();
        ws();
        if (src[i] === ",") {
          i++;
          continue;
        }
        if (src[i] === "}") {
          i++;
          return;
        }
        fail();
      }
    } else if (c === "[") {
      i++;
      ws();
      if (src[i] === "]") {
        i++;
        return;
      }
      for (;;) {
        value();
        ws();
        if (src[i] === ",") {
          i++;
          continue;
        }
        if (src[i] === "]") {
          i++;
          return;
        }
        fail();
      }
    } else if (c === '"') str();
    else if (c === "t") lit("true");
    else if (c === "f") lit("false");
    else if (c === "n") lit("null");
    else if (c === "-" || (c >= "0" && c <= "9")) num();
    else fail();
  };
  try {
    value();
    ws();
    return i < n ? i : null;
  } catch (pos) {
    return typeof pos === "number" ? Math.min(pos, n) : null;
  }
}

/** JSON.parse error → message + line/column + a pointer at the problem. */
function jsonErrorDetails(input: string, e: unknown): { msg: string; line?: number; col?: number; snippet?: string } {
  const raw = e instanceof Error ? e.message : "Invalid JSON";
  let pos: number | null = locateJsonError(input);
  const m1 = /position (\d+)/i.exec(raw);
  const m2 = pos == null ? /line (\d+) column (\d+)/i.exec(raw) : null;
  if (pos == null && m1) pos = Number(m1[1]);
  let line: number | undefined;
  let col: number | undefined;
  if (m2) {
    line = Number(m2[1]);
    col = Number(m2[2]);
  } else if (pos != null) {
    const before = input.slice(0, pos);
    line = before.split("\n").length;
    col = pos - before.lastIndexOf("\n");
  }
  let snippet: string | undefined;
  if (line != null && col != null) {
    const text = input.split("\n")[line - 1] ?? "";
    const start = Math.max(0, col - 40);
    snippet = `${text.slice(start, start + 80)}\n${" ".repeat(Math.max(0, col - 1 - start))}^`;
  }
  const msg = raw.replace(/^JSON\.parse: /, "").replace(/, "[\s\S]*" is not valid JSON$/, "").replace(/ in JSON at position \d+.*$/, "");
  return { msg, line, col, snippet };
}

function sortKeysDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.keys(v as Record<string, unknown>)
        .sort()
        .map((k) => [k, sortKeysDeep((v as Record<string, unknown>)[k])])
    );
  }
  return v;
}

function JsonError({ info }: { info: ReturnType<typeof jsonErrorDetails> | null }) {
  const t = useNxT();
  if (!info) return null;
  return (
    <div className="nx-error" role="alert">
      <p>
        {info.line != null
          ? t("Invalid JSON at line {line}, column {col}.", { line: info.line, col: info.col ?? 0 })
          : t("Invalid JSON.")}{" "}
        <span style={{ opacity: 0.8 }}>{info.msg}</span>
      </p>
      {info.snippet ? (
        <pre style={{ margin: "0.4rem 0 0", fontFamily: "var(--nx-mono)", fontSize: "0.8rem", whiteSpace: "pre", overflowX: "auto" }}>
          {info.snippet}
        </pre>
      ) : null}
    </div>
  );
}

const SAMPLE_JSON = '{"name":"Ebenezer","tools":["json","qr"],"active":true,"count":2}';

/* ─── JSON formatter ─── */

export function JsonFormatter({ slug }: { slug: string }) {
  const t = useNxT();
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [err, setErr] = useState<ReturnType<typeof jsonErrorDetails> | null>(null);
  const [empty, setEmpty] = useState(false);
  const [indent, setIndent] = useState("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [stat, setStat] = useState("");

  const run = (doMinify: boolean) => {
    if (!input.trim()) {
      setEmpty(true);
      setOutput("");
      setErr(null);
      return;
    }
    setEmpty(false);
    try {
      let parsed = JSON.parse(input);
      if (sortKeys) parsed = sortKeysDeep(parsed);
      const space = indent === "tab" ? "\t" : Number(indent);
      const out = doMinify ? JSON.stringify(parsed) : JSON.stringify(parsed, null, space);
      setOutput(out);
      setErr(null);
      setStat(
        doMinify
          ? t("Minified: {a} → {b} characters", { a: input.length, b: out.length })
          : t("Formatted: {n} lines", { n: out.split("\n").length })
      );
      trackNetworkEvent("tool_complete", { tool: slug, action: doMinify ? "minify" : "format" });
    } catch (e) {
      setOutput("");
      setStat("");
      setErr(jsonErrorDetails(input, e));
    }
  };

  return (
    <Panel>
      <TwoCol
        left={
          <Field label="JSON input">
            <textarea
              className="nx-textarea"
              value={input}
              placeholder={SAMPLE_JSON}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
            />
          </Field>
        }
        right={
          <Field label="Output">
            <textarea className="nx-textarea" value={output} readOnly spellCheck={false} />
          </Field>
        }
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
        <Field label="Indent">
          <select className="nx-select" style={{ width: 140 }} value={indent} onChange={(e) => setIndent(e.target.value)}>
            <Options items={[{ value: "2", label: tx("2 spaces") }, { value: "4", label: tx("4 spaces") }, { value: "tab", label: tx("Tabs") }]} />
          </select>
        </Field>
        <Check checked={sortKeys} onChange={setSortKeys} label="Sort keys A–Z" />
      </div>
      <Toolbar>
        <PrimaryBtn onClick={() => run(false)}>Format</PrimaryBtn>
        <GhostBtn onClick={() => run(true)}>Minify</GhostBtn>
        <CopyButton text={output} slug={slug} />
        <GhostBtn
          onClick={() => {
            if (!output) return;
            downloadText("formatted.json", output, "application/json");
            trackNetworkEvent("download", { tool: slug });
          }}
          disabled={!output}
        >
          Download
        </GhostBtn>
        <GhostBtn onClick={() => setInput(SAMPLE_JSON)}>Try an example</GhostBtn>
      </Toolbar>
      <ErrorMsg>{empty ? "Paste some JSON first." : ""}</ErrorMsg>
      <JsonError info={err} />
      {output && stat ? <Result>{stat}</Result> : null}
    </Panel>
  );
}

/* ─── JSON validator ─── */

export function JsonValidator({ slug }: { slug: string }) {
  const t = useNxT();
  const [input, setInput] = useState("");
  const [ok, setOk] = useState<string>("");
  const [err, setErr] = useState<ReturnType<typeof jsonErrorDetails> | null>(null);
  const [empty, setEmpty] = useState(false);

  const validate = () => {
    setEmpty(false);
    if (!input.trim()) {
      setOk("");
      setErr(null);
      setEmpty(true);
      return;
    }
    try {
      const v = JSON.parse(input);
      const kind = Array.isArray(v) ? t("array with {n} items", { n: v.length }) : v && typeof v === "object" ? t("object with {n} keys", { n: Object.keys(v).length }) : t("single value");
      setOk(t("Valid JSON — {kind}.", { kind }));
      setErr(null);
      trackNetworkEvent("tool_complete", { tool: slug, action: "validate" });
    } catch (e) {
      setOk("");
      setErr(jsonErrorDetails(input, e));
    }
  };

  return (
    <Panel>
      <Field label="JSON">
        <textarea className="nx-textarea" value={input} placeholder={SAMPLE_JSON} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={validate}>Validate</PrimaryBtn>
      </Toolbar>
      <ErrorMsg>{empty ? "Paste JSON to validate." : ""}</ErrorMsg>
      <JsonError info={err} />
      {ok ? <Result>✓ {ok}</Result> : null}
    </Panel>
  );
}

/* ─── Base64 ─── */

function b64encode(text: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  const out = btoa(bin);
  return urlSafe ? out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : out;
}

function b64decode(b64: string): string {
  let s = b64.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (s.length % 4) s += "=".repeat(4 - (s.length % 4));
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function Base64Encoder({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [urlSafe, setUrlSafe] = useState(false);

  const encode = () => {
    if (!input) return setError("Type or paste some text first.");
    setOutput(b64encode(input, urlSafe));
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "encode" });
  };

  const decode = () => {
    if (!input.trim()) return setError("Paste Base64 text to decode.");
    try {
      setOutput(b64decode(input));
      setError("");
      trackNetworkEvent("tool_complete", { tool: slug, action: "decode" });
    } catch {
      setOutput("");
      setError("That isn't valid Base64 text (or it decodes to binary data, not text).");
    }
  };

  return (
    <Panel>
      <Field label="Input">
        <textarea className="nx-textarea" value={input} onChange={(e) => setInput(e.target.value)} />
      </Field>
      <Check checked={urlSafe} onChange={setUrlSafe} label="URL-safe Base64 (- and _ , no padding)" />
      <Toolbar>
        <PrimaryBtn onClick={encode}>Encode</PrimaryBtn>
        <GhostBtn onClick={decode}>Decode</GhostBtn>
        <GhostBtn
          disabled={!output}
          onClick={() => {
            setInput(output);
            setOutput("");
          }}
        >
          Use output as input
        </GhostBtn>
        <CopyButton text={output} slug={slug} />
      </Toolbar>
      <Field label="Output">
        <textarea className="nx-textarea" value={output} readOnly />
      </Field>
      <ErrorMsg>{error}</ErrorMsg>
    </Panel>
  );
}

/* ─── URL encoder ─── */

export function UrlEncoder({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [whole, setWhole] = useState(false);

  return (
    <Panel>
      <Field label="Input">
        <textarea className="nx-textarea" value={input} onChange={(e) => setInput(e.target.value)} />
      </Field>
      <Check checked={whole} onChange={setWhole} label="Encode a full URL (keep : / ? & = characters)" />
      <Toolbar>
        <PrimaryBtn
          onClick={() => {
            if (!input) return setError("Type or paste some text first.");
            try {
              setOutput(whole ? encodeURI(input) : encodeURIComponent(input));
              setError("");
              trackNetworkEvent("tool_complete", { tool: slug, action: "encode" });
            } catch {
              setError("This text contains characters that can't be encoded.");
            }
          }}
        >
          Encode
        </PrimaryBtn>
        <GhostBtn
          onClick={() => {
            if (!input) return setError("Type or paste some text first.");
            try {
              setOutput(decodeURIComponent(input.replace(/\+/g, " ")));
              setError("");
              trackNetworkEvent("tool_complete", { tool: slug, action: "decode" });
            } catch {
              setOutput("");
              setError("This isn't valid percent-encoding — look for a stray % sign.");
            }
          }}
        >
          Decode
        </GhostBtn>
        <CopyButton text={output} slug={slug} />
      </Toolbar>
      <Field label="Output">
        <textarea className="nx-textarea" value={output} readOnly />
      </Field>
      <ErrorMsg>{error}</ErrorMsg>
    </Panel>
  );
}

/* ─── UUID ─── */

export function UuidGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [count, setCount] = useState("5");
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [list, setList] = useState<string[]>([]);

  const generate = () => {
    const n = Math.min(500, Math.max(1, Math.floor(parseNum(count) || 1)));
    setCount(String(n));
    const next: string[] = [];
    for (let i = 0; i < n; i++) {
      let id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
              const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
              return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
            });
      if (!hyphens) id = id.replace(/-/g, "");
      if (upper) id = id.toUpperCase();
      next.push(id);
    }
    setList(next);
    trackNetworkEvent("tool_complete", { tool: slug, action: "generate", count: n });
  };

  const text = list.join("\n");

  return (
    <Panel>
      <Field label="How many (1–500)">
        <input className="nx-input" type="number" min={1} max={500} value={count} onChange={(e) => setCount(e.target.value)} />
      </Field>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        <Check checked={upper} onChange={setUpper} label="UPPERCASE" />
        <Check checked={hyphens} onChange={setHyphens} label="Include hyphens" />
      </div>
      <Toolbar>
        <PrimaryBtn onClick={generate}>Generate</PrimaryBtn>
        <CopyButton text={text} slug={slug} label="Copy all" />
        <GhostBtn disabled={!list.length} onClick={() => downloadText("uuids.txt", text)}>
          Download
        </GhostBtn>
      </Toolbar>
      {list.length ? (
        <textarea className="nx-textarea" readOnly value={text} aria-label={t("Generated UUIDs")} style={{ minHeight: 160 }} />
      ) : (
        <Result>{t("Click Generate for UUID v4 values.")}</Result>
      )}
    </Panel>
  );
}

/* ─── JWT ─── */

function b64urlDecode(str: string): string {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function fmtDate(sec: unknown): string | null {
  if (typeof sec !== "number" || !Number.isFinite(sec)) return null;
  const d = new Date(sec * 1000);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString();
}

export function JwtDecoder({ slug }: { slug: string }) {
  const t = useNxT();
  const [token, setToken] = useState("");
  const [header, setHeader] = useState("");
  const [payload, setPayload] = useState("");
  const [claims, setClaims] = useState<{ label: string; value: string }[]>([]);
  const [error, setError] = useState("");

  const decode = () => {
    setError("");
    setHeader("");
    setPayload("");
    setClaims([]);
    const parts = token.trim().replace(/^Bearer\s+/i, "").split(".");
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      setError("A JWT has three parts separated by dots: header.payload.signature");
      return;
    }
    try {
      const h = JSON.parse(b64urlDecode(parts[0]));
      const p = JSON.parse(b64urlDecode(parts[1]));
      setHeader(JSON.stringify(h, null, 2));
      setPayload(JSON.stringify(p, null, 2));
      const c: { label: string; value: string }[] = [];
      if (h.alg) c.push({ label: tx("Algorithm"), value: String(h.alg) });
      const iat = fmtDate(p.iat);
      const exp = fmtDate(p.exp);
      if (iat) c.push({ label: tx("Issued at"), value: iat });
      if (exp) {
        const expired = (p.exp as number) * 1000 < Date.now();
        c.push({ label: tx("Expires"), value: `${exp} · ${expired ? t("expired") : t("still valid")}` });
      }
      if (p.sub) c.push({ label: tx("Subject"), value: String(p.sub) });
      setClaims(c);
      trackNetworkEvent("tool_complete", { tool: slug, action: "decode" });
    } catch {
      setError("Could not decode this token. Check that you pasted the whole JWT.");
    }
  };

  return (
    <Panel>
      <Field label="JWT">
        <textarea className="nx-textarea" value={token} onChange={(e) => setToken(e.target.value)} spellCheck={false} />
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={decode}>Decode</PrimaryBtn>
        <CopyButton text={payload || header} slug={slug} label="Copy payload" />
      </Toolbar>
      <p className="nx-hint" style={{ margin: "0 0 0.75rem" }}>
        {t("Decode only — signature is not verified. Do not trust tokens without server-side verification.")}
      </p>
      <ErrorMsg>{error}</ErrorMsg>
      {claims.length ? <Stats items={claims} /> : null}
      {header ? (
        <TwoCol
          left={
            <Field label="Header">
              <textarea className="nx-textarea" value={header} readOnly />
            </Field>
          }
          right={
            <Field label="Payload">
              <textarea className="nx-textarea" value={payload} readOnly />
            </Field>
          }
        />
      ) : null}
    </Panel>
  );
}

/* ─── Regex ─── */

export function RegexTester({ slug }: { slug: string }) {
  const t = useNxT();
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("");

  const { matches, error } = useMemo(() => {
    if (!pattern) return { matches: [] as RegExpExecArray[], error: "" };
    try {
      const f = Array.from(new Set(flags.replace(/[^dgimsuy]/g, ""))).join("");
      const re = new RegExp(pattern, f.includes("g") ? f : f + "g");
      const all: RegExpExecArray[] = [];
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        all.push(m);
        if (m[0] === "") re.lastIndex++;
        if (!flags.includes("g") || all.length >= 500) break;
      }
      return { matches: all, error: "" };
    } catch (e) {
      return { matches: [] as RegExpExecArray[], error: e instanceof Error ? e.message : "Invalid regex" };
    }
  }, [pattern, flags, text]);

  useEffect(() => {
    if (pattern && text && !error) trackNetworkEvent("tool_use", { tool: slug, matches: matches.length });
  }, [matches.length, pattern, text, error, slug]);

  const highlighted = useMemo(() => {
    if (!matches.length) return null;
    const parts: React.ReactNode[] = [];
    let last = 0;
    matches.slice(0, 200).forEach((m, i) => {
      const start = m.index;
      const end = start + m[0].length;
      if (start > last) parts.push(text.slice(last, start));
      parts.push(
        <mark key={i} style={{ background: "color-mix(in srgb, var(--nx-brand) 30%, transparent)", color: "inherit", borderRadius: 3 }}>
          {m[0] || "∅"}
        </mark>
      );
      last = end;
    });
    parts.push(text.slice(last));
    return parts;
  }, [matches, text]);

  return (
    <Panel>
      <div style={{ display: "grid", gap: "0.75rem", gridTemplateColumns: "1fr 110px" }}>
        <Field label="Pattern">
          <input className="nx-input" value={pattern} placeholder="\\d+" onChange={(e) => setPattern(e.target.value)} spellCheck={false} />
        </Field>
        <Field label="Flags">
          <input className="nx-input" value={flags} onChange={(e) => setFlags(e.target.value)} spellCheck={false} />
        </Field>
      </div>
      <p className="nx-hint" style={{ marginTop: 0 }}>
        {t("Flags: g = all matches, i = ignore case, m = multiline, s = dot matches newline, u = Unicode.")}
      </p>
      <Field label="Test text">
        <textarea className="nx-textarea" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <ErrorMsg>{error ? t("Invalid pattern: {msg}", { msg: error }) : ""}</ErrorMsg>
      {pattern && !error ? (
        <Result>{matches.length === 1 ? t("1 match") : t("{n} matches", { n: matches.length })}</Result>
      ) : null}
      {highlighted ? (
        <div className="nx-result" style={{ whiteSpace: "pre-wrap", fontFamily: "var(--nx-mono)", fontSize: "0.85rem" }}>
          {highlighted}
        </div>
      ) : null}
      {matches.length > 0 ? (
        <div className="nx-table-wrap">
          <table className="nx-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t("Position")}</th>
                <th>{t("Match")}</th>
                <th>{t("Groups")}</th>
              </tr>
            </thead>
            <tbody>
              {matches.slice(0, 50).map((m, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{m.index}</td>
                  <td style={{ fontFamily: "var(--nx-mono)" }}>{JSON.stringify(m[0])}</td>
                  <td style={{ fontFamily: "var(--nx-mono)" }}>
                    {m.length > 1 ? m.slice(1).map((g) => JSON.stringify(g ?? null)).join(", ") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Panel>
  );
}

/* ─── Hash ─── */

const ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;

export function HashGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [input, setInput] = useState("");
  const [algo, setAlgo] = useState<(typeof ALGOS)[number]>("SHA-256");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");

  const run = async () => {
    try {
      const data = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest(algo, data);
      setOutput(Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join(""));
      setError("");
      trackNetworkEvent("tool_complete", { tool: slug, action: "hash", algo });
    } catch {
      setOutput("");
      setError("Hashing needs a secure (https) page in a modern browser.");
    }
  };

  return (
    <Panel>
      <Field label="Input">
        <textarea className="nx-textarea" value={input} onChange={(e) => setInput(e.target.value)} />
      </Field>
      <Field label="Algorithm">
        <select className="nx-select" value={algo} onChange={(e) => setAlgo(e.target.value as typeof algo)}>
          {ALGOS.map((a) => (
            <option key={a} value={a}>
              {a}
              {a === "SHA-1" ? ` (${t("legacy — not for security")})` : ""}
            </option>
          ))}
        </select>
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={run}>Generate</PrimaryBtn>
        <CopyButton text={output} slug={slug} />
      </Toolbar>
      <Field label="Hash (hex)">
        <textarea className="nx-textarea" style={{ minHeight: 90 }} value={output} readOnly />
      </Field>
      <ErrorMsg>{error}</ErrorMsg>
    </Panel>
  );
}

/* ─── Timestamp ─── */

export function TimestampConverter({ slug }: { slug: string }) {
  const t = useNxT();
  const [ts, setTs] = useState("");
  const [iso, setIso] = useState("");
  const [error, setError] = useState("");
  const [res, setRes] = useState<{ d: Date; unit: "s" | "ms" } | null>(null);

  const show = (d: Date, unit: "s" | "ms") => {
    setRes({ d, unit });
    setError("");
  };

  const fromTs = () => {
    const raw = ts.trim();
    if (!raw) return setError("Enter a Unix timestamp, for example 1700000000.");
    const n = Number(raw);
    if (!Number.isFinite(n)) return setError("Enter a numeric timestamp.");
    const unit = Math.abs(n) >= 1e11 ? "ms" : "s";
    const d = new Date(unit === "ms" ? n : n * 1000);
    if (Number.isNaN(d.getTime())) return setError("Invalid timestamp.");
    setIso(d.toISOString());
    show(d, unit);
    trackNetworkEvent("tool_complete", { tool: slug, action: "from_ts" });
  };

  const fromIso = () => {
    const raw = iso.trim();
    if (!raw) return setError("Enter a date, for example 2026-10-09 14:30 or an ISO string.");
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return setError("Invalid date/ISO string.");
    setTs(String(Math.floor(d.getTime() / 1000)));
    show(d, "s");
    trackNetworkEvent("tool_complete", { tool: slug, action: "from_iso" });
  };

  const now = () => {
    const d = new Date();
    setTs(String(Math.floor(d.getTime() / 1000)));
    setIso(d.toISOString());
    show(d, "s");
    trackNetworkEvent("tool_use", { tool: slug, action: "now" });
  };

  const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";

  return (
    <Panel>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem" }}>
        <Field label="Unix timestamp (seconds or ms)">
          <input className="nx-input" inputMode="numeric" value={ts} onChange={(e) => setTs(e.target.value)} />
        </Field>
        <Field label="Date / ISO string">
          <input className="nx-input" value={iso} onChange={(e) => setIso(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={fromTs}>Timestamp → Date</PrimaryBtn>
        <GhostBtn onClick={fromIso}>Date → Timestamp</GhostBtn>
        <GhostBtn onClick={now}>Now</GhostBtn>
        <CopyButton text={res ? res.d.toISOString() : ""} slug={slug} label="Copy ISO" />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {res ? (
        <Stats
          items={[
            { label: "Your local time", value: `${res.d.toLocaleString()}${tz ? ` (${tz})` : ""}` },
            { label: "UTC / ISO 8601", value: res.d.toISOString() },
            { label: "Unix seconds", value: String(Math.floor(res.d.getTime() / 1000)) },
            { label: "Unix milliseconds", value: String(res.d.getTime()) },
            ...(res.unit === "ms" ? [{ label: "Detected", value: t("milliseconds") }] : []),
          ]}
        />
      ) : null}
    </Panel>
  );
}

/* ─── Colour ─── */

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const h = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(h)) return null;
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) };
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function luminance(r: number, g: number, b: number) {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function ColorConverter({ slug }: { slug: string }) {
  const t = useNxT();
  const [hex, setHex] = useState("#0f766e");
  const [r, setR] = useState("15");
  const [g, setG] = useState("118");
  const [b, setB] = useState("110");
  const [error, setError] = useState("");

  const syncFromHex = (value = hex) => {
    const rgb = hexToRgb(value);
    if (!rgb) {
      setError("Invalid hex colour — use #RGB or #RRGGBB.");
      return;
    }
    setR(String(rgb.r));
    setG(String(rgb.g));
    setB(String(rgb.b));
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "hex" });
  };

  const syncFromRgb = () => {
    const vals = [parseNum(r), parseNum(g), parseNum(b)];
    if (vals.some((v) => v == null || v < 0 || v > 255 || !Number.isInteger(v))) {
      setError("RGB values must be whole numbers from 0 to 255.");
      return;
    }
    const to = (n: number) => n.toString(16).padStart(2, "0");
    setHex(`#${vals.map((v) => to(v as number)).join("")}`);
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "rgb" });
  };

  const rgb = hexToRgb(hex);
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;
  const L = rgb ? luminance(rgb.r, rgb.g, rgb.b) : 0;
  const onWhite = rgb ? (1.05 / (L + 0.05)).toFixed(2) : "";
  const onBlack = rgb ? ((L + 0.05) / 0.05).toFixed(2) : "";

  return (
    <Panel>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 72px", gap: "0.5rem", alignItems: "end" }}>
        <Field label="HEX">
          <input className="nx-input" value={hex} onChange={(e) => setHex(e.target.value)} onBlur={() => syncFromHex()} />
        </Field>
        <Field label="Pick">
          <input
            className="nx-input"
            type="color"
            style={{ height: 46, padding: 4 }}
            value={rgb ? `#${hex.replace("#", "").length === 3 ? hex.replace("#", "").split("").map((c) => c + c).join("") : hex.replace("#", "")}`.toLowerCase() : "#000000"}
            onChange={(e) => {
              setHex(e.target.value);
              syncFromHex(e.target.value);
            }}
          />
        </Field>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
        <Field label="R">
          <input className="nx-input" inputMode="numeric" value={r} onChange={(e) => setR(e.target.value)} />
        </Field>
        <Field label="G">
          <input className="nx-input" inputMode="numeric" value={g} onChange={(e) => setG(e.target.value)} />
        </Field>
        <Field label="B">
          <input className="nx-input" inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={() => syncFromHex()}>From HEX</PrimaryBtn>
        <GhostBtn onClick={syncFromRgb}>From RGB</GhostBtn>
        <CopyButton text={hex} slug={slug} label="Copy HEX" />
        {rgb ? <CopyButton text={`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`} slug={slug} label="Copy RGB" /> : null}
        {hsl ? <CopyButton text={`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`} slug={slug} label="Copy HSL" /> : null}
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {rgb && hsl ? (
        <>
          <div className="nx-result" style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
            <span
              aria-hidden
              style={{ width: 48, height: 48, borderRadius: 12, background: `rgb(${rgb.r},${rgb.g},${rgb.b})`, border: "1px solid var(--nx-line)" }}
            />
            <span style={{ fontFamily: "var(--nx-mono)" }}>
              rgb({rgb.r}, {rgb.g}, {rgb.b}) · hsl({hsl.h}, {hsl.s}%, {hsl.l}%) · {hex.toLowerCase()}
            </span>
          </div>
          <Stats
            items={[
              { label: "Contrast on white", value: `${onWhite}:1 ${Number(onWhite) >= 4.5 ? "✓ AA" : "✗ AA"}` },
              { label: "Contrast on black", value: `${onBlack}:1 ${Number(onBlack) >= 4.5 ? "✓ AA" : "✗ AA"}` },
            ]}
          />
          <p className="nx-hint">{t("AA needs 4.5:1 for normal text (WCAG 2.1).")}</p>
        </>
      ) : null}
    </Panel>
  );
}

/* ─── Markdown ─── */

export function MarkdownPreview({ slug }: { slug: string }) {
  const t = useNxT();
  const [md, setMd] = useState(
    "# Hello\n\nWrite **markdown** with [GFM](https://github.github.com/gfm/).\n\n- Item one\n- Item two\n\n| Tool | Free |\n| --- | --- |\n| JSON Formatter | Yes |\n"
  );

  useEffect(() => {
    trackNetworkEvent("tool_use", { tool: slug, action: "preview" });
  }, [slug]);

  const words = md.trim() ? md.trim().split(/\s+/).length : 0;

  return (
    <Panel>
      <TwoCol
        left={
          <Field label="Markdown">
            <textarea className="nx-textarea" style={{ minHeight: 280 }} value={md} onChange={(e) => setMd(e.target.value)} />
          </Field>
        }
        right={
          <div>
            <p className="nx-label">{t("Preview")}</p>
            <div className="nx-result nx-prose" style={{ minHeight: 280, overflow: "auto", background: "var(--nx-bg)", lineHeight: 1.55, marginTop: 0 }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{md || "_Empty_"}</ReactMarkdown>
            </div>
          </div>
        }
      />
      <Toolbar>
        <CopyButton text={md} slug={slug} label="Copy markdown" />
        <GhostBtn onClick={() => downloadText("document.md", md, "text/markdown")}>Download .md</GhostBtn>
      </Toolbar>
      <p className="nx-hint">{t("{n} words", { n: words })}</p>
    </Panel>
  );
}

/* ─── Code formatters (js-beautify) ─── */

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>~+])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

function CodeFormatter({
  slug,
  label,
  kind,
  ext,
  sample,
}: {
  slug: string;
  label: string;
  kind: "js" | "css" | "html";
  ext: string;
  sample: string;
}) {
  const t = useNxT();
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [indent, setIndent] = useState("2");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const format = async () => {
    if (!input.trim()) return setError("Paste some code first.");
    setBusy(true);
    try {
      const b = await loadBeautifier();
      const opts = {
        indent_size: indent === "tab" ? 1 : Number(indent),
        indent_char: indent === "tab" ? "\t" : " ",
        indent_with_tabs: indent === "tab",
        preserve_newlines: true,
        max_preserve_newlines: 2,
        end_with_newline: true,
        wrap_line_length: 0,
      };
      setOutput(b[kind](input, opts));
      setError("");
      trackNetworkEvent("tool_complete", { tool: slug, action: "format" });
    } catch {
      setError("Could not format this code. Check for a missing bracket or quote.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <TwoCol
        left={
          <Field label={label}>
            <textarea className="nx-textarea" value={input} placeholder={sample} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
          </Field>
        }
        right={
          <Field label="Output">
            <textarea className="nx-textarea" value={output} readOnly spellCheck={false} />
          </Field>
        }
      />
      <Field label="Indent">
        <select className="nx-select" style={{ width: 140 }} value={indent} onChange={(e) => setIndent(e.target.value)}>
          <Options items={[{ value: "2", label: tx("2 spaces") }, { value: "4", label: tx("4 spaces") }, { value: "tab", label: tx("Tabs") }]} />
        </select>
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={format} disabled={busy}>
          {busy ? t("Formatting…") : t("Format")}
        </PrimaryBtn>
        {kind === "css" ? (
          <GhostBtn
            onClick={() => {
              if (!input.trim()) return setError("Paste some code first.");
              setOutput(minifyCss(input));
              setError("");
              trackNetworkEvent("tool_complete", { tool: slug, action: "minify" });
            }}
          >
            Minify
          </GhostBtn>
        ) : null}
        <CopyButton text={output} slug={slug} />
        <GhostBtn
          disabled={!output}
          onClick={() => {
            downloadText(`formatted.${ext}`, output);
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
        <GhostBtn onClick={() => setInput(sample)}>Try an example</GhostBtn>
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
    </Panel>
  );
}

export function HtmlFormatter({ slug }: { slug: string }) {
  return (
    <CodeFormatter
      slug={slug}
      label="HTML"
      kind="html"
      ext="html"
      sample={'<div class="card"><h2>Hello</h2><p>Free tools that <b>just work</b>.</p><ul><li>JSON</li><li>QR</li></ul></div>'}
    />
  );
}
export function CssFormatter({ slug }: { slug: string }) {
  return (
    <CodeFormatter
      slug={slug}
      label="CSS"
      kind="css"
      ext="css"
      sample={".btn{color:#fff;background:#0f766e;padding:8px 14px}@media (max-width:600px){.btn{width:100%}}"}
    />
  );
}
export function JavascriptFormatter({ slug }: { slug: string }) {
  return (
    <CodeFormatter
      slug={slug}
      label="JavaScript"
      kind="js"
      ext="js"
      sample={'function total(items){let sum=0;for(const i of items){if(i.price>0){sum+=i.price*i.qty}}return sum}console.log(total([{price:10,qty:2}]))'}
    />
  );
}
