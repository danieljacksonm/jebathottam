"use client";

import { useEffect, useState } from "react";
import { FileDrop, downloadBlob, fmtBytes } from "../ui";

type Fmt = "image/jpeg" | "image/png" | "image/webp";
const EXT: Record<Fmt, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(`${file.name}: unsupported or corrupted image`);
  }
}

export async function renderImage(file: File, opts: { fmt: Fmt; quality: number; w?: number; h?: number }) {
  const img = await loadImage(file);
  const w = Math.max(1, Math.round(opts.w || img.naturalWidth));
  const h = Math.max(1, Math.round(opts.h || img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  if (opts.fmt === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(img.src);
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, opts.fmt, opts.quality));
  if (!blob) throw new Error("Your browser could not encode this format");
  return { blob, w, h, ow: img.naturalWidth, oh: img.naturalHeight };
}

const base = (n: string) => n.replace(/\.[^.]+$/, "");
type Item = { file: File; out?: Blob; url?: string; w?: number; h?: number; err?: string };

function FormatPicker({ fmt, setFmt, allowKeep }: { fmt: Fmt | "keep"; setFmt: (f: Fmt | "keep") => void; allowKeep?: boolean }) {
  return (
    <div className="ft-chips" role="group" aria-label="Output format">
      {allowKeep && <button type="button" className="ft-chip" aria-pressed={fmt === "keep"} onClick={() => setFmt("keep")}>Same as input</button>}
      {(["image/jpeg", "image/webp", "image/png"] as Fmt[]).map((f) => (
        <button key={f} type="button" className="ft-chip" aria-pressed={fmt === f} onClick={() => setFmt(f)}>{EXT[f].toUpperCase()}</button>
      ))}
    </div>
  );
}

function Results({ items, ext }: { items: Item[]; ext: (i: Item) => string }) {
  if (!items.length) return null;
  const done = items.filter((i) => i.out);
  return (
    <>
      <ul className="ft-list">
        {items.map((it, k) => (
          <li key={k}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {it.url ? <img src={it.url} alt="" /> : null}
            <span className="grow">
              <b>{it.file.name}</b>
              <br />
              <span className="ft-muted">
                {it.err ? <span className="ft-err">{it.err}</span> : it.out ? (
                  <>{fmtBytes(it.file.size)} → <b>{fmtBytes(it.out.size)}</b>{" "}
                    ({it.out.size <= it.file.size ? `−${Math.round((1 - it.out.size / it.file.size) * 100)}%` : `+${Math.round((it.out.size / it.file.size - 1) * 100)}% — larger, keep your original or pick JPG/WebP`}) · {it.w}×{it.h}</>
                ) : "Processing…"}
              </span>
            </span>
            {it.out && <button type="button" className="ft-btn sm primary" onClick={() => downloadBlob(it.out!, `${base(it.file.name)}.${ext(it)}`)}>⬇ Download</button>}
          </li>
        ))}
      </ul>
      {done.length > 1 && (
        <button type="button" className="ft-btn" style={{ marginTop: ".6rem" }} onClick={() => done.forEach((it, i) => setTimeout(() => downloadBlob(it.out!, `${base(it.file.name)}.${ext(it)}`), i * 300))}>⬇ Download all ({done.length})</button>
      )}
    </>
  );
}

function useBatch(files: File[], deps: unknown[], fn: (f: File) => Promise<{ blob: Blob; w: number; h: number }>) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    let off = false;
    const urls: string[] = [];
    setItems(files.map((file) => ({ file })));
    (async () => {
      for (let i = 0; i < files.length; i++) {
        try {
          const r = await fn(files[i]);
          const url = URL.createObjectURL(r.blob);
          urls.push(url);
          if (!off) setItems((p) => p.map((x, k) => (k === i ? { ...x, out: r.blob, url, w: r.w, h: r.h } : x)));
        } catch (e) {
          if (!off) setItems((p) => p.map((x, k) => (k === i ? { ...x, err: (e as Error).message } : x)));
        }
      }
    })();
    return () => { off = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [files, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return items;
}

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif";
const fmtOf = (f: File): Fmt => (f.type === "image/png" ? "image/png" : f.type === "image/webp" ? "image/webp" : "image/jpeg");

export function ImageCompressor() {
  const [files, setFiles] = useState<File[]>([]);
  const [q, setQ] = useState(0.75);
  const [fmt, setFmt] = useState<Fmt | "keep">("keep");
  const [maxW, setMaxW] = useState("");
  const [dq, setDq] = useState(q);
  useEffect(() => { const t = setTimeout(() => setDq(q), 250); return () => clearTimeout(t); }, [q]);
  const items = useBatch(files, [dq, fmt, maxW], async (f) => {
    const outFmt = fmt === "keep" ? fmtOf(f) : fmt;
    const img = await loadImage(f);
    const mw = parseInt(maxW, 10);
    const scale = mw > 0 && img.naturalWidth > mw ? mw / img.naturalWidth : 1;
    URL.revokeObjectURL(img.src);
    return renderImage(f, { fmt: outFmt, quality: dq, w: img.naturalWidth * scale, h: img.naturalHeight * scale });
  });
  return (
    <div>
      <FileDrop accept={ACCEPT} multiple onFiles={setFiles} />
      <div className="ft-row" style={{ marginTop: "1rem" }}>
        <label className="ft-field">Quality: {Math.round(q * 100)}%<input type="range" min={0.1} max={1} step={0.05} value={q} onChange={(e) => setQ(+e.target.value)} /></label>
        <label className="ft-field" style={{ flex: "0 1 180px" }}>Max width (px, optional)<input inputMode="numeric" value={maxW} onChange={(e) => setMaxW(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 1600" /></label>
      </div>
      <FormatPicker fmt={fmt} setFmt={setFmt} allowKeep />
      {(fmt === "image/png" || (fmt === "keep" && files.some((f) => f.type === "image/png"))) && <p className="ft-muted">PNG is lossless — quality has no effect. Choose JPG/WebP for big savings.</p>}
      <Results items={items} ext={(it) => EXT[fmt === "keep" ? fmtOf(it.file) : fmt]} />
    </div>
  );
}

export function ImageResizer() {
  const [file, setFile] = useState<File | null>(null);
  const [dim, setDim] = useState<{ w: number; h: number } | null>(null);
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [lock, setLock] = useState(true);
  const [fmt, setFmt] = useState<Fmt | "keep">("keep");
  const [q, setQ] = useState(0.9);
  const [files, setFiles] = useState<File[]>([]);
  const [go, setGo] = useState(0);
  useEffect(() => {
    if (!file) return;
    loadImage(file).then((img) => { setDim({ w: img.naturalWidth, h: img.naturalHeight }); setW(String(img.naturalWidth)); setH(String(img.naturalHeight)); URL.revokeObjectURL(img.src); }).catch(() => setDim(null));
  }, [file]);
  const setWidth = (v: string) => { setW(v); if (lock && dim && +v > 0) setH(String(Math.round((+v * dim.h) / dim.w))); };
  const setHeight = (v: string) => { setH(v); if (lock && dim && +v > 0) setW(String(Math.round((+v * dim.w) / dim.h))); };
  const pct = (p: number) => dim && (setW(String(Math.round(dim.w * p))), setH(String(Math.round(dim.h * p))));
  const items = useBatch(files, [go], (f) => renderImage(f, { fmt: fmt === "keep" ? fmtOf(f) : fmt, quality: q, w: +w, h: +h }));
  const valid = +w > 0 && +h > 0 && +w <= 16000 && +h <= 16000;
  return (
    <div>
      <FileDrop accept={ACCEPT} onFiles={(f) => (setFile(f[0]), setFiles([]))} />
      {file && dim && (
        <>
          <p className="ft-muted">Original: {dim.w}×{dim.h} · {fmtBytes(file.size)}</p>
          <div className="ft-row">
            <label className="ft-field">Width (px)<input inputMode="numeric" value={w} onChange={(e) => setWidth(e.target.value.replace(/\D/g, ""))} /></label>
            <button type="button" className="ft-btn" aria-pressed={lock} onClick={() => setLock(!lock)} title="Keep aspect ratio">{lock ? "🔒" : "🔓"}</button>
            <label className="ft-field">Height (px)<input inputMode="numeric" value={h} onChange={(e) => setHeight(e.target.value.replace(/\D/g, ""))} /></label>
          </div>
          <div className="ft-chips">{[0.25, 0.5, 0.75, 2].map((p) => <button key={p} type="button" className="ft-chip" onClick={() => pct(p)}>{p * 100}%</button>)}
            {[[1280, 720], [1080, 1080], [1200, 630], [600, 600]].map(([a, b]) => <button key={a + "x" + b} type="button" className="ft-chip" onClick={() => (setLock(false), setW(String(a)), setH(String(b)))}>{a}×{b}</button>)}
          </div>
          <FormatPicker fmt={fmt} setFmt={setFmt} allowKeep />
          <label className="ft-field">Quality (JPG/WebP): {Math.round(q * 100)}%<input type="range" min={0.1} max={1} step={0.05} value={q} onChange={(e) => setQ(+e.target.value)} /></label>
          {!valid && <p className="ft-err">Enter a width and height between 1 and 16000 px.</p>}
          <button type="button" className="ft-btn primary" style={{ marginTop: ".8rem" }} disabled={!valid} onClick={() => (setFiles([file]), setGo(go + 1))}>Resize image</button>
          <Results items={items} ext={(it) => EXT[fmt === "keep" ? fmtOf(it.file) : fmt]} />
        </>
      )}
      {file && !dim && <p className="ft-err">Could not read this image.</p>}
    </div>
  );
}

export function ImageConverter() {
  const [files, setFiles] = useState<File[]>([]);
  const [fmt, setFmt] = useState<Fmt | "keep">("image/jpeg");
  const items = useBatch(files, [fmt], (f) => renderImage(f, { fmt: fmt as Fmt, quality: 0.92 }));
  return (
    <div>
      <FormatPicker fmt={fmt} setFmt={setFmt} />
      <FileDrop accept={ACCEPT} multiple onFiles={setFiles} />
      <Results items={items} ext={() => EXT[fmt as Fmt]} />
    </div>
  );
}
