"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function CopyBtn({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`ft-btn sm ${className}`}
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      aria-live="polite"
    >
      {done ? "✓ Copied" : label}
    </button>
  );
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function DownloadBtn({ text, name, mime = "text/plain", label = "Download" }: { text: string; name: string; mime?: string; label?: string }) {
  return (
    <button type="button" className="ft-btn sm" disabled={!text} onClick={() => downloadBlob(new Blob([text], { type: mime + ";charset=utf-8" }), name)}>
      ⬇ {label}
    </button>
  );
}

export function fmtBytes(n: number) {
  if (!Number.isFinite(n)) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function FileDrop({ accept, multiple, onFiles, children }: { accept: string; multiple?: boolean; onFiles: (f: File[]) => void; children?: ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  const [on, setOn] = useState(false);
  return (
    <div
      className={`ft-drop ${on ? "on" : ""}`}
      role="button"
      tabIndex={0}
      onClick={() => ref.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), ref.current?.click())}
      onDragOver={(e) => (e.preventDefault(), setOn(true))}
      onDragLeave={() => setOn(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOn(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
    >
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onFiles(files);
          e.target.value = "";
        }}
      />
      <strong>{children || (multiple ? "Choose files or drop them here" : "Choose a file or drop it here")}</strong>
      <div className="ft-muted">Processed on your device — nothing is uploaded</div>
    </div>
  );
}

/** Load a vendored UMD script from /vendor/free-tools once. */
const loading: Record<string, Promise<void>> = {};
export function loadScript(file: string): Promise<void> {
  if (!loading[file]) {
    loading[file] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `/vendor/free-tools/${file}`;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        delete loading[file];
        reject(new Error(`Could not load ${file}. Check your connection and retry.`));
      };
      document.head.appendChild(s);
    });
  }
  return loading[file];
}

export function useDebounced<T>(v: T, ms = 150) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

/** Today (or `d`) as YYYY-MM-DD in the visitor's local time zone, not UTC. */
export function localISODate(d: Date = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function num(v: string) {
  const n = parseFloat(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

export const inr = (n: number) =>
  Number.isFinite(n) ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n) : "—";
