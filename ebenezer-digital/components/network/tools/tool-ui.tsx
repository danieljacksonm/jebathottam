"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { useNxT } from "@/components/network/NxI18n";

/** Translate a child when it is a plain string (labels/buttons/errors are keyed by English). */
function useTr() {
  const t = useNxT();
  return (node: ReactNode): ReactNode => (typeof node === "string" ? t(node) : node);
}

/**
 * Parse a number typed by a person: trims, accepts Indian/Western thousands separators
 * ("1,00,000" / "1,000.5"), and treats an empty box as "no value" (never as 0).
 */
export function parseNum(v: string | number | null | undefined): number | null {
  if (v == null) return null;
  const raw = String(v).trim().replace(/[,\s_]/g, "").replace(/^₹/, "");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function nx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function safeStr(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "number" && !Number.isFinite(v)) return "";
  return String(v);
}

export function fmtNum(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}

export function downloadText(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(filename: string, dataUrl: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={nx("nx-panel", className)}>{children}</div>;
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  const tr = useTr();
  return (
    <label className="nx-label" htmlFor={htmlFor}>
      {tr(children)}
    </label>
  );
}

/** Label + control. The label is wired to the first form control so screen readers announce it. */
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  const tr = useTr();
  return (
    <div style={{ marginBottom: "0.75rem" }}>
      <label className="nx-label nx-field-label">
        <span>{tr(label)}</span>
        {children}
      </label>
      {hint ? <p className="nx-hint">{tr(hint)}</p> : null}
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="nx-toolbar">{children}</div>;
}

export function Result({ children }: { children: ReactNode }) {
  const text = typeof children === "string" || typeof children === "number" ? safeStr(children) : children;
  if (text === "" || text == null) return null;
  return <div className="nx-result">{text}</div>;
}

export function ErrorMsg({ children }: { children?: ReactNode }) {
  const tr = useTr();
  if (!children) return null;
  return (
    <p className="nx-error" role="alert">
      {tr(children)}
    </p>
  );
}

export function CopyButton({
  text,
  slug,
  label = "Copy",
}: {
  text: string;
  slug: string;
  label?: string;
}) {
  const t = useNxT();
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const onCopy = useCallback(async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      trackNetworkEvent("copy", { tool: slug });
      setFailed(false);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      setFailed(true);
      setCopied(false);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setFailed(false), 2200);
    }
  }, [text, slug]);

  return (
    <button type="button" className="nx-btn nx-btn-ghost" onClick={onCopy} disabled={!text}>
      {failed ? t("Copy failed") : copied ? t("Copied!") : t(label)}
    </button>
  );
}

export function PrimaryBtn({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const tr = useTr();
  return (
    <button type={type} className="nx-btn nx-btn-primary" onClick={onClick} disabled={disabled}>
      {tr(children)}
    </button>
  );
}

export function GhostBtn({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const tr = useTr();
  return (
    <button type="button" className="nx-btn nx-btn-ghost" onClick={onClick} disabled={disabled}>
      {tr(children)}
    </button>
  );
}

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function useImageFile(slug: string) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [error, setError] = useState("");
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  const reset = useCallback(() => {
    setFile(null);
    setPreview("");
    setImg(null);
  }, []);
  const clear = useCallback(() => {
    reset();
    setError("");
  }, [reset]);

  const onFile = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      const okMime = ["image/jpeg", "image/png", "image/webp"].includes(f.type);
      if (!okMime) {
        reset();
        setError("Please upload a JPG, PNG or WebP image.");
        return;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        reset();
        setError("This file is larger than the allowed size (8 MB).");
        return;
      }
      setError("");
      setFile(f);
      const url = URL.createObjectURL(f);
      setPreview(url);
      const image = new Image();
      image.onload = () => setImg(image);
      image.onerror = () => {
        reset();
        setError("Could not read this image. It may be damaged — try another file.");
      };
      image.src = url;
      trackNetworkEvent("tool_use", { tool: slug, action: "file_select" });
    },
    [reset, slug]
  );

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return { file, preview, error, img, onFile, clear, maxBytes: MAX_IMAGE_BYTES };
}

export function ImagePicker({
  onFile,
  error,
  preview,
}: {
  onFile: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  preview?: string;
}) {
  const t = useNxT();
  return (
    <div>
      <label className="nx-label nx-field-label">
        <span>{t("Upload image (JPG, PNG or WebP · max 8 MB)")}</span>
        <input className="nx-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={onFile} />
      </label>
      <ErrorMsg>{error}</ErrorMsg>
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt={t("Selected image")}
          style={{ maxWidth: "100%", maxHeight: 220, marginTop: "0.75rem", borderRadius: 12 }}
        />
      ) : null}
    </div>
  );
}

export function TwoCol({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gap: "1rem",
        gridTemplateColumns: "1fr",
      }}
      className="nx-tool-grid"
    >
      <style>{`.nx-tool-grid{grid-template-columns:1fr}@media(min-width:800px){.nx-tool-grid{grid-template-columns:1fr 1fr!important}}`}</style>
      <div>{left}</div>
      <div>{right}</div>
    </div>
  );
}

/** Labelled result tiles (labels are English keys, translated here). */
export function Stats({ items }: { items: { label: string; value: ReactNode }[] }) {
  const t = useNxT();
  return (
    <div className="nx-result-grid" aria-live="polite">
      {items.map((it) => (
        <div key={it.label} className="nx-stat">
          <span>{t(it.label)}</span>
          <strong>{it.value}</strong>
        </div>
      ))}
    </div>
  );
}

/** Checkbox with a translated label. */
export function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const t = useNxT();
  return (
    <label className="nx-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {t(label)}
    </label>
  );
}

/** <option> list whose visible text is translated; values stay stable. */
export function Options({ items }: { items: readonly (string | { value: string; label: string })[] }) {
  const t = useNxT();
  return (
    <>
      {items.map((it) => {
        const value = typeof it === "string" ? it : it.value;
        const label = typeof it === "string" ? it : it.label;
        return (
          <option key={value} value={value}>
            {t(label)}
          </option>
        );
      })}
    </>
  );
}

export { useNxT };
