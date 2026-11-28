"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyBtn, downloadBlob, loadScript } from "../ui";

type QR = { addData: (s: string, mode?: string) => void; make: () => void; getModuleCount: () => number; isDark: (r: number, c: number) => boolean };
type QRFactory = ((type: number, ec: string) => QR) & { stringToBytes: unknown; stringToBytesFuncs: Record<string, unknown> };

const TYPES = ["URL", "Text", "WiFi", "UPI", "Phone", "Email", "SMS"] as const;
const escWifi = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

export function QrGenerator() {
  const [type, setType] = useState<(typeof TYPES)[number]>("URL");
  const [f, setF] = useState<Record<string, string>>({ url: "https://tools.ebenezerdigital.com/", text: "", ssid: "", pass: "", enc: "WPA", hidden: "", vpa: "", pn: "", am: "", tn: "", phone: "", email: "", subject: "", body: "", sms: "" });
  const [fg, setFg] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const [size, setSize] = useState(512);
  const [ec, setEc] = useState("M");
  const [lib, setLib] = useState<QRFactory | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    loadScript("qrcode-generator.js").then(() => {
      const q = (window as unknown as { qrcode: QRFactory }).qrcode;
      q.stringToBytes = q.stringToBytesFuncs["UTF-8"];
      setLib(() => q);
    }).catch((e) => setErr(e.message));
  }, []);
  const up = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const data = useMemo(() => {
    switch (type) {
      case "URL": return f.url.trim();
      case "Text": return f.text;
      case "WiFi": return f.ssid ? `WIFI:T:${f.enc === "nopass" ? "nopass" : f.enc};S:${escWifi(f.ssid)};${f.enc === "nopass" ? "" : `P:${escWifi(f.pass)};`}${f.hidden ? "H:true;" : ""};` : "";
      case "UPI": {
        if (!f.vpa) return "";
        const p = new URLSearchParams({ pa: f.vpa.trim(), pn: f.pn.trim() || f.vpa.trim(), cu: "INR" });
        if (+f.am > 0) p.set("am", (+f.am).toFixed(2));
        if (f.tn) p.set("tn", f.tn);
        return `upi://pay?${p.toString().replace(/\+/g, "%20").replace(/%40/g, "@")}`;
      }
      case "Phone": return f.phone ? `tel:${f.phone.replace(/[^\d+]/g, "")}` : "";
      case "Email": return f.email ? `mailto:${f.email}?subject=${encodeURIComponent(f.subject)}&body=${encodeURIComponent(f.body)}` : "";
      case "SMS": return f.phone ? `SMSTO:${f.phone.replace(/[^\d+]/g, "")}:${f.sms}` : "";
    }
  }, [type, f]);

  const qr = useMemo(() => {
    if (!lib || !data) return null;
    try { const q = lib(0, ec); q.addData(data, "Byte"); q.make(); return q; } catch { return "toolong" as const; }
  }, [lib, data, ec]);

  const svg = useMemo(() => {
    if (!qr || qr === "toolong") return "";
    const n = qr.getModuleCount(), m = 4, tot = n + m * 2;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
  }, [qr, fg, bg, size]);

  const png = async () => {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d")!.drawImage(img, 0, 0, size, size);
    c.toBlob((b) => b && downloadBlob(b, "qr-code.png"), "image/png");
  };
  const lowContrast = (() => { const l = (h: string) => parseInt(h.slice(1, 3), 16) * 0.299 + parseInt(h.slice(3, 5), 16) * 0.587 + parseInt(h.slice(5, 7), 16) * 0.114; return l(bg) - l(fg) < 100; })();

  return (
    <div className="ft-grid2">
      <div style={{ display: "grid", gap: ".7rem", alignContent: "start" }}>
        <div className="ft-chips" role="group" aria-label="QR type" style={{ margin: 0 }}>
          {TYPES.map((t) => <button key={t} type="button" className="ft-chip" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
        </div>
        {type === "URL" && <label className="ft-field">Website URL<input type="url" value={f.url} onChange={up("url")} placeholder="https://" /></label>}
        {type === "Text" && <label className="ft-field">Text<textarea className="ft-prose" rows={4} value={f.text} onChange={up("text")} /></label>}
        {type === "WiFi" && (<>
          <label className="ft-field">Network name (SSID)<input value={f.ssid} onChange={up("ssid")} /></label>
          <div className="ft-row">
            <label className="ft-field">Password<input value={f.pass} onChange={up("pass")} disabled={f.enc === "nopass"} /></label>
            <label className="ft-field">Security<select value={f.enc} onChange={up("enc")}><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">None</option></select></label>
          </div>
          <label><input type="checkbox" checked={!!f.hidden} onChange={(e) => setF({ ...f, hidden: e.target.checked ? "1" : "" })} /> Hidden network</label>
        </>)}
        {type === "UPI" && (<>
          <label className="ft-field">UPI ID (VPA)<input value={f.vpa} onChange={up("vpa")} placeholder="name@okbank" /></label>
          <label className="ft-field">Payee name<input value={f.pn} onChange={up("pn")} /></label>
          <div className="ft-row">
            <label className="ft-field">Amount ₹ (optional)<input inputMode="decimal" value={f.am} onChange={up("am")} /></label>
            <label className="ft-field">Note (optional)<input value={f.tn} onChange={up("tn")} /></label>
          </div>
          {f.vpa && !/^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,64}$/.test(f.vpa.trim()) && <p className="ft-err">That doesn&apos;t look like a valid UPI ID.</p>}
        </>)}
        {(type === "Phone" || type === "SMS") && <label className="ft-field">Phone number<input type="tel" value={f.phone} onChange={up("phone")} placeholder="+91 98765 43210" /></label>}
        {type === "SMS" && <label className="ft-field">Message<input value={f.sms} onChange={up("sms")} /></label>}
        {type === "Email" && (<>
          <label className="ft-field">Email<input type="email" value={f.email} onChange={up("email")} /></label>
          <label className="ft-field">Subject<input value={f.subject} onChange={up("subject")} /></label>
          <label className="ft-field">Body<input value={f.body} onChange={up("body")} /></label>
        </>)}
        <div className="ft-row">
          <label className="ft-field" style={{ flex: "0 0 90px" }}>Colour<input type="color" value={fg} onChange={(e) => setFg(e.target.value)} style={{ height: 44, width: 80 }} /></label>
          <label className="ft-field" style={{ flex: "0 0 110px" }}>Background<input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ height: 44, width: 80 }} /></label>
          <label className="ft-field">Error correction<select value={ec} onChange={(e) => setEc(e.target.value)}><option value="L">Low (7%)</option><option value="M">Medium (15%)</option><option value="Q">Quartile (25%)</option><option value="H">High (30%)</option></select></label>
        </div>
        <label className="ft-field">Size: {size}px<input type="range" min={128} max={2048} step={64} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        {lowContrast && <p className="ft-err">Low contrast: use a dark colour on a light background so phones can scan it.</p>}
      </div>
      <div style={{ textAlign: "center" }}>
        {err && <p className="ft-err">{err}</p>}
        {qr === "toolong" && <p className="ft-err">Too much data for a QR code. Shorten the text or lower error correction.</p>}
        {!data && <p className="ft-muted">Fill in the details to create your QR code.</p>}
        {svg && (
          <>
            <div className="ft-out" style={{ display: "inline-block", background: "#fff", maxWidth: "100%" }} aria-label="QR code preview" role="img"
              dangerouslySetInnerHTML={{ __html: svg.replace(`width="${size}" height="${size}"`, 'width="260" height="260"') }} />
            <div className="ft-row" style={{ justifyContent: "center", marginTop: ".8rem" }}>
              <button type="button" className="ft-btn primary" onClick={png}>⬇ PNG</button>
              <button type="button" className="ft-btn" onClick={() => downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "qr-code.svg")}>⬇ SVG</button>
              <CopyBtn text={data || ""} label="Copy data" />
            </div>
            <p className="ft-muted ft-mono" style={{ fontSize: ".75rem", marginTop: ".6rem" }}>{data}</p>
          </>
        )}
      </div>
    </div>
  );
}
