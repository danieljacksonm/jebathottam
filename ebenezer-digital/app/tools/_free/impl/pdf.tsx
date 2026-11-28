"use client";

import { useState } from "react";
import { FileDrop, downloadBlob, fmtBytes, loadScript } from "../ui";
import { parseRanges } from "./logic";

async function pdfLib(): Promise<any> {
  await loadScript("pdf-lib.min.js");
  return (window as any).PDFLib;
}
async function openPdf(PDFLib: any, file: File) {
  try {
    return await PDFLib.PDFDocument.load(await file.arrayBuffer());
  } catch (e) {
    const m = String((e as Error).message || e);
    throw new Error(/encrypt/i.test(m) ? `${file.name} is password-protected. Unlock it first.` : `${file.name} is not a valid PDF.`);
  }
}
const pdfBlob = (bytes: Uint8Array) => new Blob([bytes as BlobPart], { type: "application/pdf" });
const base = (n: string) => n.replace(/\.pdf$/i, "");

export function PdfMerge() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const move = (i: number, d: number) => setFiles((p) => { const a = [...p]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const merge = async () => {
    setBusy(true); setMsg({});
    try {
      const PDFLib = await pdfLib();
      const out = await PDFLib.PDFDocument.create();
      let pages = 0;
      for (const f of files) {
        const src = await openPdf(PDFLib, f);
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p: unknown) => out.addPage(p));
        pages += copied.length;
      }
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(pdfBlob(bytes), "merged.pdf");
      setMsg({ ok: `Merged ${files.length} files · ${pages} pages · ${fmtBytes(bytes.length)}` });
    } catch (e) { setMsg({ err: (e as Error).message }); }
    setBusy(false);
  };
  return (
    <div>
      <FileDrop accept="application/pdf,.pdf" multiple onFiles={(f) => setFiles((p) => [...p, ...f])}>Add PDF files</FileDrop>
      <ul className="ft-list">
        {files.map((f, i) => (
          <li key={i + f.name}>
            <b>{i + 1}.</b><span className="grow">{f.name} <span className="ft-muted">({fmtBytes(f.size)})</span></span>
            <button type="button" className="ft-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
            <button type="button" className="ft-btn sm" onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label="Move down">↓</button>
            <button type="button" className="ft-btn sm" onClick={() => setFiles((p) => p.filter((_, k) => k !== i))} aria-label="Remove">✕</button>
          </li>
        ))}
      </ul>
      <button type="button" className="ft-btn primary" style={{ marginTop: ".8rem" }} disabled={files.length < 2 || busy} onClick={merge}>{busy ? "Merging…" : `Merge ${files.length || ""} PDFs`}</button>
      {files.length === 1 && <p className="ft-muted">Add at least one more PDF.</p>}
      {msg.ok && <p className="ft-ok">✓ {msg.ok}</p>}
      {msg.err && <p className="ft-err" role="alert">{msg.err}</p>}
    </div>
  );
}

export function PdfSplit() {
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(0);
  const [spec, setSpec] = useState("1");
  const [mode, setMode] = useState<"range" | "each">("range");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const pick = async (f: File) => {
    setFile(f); setMsg({}); setCount(0);
    try { const d = await openPdf(await pdfLib(), f); setCount(d.getPageCount()); setSpec(`1-${Math.min(d.getPageCount(), 3)}`); } catch (e) { setMsg({ err: (e as Error).message }); }
  };
  const run = async () => {
    if (!file) return;
    setBusy(true); setMsg({});
    try {
      const PDFLib = await pdfLib();
      const src = await openPdf(PDFLib, file);
      if (mode === "range") {
        const idx = parseRanges(spec, count);
        const out = await PDFLib.PDFDocument.create();
        (await out.copyPages(src, idx)).forEach((p: unknown) => out.addPage(p));
        const b = await out.save({ useObjectStreams: true });
        downloadBlob(pdfBlob(b), `${base(file.name)}-pages-${spec.replace(/[^\d,-]/g, "").replace(/,/g, "_")}.pdf`);
        setMsg({ ok: `Extracted ${idx.length} page(s)` });
      } else {
        for (let i = 0; i < count; i++) {
          const out = await PDFLib.PDFDocument.create();
          const [p] = await out.copyPages(src, [i]);
          out.addPage(p);
          const b = await out.save();
          await new Promise((r) => setTimeout(r, 250));
          downloadBlob(pdfBlob(b), `${base(file.name)}-page-${i + 1}.pdf`);
        }
        setMsg({ ok: `Split into ${count} files (allow multiple downloads if your browser asks)` });
      }
    } catch (e) { setMsg({ err: (e as Error).message }); }
    setBusy(false);
  };
  let rangeErr = "";
  if (count && mode === "range") { try { parseRanges(spec, count); } catch (e) { rangeErr = (e as Error).message; } }
  return (
    <div>
      <FileDrop accept="application/pdf,.pdf" onFiles={(f) => pick(f[0])} />
      {file && count > 0 && (
        <>
          <p>{file.name} · <b>{count} pages</b> · {fmtBytes(file.size)}</p>
          <div className="ft-chips">
            <button type="button" className="ft-chip" aria-pressed={mode === "range"} onClick={() => setMode("range")}>Extract pages</button>
            <button type="button" className="ft-chip" aria-pressed={mode === "each"} onClick={() => setMode("each")}>Every page → separate PDF</button>
          </div>
          {mode === "range" && <label className="ft-field">Pages (e.g. 1-3,5,8-end)<input value={spec} onChange={(e) => setSpec(e.target.value)} /></label>}
          {rangeErr && <p className="ft-err">{rangeErr}</p>}
          <button type="button" className="ft-btn primary" style={{ marginTop: ".8rem" }} disabled={busy || !!rangeErr} onClick={run}>{busy ? "Working…" : "Split PDF"}</button>
        </>
      )}
      {msg.ok && <p className="ft-ok">✓ {msg.ok}</p>}
      {msg.err && <p className="ft-err" role="alert">{msg.err}</p>}
    </div>
  );
}

export function PdfCompress() {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"lossless" | "strong">("lossless");
  const [q, setQ] = useState(0.6);
  const [dpi, setDpi] = useState(110);
  const [busy, setBusy] = useState("");
  const [res, setRes] = useState<{ blob?: Blob; err?: string }>({});
  const run = async () => {
    if (!file) return;
    setRes({}); setBusy("Starting…");
    try {
      const PDFLib = await pdfLib();
      let out: Uint8Array;
      if (mode === "lossless") {
        const doc = await openPdf(PDFLib, file);
        doc.setProducer("Ebenezer Tools"); doc.setCreator("Ebenezer Tools");
        out = await doc.save({ useObjectStreams: true, addDefaultPage: false });
      } else {
        await loadScript("pdf.min.js");
        const pdfjs = (window as any).pdfjsLib;
        pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/free-tools/pdf.worker.min.js";
        let src: any;
        try { src = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; } catch (e) { throw new Error(/password/i.test(String(e)) ? "This PDF is password-protected." : "Not a valid PDF."); }
        const doc = await PDFLib.PDFDocument.create();
        for (let i = 1; i <= src.numPages; i++) {
          setBusy(`Page ${i} / ${src.numPages}…`);
          const page = await src.getPage(i);
          const vp1 = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: dpi / 72 });
          const c = document.createElement("canvas");
          c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/jpeg", q));
          const jpg = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
          const p = doc.addPage([vp1.width, vp1.height]);
          p.drawImage(jpg, { x: 0, y: 0, width: vp1.width, height: vp1.height });
          page.cleanup();
        }
        out = await doc.save({ useObjectStreams: true });
      }
      setRes({ blob: pdfBlob(out) });
    } catch (e) { setRes({ err: (e as Error).message }); }
    setBusy("");
  };
  return (
    <div>
      <FileDrop accept="application/pdf,.pdf" onFiles={(f) => (setFile(f[0]), setRes({}))} />
      {file && (
        <>
          <p>{file.name} · {fmtBytes(file.size)}</p>
          <div className="ft-chips">
            <button type="button" className="ft-chip" aria-pressed={mode === "lossless"} onClick={() => setMode("lossless")}>Lossless (keeps text)</button>
            <button type="button" className="ft-chip" aria-pressed={mode === "strong"} onClick={() => setMode("strong")}>Strong (for scans)</button>
          </div>
          {mode === "strong" && (
            <div className="ft-row">
              <label className="ft-field">Image quality: {Math.round(q * 100)}%<input type="range" min={0.2} max={0.95} step={0.05} value={q} onChange={(e) => setQ(+e.target.value)} /></label>
              <label className="ft-field">Resolution<select value={dpi} onChange={(e) => setDpi(+e.target.value)}><option value={72}>72 dpi (smallest)</option><option value={110}>110 dpi (screen)</option><option value={150}>150 dpi (print)</option><option value={200}>200 dpi (sharp)</option></select></label>
            </div>
          )}
          <button type="button" className="ft-btn primary" style={{ marginTop: ".8rem" }} disabled={!!busy} onClick={run}>{busy || "Compress PDF"}</button>
          {res.err && <p className="ft-err" role="alert">{res.err}</p>}
          {res.blob && (
            <div className="ft-out" style={{ marginTop: "1rem" }}>
              <p style={{ margin: 0 }}>{fmtBytes(file.size)} → <b>{fmtBytes(res.blob.size)}</b>{" "}
                {res.blob.size < file.size ? <span className="ft-ok">(−{Math.round((1 - res.blob.size / file.size) * 100)}%)</span> : <span className="ft-err">(no saving — keep your original{mode === "lossless" ? ", or try Strong mode" : ", or lower quality/resolution"})</span>}</p>
              <button type="button" className="ft-btn primary" style={{ marginTop: ".6rem" }} onClick={() => downloadBlob(res.blob!, `${base(file.name)}-compressed.pdf`)}>⬇ Download</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
