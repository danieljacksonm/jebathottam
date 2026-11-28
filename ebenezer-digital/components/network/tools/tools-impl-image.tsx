"use client";

import { useState } from "react";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { tx } from "@/lib/network/i18n";
import qrcode from "./vendor/qrcode";
import {
  Check,
  CopyButton,
  ErrorMsg,
  Field,
  GhostBtn,
  ImagePicker,
  Options,
  Panel,
  PrimaryBtn,
  Stats,
  Toolbar,
  downloadDataUrl,
  downloadText,
  parseNum,
  useImageFile,
  useNxT,
} from "./tool-ui";

type QrLevel = "L" | "M" | "Q" | "H";

/** QR matrix via the vendored, spec-complete qrcode-generator (versions 1–40, UTF-8). */
function generateQrMatrix(text: string, level: QrLevel): boolean[][] {
  const qr = qrcode(0, level);
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

function matrixToCanvas(matrix: boolean[][], size: number, fg: string, bg: string, margin = 4): HTMLCanvasElement {
  const n = matrix.length;
  const scale = Math.max(1, Math.floor(size / (n + margin * 2)));
  const dim = (n + margin * 2) * scale;
  const canvas = document.createElement("canvas");
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = fg;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
    }
  }
  return canvas;
}

function matrixToSvg(matrix: boolean[][], fg: string, bg: string, margin = 4): string {
  const n = matrix.length;
  const dim = n + margin * 2;
  let path = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (matrix[r][c]) path += `M${c + margin} ${r + margin}h1v1h-1z`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="1024" height="1024" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/><path fill="${fg}" d="${path}"/></svg>`;
}

/** WCAG relative luminance contrast — QR scanners need strong dark-on-light contrast. */
function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const h = hex.replace("#", "");
    const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const [r, g, bl] = v.map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const QR_PRESETS = [
  { value: "text", label: tx("Text or link") },
  { value: "wifi", label: tx("Wi-Fi network") },
  { value: "phone", label: tx("Phone number") },
  { value: "email", label: tx("Email") },
  { value: "upi", label: tx("UPI payment (India)") },
] as const;

function escWifi(s: string) {
  return s.replace(/([\\;,:"])/g, "\\$1");
}

export function QrCodeGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [kind, setKind] = useState<(typeof QR_PRESETS)[number]["value"]>("text");
  const [text, setText] = useState("https://ebenezerdigital.com");
  const [ssid, setSsid] = useState("");
  const [pass, setPass] = useState("");
  const [sec, setSec] = useState("WPA");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [upiId, setUpiId] = useState("");
  const [upiName, setUpiName] = useState("");
  const [upiAmount, setUpiAmount] = useState("");
  const [level, setLevel] = useState<QrLevel>("M");
  const [size, setSize] = useState(512);
  const [fg, setFg] = useState("#0b1220");
  const [bg, setBg] = useState("#ffffff");
  const [dataUrl, setDataUrl] = useState("");
  const [svg, setSvg] = useState("");
  const [payload, setPayload] = useState("");
  const [error, setError] = useState("");

  const fail = (msg: string): null => {
    setError(msg);
    return null;
  };

  const buildPayload = (): string | null => {
    if (kind === "text") {
      if (!text.trim()) return fail("Enter text or a URL.");
      return text.trim();
    }
    if (kind === "wifi") {
      if (!ssid.trim()) return fail("Enter the Wi-Fi network name (SSID).");
      if (sec !== "nopass" && !pass) return fail("Enter the Wi-Fi password, or choose “No password”.");
      return `WIFI:T:${sec === "nopass" ? "nopass" : sec};S:${escWifi(ssid.trim())};${sec === "nopass" ? "" : `P:${escWifi(pass)};`};`;
    }
    if (kind === "phone") {
      const p = phone.replace(/[^\d+]/g, "");
      if (p.replace(/\D/g, "").length < 6) return fail("Enter a valid phone number.");
      return `tel:${p}`;
    }
    if (kind === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return fail("Enter a valid email address.");
      return `mailto:${email.trim()}${subject.trim() ? `?subject=${encodeURIComponent(subject.trim())}` : ""}`;
    }
    if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) return fail("Enter a valid UPI ID (for example name@okbank).");
    const amt = parseNum(upiAmount);
    if (upiAmount.trim() && (amt == null || amt <= 0)) return fail("Amount must be a positive number.");
    const params = new URLSearchParams({ pa: upiId.trim(), cu: "INR" });
    if (upiName.trim()) params.set("pn", upiName.trim());
    if (amt) params.set("am", amt.toFixed(2));
    return `upi://pay?${params.toString()}`;
  };

  const generate = () => {
    const value = buildPayload();
    if (!value) {
      setDataUrl("");
      setSvg("");
      return;
    }
    if (contrastRatio(fg, bg) < 3) {
      setError("Colours are too similar to scan reliably. Use a dark code on a light background.");
      setDataUrl("");
      setSvg("");
      return;
    }
    try {
      const matrix = generateQrMatrix(value, level);
      setDataUrl(matrixToCanvas(matrix, size, fg, bg).toDataURL("image/png"));
      setSvg(matrixToSvg(matrix, fg, bg));
      setPayload(value);
      setError("");
      trackNetworkEvent("tool_complete", { tool: slug, action: "generate", kind });
    } catch {
      setDataUrl("");
      setSvg("");
      setError("That content is too long for a QR code. Shorten it or use a lower error-correction level.");
    }
  };

  return (
    <Panel>
      <Field label="QR code type">
        <select className="nx-select" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <Options items={QR_PRESETS} />
        </select>
      </Field>
      {kind === "text" ? (
        <Field label="Text / URL">
          <textarea className="nx-textarea" style={{ minHeight: 100 }} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      ) : null}
      {kind === "wifi" ? (
        <>
          <Field label="Network name (SSID)">
            <input className="nx-input" value={ssid} onChange={(e) => setSsid(e.target.value)} autoComplete="off" />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <Field label="Password">
              <input className="nx-input" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" disabled={sec === "nopass"} />
            </Field>
            <Field label="Security">
              <select className="nx-select" value={sec} onChange={(e) => setSec(e.target.value)}>
                <Options items={[{ value: "WPA", label: "WPA/WPA2/WPA3" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: tx("No password") }]} />
              </select>
            </Field>
          </div>
        </>
      ) : null}
      {kind === "phone" ? (
        <Field label="Phone number (with country code)">
          <input className="nx-input" inputMode="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      ) : null}
      {kind === "email" ? (
        <>
          <Field label="Email address">
            <input className="nx-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Subject (optional)">
            <input className="nx-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>
        </>
      ) : null}
      {kind === "upi" ? (
        <>
          <Field label="UPI ID">
            <input className="nx-input" placeholder="name@okbank" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <Field label="Payee name (optional)">
              <input className="nx-input" value={upiName} onChange={(e) => setUpiName(e.target.value)} />
            </Field>
            <Field label="Amount ₹ (optional)">
              <input className="nx-input" inputMode="decimal" value={upiAmount} onChange={(e) => setUpiAmount(e.target.value)} />
            </Field>
          </div>
        </>
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.75rem" }}>
        <Field label="Error correction">
          <select className="nx-select" value={level} onChange={(e) => setLevel(e.target.value as QrLevel)}>
            <Options
              items={[
                { value: "L", label: tx("Low (7%) — most capacity") },
                { value: "M", label: tx("Medium (15%) — recommended") },
                { value: "Q", label: tx("High (25%)") },
                { value: "H", label: tx("Highest (30%) — for print/logos") },
              ]}
            />
          </select>
        </Field>
        <Field label="Size">
          <select className="nx-select" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {[256, 512, 1024].map((v) => (
              <option key={v} value={v}>
                {v} px
              </option>
            ))}
          </select>
        </Field>
        <Field label="Code colour">
          <input className="nx-input" type="color" value={fg} onChange={(e) => setFg(e.target.value)} style={{ height: 44, padding: 4 }} />
        </Field>
        <Field label="Background">
          <input className="nx-input" type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ height: 44, padding: 4 }} />
        </Field>
      </div>
      <Toolbar>
        <PrimaryBtn onClick={generate}>Generate</PrimaryBtn>
        <GhostBtn
          disabled={!dataUrl}
          onClick={() => {
            downloadDataUrl("qrcode.png", dataUrl);
            trackNetworkEvent("download", { tool: slug, format: "png" });
          }}
        >
          Download PNG
        </GhostBtn>
        <GhostBtn
          disabled={!svg}
          onClick={() => {
            downloadText("qrcode.svg", svg, "image/svg+xml");
            trackNetworkEvent("download", { tool: slug, format: "svg" });
          }}
        >
          Download SVG
        </GhostBtn>
        <CopyButton text={payload} slug={slug} label="Copy encoded text" />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {dataUrl ? (
        <div style={{ marginTop: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl} alt={t("QR code")} style={{ width: 280, maxWidth: "100%", borderRadius: 8, background: bg }} />
          <p className="nx-hint">{t("Test the code with your phone camera before printing it.")}</p>
        </div>
      ) : null}
    </Panel>
  );
}

type OutMime = "image/jpeg" | "image/png" | "image/webp";

const EXT: Record<OutMime, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function kb(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Draw → encode. JPEG has no alpha, so transparent pixels get a white backdrop instead of black. */
function encodeImage(
  img: HTMLImageElement,
  opts: { width?: number; height?: number; maxSide?: number; mime: OutMime; quality?: number }
): Promise<Blob> {
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (opts.width && opts.height) {
    w = opts.width;
    h = opts.height;
  } else if (opts.maxSide && Math.max(w, h) > opts.maxSide) {
    const scale = opts.maxSide / Math.max(w, h);
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas"));
  if (opts.mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("encode"));
        // Browsers without WebP encoding silently fall back to PNG — report that honestly.
        if (blob.type !== opts.mime) return reject(new Error("unsupported"));
        resolve(blob);
      },
      opts.mime,
      opts.quality
    );
  });
}

function useBlobUrl() {
  const [url, setUrl] = useState("");
  const set = (blob: Blob | null) => {
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return blob ? URL.createObjectURL(blob) : "";
    });
  };
  return [url, set] as const;
}

function baseName(file: File | null): string {
  return (file?.name || "image").replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "-").slice(0, 60) || "image";
}

export function ImageCompressor({ slug }: { slug: string }) {
  const t = useNxT();
  const { preview, error, img, file, onFile } = useImageFile(slug);
  const [quality, setQuality] = useState(0.75);
  const [format, setFormat] = useState<"auto" | OutMime>("auto");
  const [maxSide, setMaxSide] = useState("2560");
  const [busy, setBusy] = useState(false);
  const [outUrl, setOutUrl] = useBlobUrl();
  const [out, setOut] = useState<{ size: number; mime: OutMime; w: number; h: number } | null>(null);
  const [runError, setRunError] = useState("");

  const run = async () => {
    if (!img || !file) return;
    trackNetworkEvent("tool_started", { tool: slug });
    setBusy(true);
    setRunError("");
    const mime: OutMime =
      format !== "auto" ? format : file.type === "image/png" ? "image/webp" : (file.type as OutMime) || "image/jpeg";
    const side = parseNum(maxSide);
    try {
      let blob: Blob;
      try {
        blob = await encodeImage(img, { mime, quality, maxSide: side && side > 0 ? side : undefined });
      } catch (e) {
        if (e instanceof Error && e.message === "unsupported" && mime === "image/webp") {
          blob = await encodeImage(img, { mime: "image/jpeg", quality, maxSide: side && side > 0 ? side : undefined });
        } else throw e;
      }
      const scale = side && Math.max(img.naturalWidth, img.naturalHeight) > side ? side / Math.max(img.naturalWidth, img.naturalHeight) : 1;
      setOut({
        size: blob.size,
        mime: blob.type as OutMime,
        w: Math.round(img.naturalWidth * scale),
        h: Math.round(img.naturalHeight * scale),
      });
      setOutUrl(blob);
      trackNetworkEvent("tool_complete", { tool: slug, action: "compress" });
    } catch {
      setRunError("We couldn't process this image. Please make sure it is a valid JPG, PNG or WebP and try again.");
      setOut(null);
      setOutUrl(null);
    } finally {
      setBusy(false);
    }
  };

  const saved = out && file ? Math.round((1 - out.size / file.size) * 100) : 0;

  return (
    <Panel>
      <ImagePicker onFile={onFile} error={error} preview={preview} />
      {img && file ? (
        <Stats
          items={[
            { label: "Format", value: file.type.replace("image/", "").toUpperCase() },
            { label: "Dimensions", value: `${img.naturalWidth}×${img.naturalHeight}px` },
            { label: "File size", value: kb(file.size) },
          ]}
        />
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.75rem", marginTop: "0.75rem" }}>
        <Field label="Output format">
          <select className="nx-select" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
            <Options
              items={[
                { value: "auto", label: tx("Automatic (best for this file)") },
                { value: "image/jpeg", label: "JPEG" },
                { value: "image/webp", label: "WebP" },
                { value: "image/png", label: tx("PNG (lossless)") },
              ]}
            />
          </select>
        </Field>
        <Field label="Longest side (px)" hint="Large photos are scaled down to this size. Leave empty to keep the original size.">
          <input className="nx-input" inputMode="numeric" value={maxSide} onChange={(e) => setMaxSide(e.target.value)} />
        </Field>
      </div>
      <Field label={t("Compression quality ({q}%)", { q: Math.round(quality * 100) })}>
        <input
          className="nx-input"
          type="range"
          min={0.1}
          max={0.95}
          step={0.05}
          value={quality}
          disabled={format === "image/png"}
          onChange={(e) => setQuality(Number(e.target.value))}
        />
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={run} disabled={!img || busy}>
          {busy ? t("Compressing…") : t("Compress")}
        </PrimaryBtn>
        <GhostBtn
          disabled={!outUrl || !out}
          onClick={() => {
            if (!out) return;
            downloadDataUrl(`${baseName(file)}-compressed.${EXT[out.mime]}`, outUrl);
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
      </Toolbar>
      <ErrorMsg>{runError}</ErrorMsg>
      {out && file ? (
        <>
          <Stats
            items={[
              { label: "Before", value: kb(file.size) },
              { label: "After", value: `${kb(out.size)} · ${EXT[out.mime].toUpperCase()}` },
              { label: "Saved", value: saved > 0 ? `${saved}%` : "0%" },
              { label: "Dimensions", value: `${out.w}×${out.h}px` },
            ]}
          />
          {saved <= 0 ? (
            <p className="nx-hint">{t("This file is already well optimised — keep the original, or lower the quality and try again.")}</p>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outUrl} alt={t("Compressed preview")} style={{ maxWidth: "100%", marginTop: 12, borderRadius: 12 }} />
        </>
      ) : null}
    </Panel>
  );
}

export function ImageResizer({ slug }: { slug: string }) {
  const t = useNxT();
  const { preview, error, img, file, onFile } = useImageFile(slug);
  const [w, setW] = useState("800");
  const [h, setH] = useState("600");
  const [keep, setKeep] = useState(true);
  const [outUrl, setOutUrl] = useBlobUrl();
  const [out, setOut] = useState<{ size: number; mime: OutMime; w: number; h: number } | null>(null);
  const [err, setErr] = useState("");

  const ratio = img ? img.naturalHeight / img.naturalWidth : 0;
  const onWidth = (v: string) => {
    setW(v);
    const n = parseNum(v);
    if (keep && img && n && n > 0) setH(String(Math.max(1, Math.round(n * ratio))));
  };
  const onHeight = (v: string) => {
    setH(v);
    const n = parseNum(v);
    if (keep && img && n && n > 0) setW(String(Math.max(1, Math.round(n / ratio))));
  };

  const run = async () => {
    if (!img || !file) return;
    const width = parseNum(w);
    const height = parseNum(h);
    if (width == null || width < 1 || width > 10000 || !Number.isInteger(width)) {
      setErr("Width must be a whole number between 1 and 10000.");
      return;
    }
    if (height == null || height < 1 || height > 10000 || !Number.isInteger(height)) {
      setErr("Height must be a whole number between 1 and 10000.");
      return;
    }
    const mime = (["image/jpeg", "image/png", "image/webp"].includes(file.type) ? file.type : "image/png") as OutMime;
    try {
      const blob = await encodeImage(img, { width, height, mime, quality: 0.92 });
      setOut({ size: blob.size, mime, w: width, h: height });
      setOutUrl(blob);
      setErr("");
      trackNetworkEvent("tool_complete", { tool: slug, action: "resize" });
    } catch {
      setErr("Resize failed. Try a smaller size or another image.");
    }
  };

  const upscale = img && (parseNum(w) || 0) > img.naturalWidth;

  return (
    <Panel>
      <ImagePicker onFile={onFile} error={error} preview={preview} />
      {img ? (
        <p className="nx-hint">{t("Original size: {w}×{h}px", { w: img.naturalWidth, h: img.naturalHeight })}</p>
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
        <Field label="Width (px)">
          <input className="nx-input" inputMode="numeric" value={w} onChange={(e) => onWidth(e.target.value)} />
        </Field>
        <Field label="Height (px)">
          <input className="nx-input" inputMode="numeric" value={h} onChange={(e) => onHeight(e.target.value)} />
        </Field>
      </div>
      <Check
        checked={keep}
        onChange={(v) => {
          setKeep(v);
          const n = parseNum(w);
          if (v && img && n) setH(String(Math.max(1, Math.round(n * ratio))));
        }}
        label="Keep aspect ratio"
      />
      {upscale ? <p className="nx-hint">{t("Making an image larger than its original size can look blurry.")}</p> : null}
      <Toolbar>
        <PrimaryBtn onClick={run} disabled={!img}>
          Resize
        </PrimaryBtn>
        <GhostBtn
          disabled={!outUrl || !out}
          onClick={() => {
            if (!out) return;
            downloadDataUrl(`${baseName(file)}-${out.w}x${out.h}.${EXT[out.mime]}`, outUrl);
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
      </Toolbar>
      <ErrorMsg>{err}</ErrorMsg>
      {out ? (
        <>
          <Stats
            items={[
              { label: "New size", value: `${out.w}×${out.h}px` },
              { label: "File size", value: kb(out.size) },
              { label: "Format", value: EXT[out.mime].toUpperCase() },
            ]}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outUrl} alt={t("Resized image")} style={{ maxWidth: "100%", marginTop: 12, borderRadius: 12 }} />
        </>
      ) : null}
    </Panel>
  );
}

export function ImageConverter({ slug }: { slug: string }) {
  const t = useNxT();
  const { preview, error, img, file, onFile } = useImageFile(slug);
  const [fmt, setFmt] = useState<OutMime>("image/webp");
  const [quality, setQuality] = useState(0.9);
  const [outUrl, setOutUrl] = useBlobUrl();
  const [out, setOut] = useState<{ size: number; mime: OutMime } | null>(null);
  const [err, setErr] = useState("");

  const run = async () => {
    if (!img) return;
    try {
      const blob = await encodeImage(img, { mime: fmt, quality });
      setOut({ size: blob.size, mime: fmt });
      setOutUrl(blob);
      setErr("");
      trackNetworkEvent("tool_complete", { tool: slug, action: "convert", format: fmt });
    } catch (e) {
      setErr(
        e instanceof Error && e.message === "unsupported"
          ? "Your browser can't create this format. Try Chrome or Edge, or pick another format."
          : "Conversion failed. Try another image."
      );
      setOut(null);
      setOutUrl(null);
    }
  };

  return (
    <Panel>
      <ImagePicker onFile={onFile} error={error} preview={preview} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.75rem", marginTop: "0.75rem" }}>
        <Field label="Output format">
          <select className="nx-select" value={fmt} onChange={(e) => setFmt(e.target.value as OutMime)}>
            <Options
              items={[
                { value: "image/webp", label: tx("WebP (smallest for the web)") },
                { value: "image/jpeg", label: tx("JPEG (photos, works everywhere)") },
                { value: "image/png", label: tx("PNG (lossless, keeps transparency)") },
              ]}
            />
          </select>
        </Field>
        <Field label={t("Quality ({q}%)", { q: Math.round(quality * 100) })}>
          <input
            className="nx-input"
            type="range"
            min={0.5}
            max={1}
            step={0.05}
            value={quality}
            disabled={fmt === "image/png"}
            onChange={(e) => setQuality(Number(e.target.value))}
          />
        </Field>
      </div>
      {fmt === "image/jpeg" && file?.type === "image/png" ? (
        <p className="nx-hint">{t("JPEG has no transparency — transparent areas become white.")}</p>
      ) : null}
      <Toolbar>
        <PrimaryBtn onClick={run} disabled={!img}>
          Convert
        </PrimaryBtn>
        <GhostBtn
          disabled={!outUrl || !out}
          onClick={() => {
            if (!out) return;
            downloadDataUrl(`${baseName(file)}.${EXT[out.mime]}`, outUrl);
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
      </Toolbar>
      <ErrorMsg>{err}</ErrorMsg>
      {out && file ? (
        <>
          <Stats
            items={[
              { label: "Before", value: `${kb(file.size)} · ${file.type.replace("image/", "").toUpperCase()}` },
              { label: "After", value: `${kb(out.size)} · ${EXT[out.mime].toUpperCase()}` },
            ]}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outUrl} alt={t("Converted image")} style={{ maxWidth: "100%", marginTop: 12, borderRadius: 12 }} />
        </>
      ) : null}
    </Panel>
  );
}
