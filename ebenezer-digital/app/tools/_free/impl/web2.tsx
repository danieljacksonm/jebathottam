"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { CopyBtn, DownloadBtn, FileDrop, downloadBlob, fmtBytes, loadScript, localISODate, num } from "../ui";
import { tzOffsetMinutes, vcard, xmlEsc, zonedToUtc } from "./finlogic";

const F = ({ label, children }: { label: string; children: ReactNode }) => <label className="ft-field">{label}{children}</label>;
const Txt = ({ label, v, set, ph, type = "text" }: { label: string; v: string; set: (s: string) => void; ph?: string; type?: string }) => (
  <F label={label}><input type={type} value={v} placeholder={ph} onChange={(e) => set(e.target.value)} /></F>
);

/* ---------- vCard QR ---------- */
type QR = { addData: (s: string, mode?: string) => void; make: () => void; getModuleCount: () => number; isDark: (r: number, c: number) => boolean };
type QRFactory = ((type: number, ec: string) => QR) & { stringToBytes: unknown; stringToBytesFuncs: Record<string, unknown> };
export function VcardQr() {
  const [f, setF] = useState<Record<string, string>>({ first: "Karthik", last: "Raja", org: "Sri Krishna Mobiles", title: "Owner", mobile: "+91 98400 12345", work: "", email: "karthik@example.com", url: "https://example.com", street: "12 Gandhi Street, T. Nagar", city: "Chennai", state: "Tamil Nadu", pin: "600017", country: "India" });
  const [lib, setLib] = useState<QRFactory | null>(null), [err, setErr] = useState("");
  useEffect(() => { loadScript("qrcode-generator.js").then(() => { const q = (window as unknown as { qrcode: QRFactory }).qrcode; q.stringToBytes = q.stringToBytesFuncs["UTF-8"]; setLib(() => q); }).catch((e) => setErr(e.message)); }, []);
  const up = (k: string) => (v: string) => setF({ ...f, [k]: v });
  const data = f.first || f.last || f.org ? vcard(f) : "";
  const qr = useMemo(() => { if (!lib || !data) return null; try { const q = lib(0, "M"); q.addData(data, "Byte"); q.make(); return q; } catch { return null; } }, [lib, data]);
  const svg = useMemo(() => {
    if (!qr) return "";
    const n = qr.getModuleCount(), m = 4, tot = n + 2 * m; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="768" height="768" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }, [qr]);
  const png = async () => { const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode(); const c = document.createElement("canvas"); c.width = c.height = 768; c.getContext("2d")!.drawImage(img, 0, 0, 768, 768); c.toBlob((b) => b && downloadBlob(b, "contact-qr.png"), "image/png"); };
  const file = `${[f.first, f.last].filter(Boolean).join("-") || "contact"}.vcf`.replace(/\s+/g, "-");
  return (
    <div className="ft-grid2">
      <div style={{ display: "grid", gap: ".6rem", alignContent: "start" }}>
        <div className="ft-row"><Txt label="First name" v={f.first} set={up("first")} /><Txt label="Last name" v={f.last} set={up("last")} /></div>
        <div className="ft-row"><Txt label="Company" v={f.org} set={up("org")} /><Txt label="Job title" v={f.title} set={up("title")} /></div>
        <div className="ft-row"><Txt label="Mobile" type="tel" v={f.mobile} set={up("mobile")} /><Txt label="Work phone" type="tel" v={f.work} set={up("work")} /></div>
        <div className="ft-row"><Txt label="Email" type="email" v={f.email} set={up("email")} /><Txt label="Website" type="url" v={f.url} set={up("url")} /></div>
        <Txt label="Street address" v={f.street} set={up("street")} />
        <div className="ft-row"><Txt label="City" v={f.city} set={up("city")} /><Txt label="State" v={f.state} set={up("state")} /><Txt label="PIN" v={f.pin} set={up("pin")} /></div>
      </div>
      <div style={{ textAlign: "center" }}>
        {err && <p className="ft-err">{err}</p>}
        {!data && <p className="ft-muted">Enter a name or company to create the QR.</p>}
        {svg && <>
          <div className="ft-out" style={{ display: "inline-block", background: "#fff", maxWidth: "100%" }} role="img" aria-label="Contact QR code preview" dangerouslySetInnerHTML={{ __html: svg.replace('width="768" height="768"', 'width="260" height="260" style="max-width:100%;height:auto"') }} />
          <div className="ft-row" style={{ justifyContent: "center", marginTop: ".6rem" }}>
            <button type="button" className="ft-btn primary" onClick={png}>⬇ PNG</button>
            <button type="button" className="ft-btn" onClick={() => downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "contact-qr.svg")}>⬇ SVG</button>
            <DownloadBtn text={data} name={file} mime="text/vcard" label=".vcf file" />
          </div>
          <p className="ft-muted">Scanning with the phone camera offers “Add contact”. Print it on visiting cards, shop counters and email signatures.</p>
        </>}
      </div>
    </div>
  );
}

/* ---------- Image cropper ---------- */
const ASPECTS: [string, number][] = [["Free", 0], ["1:1 (Instagram, WhatsApp DP)", 1], ["4:5 (Instagram portrait)", 4 / 5], ["16:9 (YouTube)", 16 / 9], ["9:16 (Reels, Status)", 9 / 16], ["3:2", 3 / 2], ["Passport 35×45 mm", 35 / 45], ["1.91:1 (Open Graph)", 1.91]];
export function ImageCropper() {
  const [src, setSrc] = useState(""), [name, setName] = useState("image"), [nat, setNat] = useState({ w: 0, h: 0 });
  const [ar, setAr] = useState(0), [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 }), [fmt, setFmt] = useState("image/jpeg"), [q, setQ] = useState(0.9), [outW, setOutW] = useState("");
  const [res, setRes] = useState<Blob | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ sx: number; sy: number; b: typeof box; mode: "move" | "size" } | null>(null);
  const fit = (a: number, n = nat) => { if (!n.w) return; let w = n.w, h = n.h; if (a) { if (w / h > a) w = Math.round(h * a); else h = Math.round(w / a); } w = Math.round(w * 0.9); h = Math.round(h * 0.9); setBox({ x: Math.round((n.w - w) / 2), y: Math.round((n.h - h) / 2), w, h }); };
  const load = (f: File) => { const u = URL.createObjectURL(f); setName(f.name.replace(/\.[^.]+$/, "")); setRes(null); const i = new Image(); i.onload = () => { const n = { w: i.naturalWidth, h: i.naturalHeight }; setNat(n); setSrc(u); fit(ar, n); }; i.src = u; };
  const scale = () => (imgRef.current ? nat.w / imgRef.current.clientWidth : 1);
  const clamp = (b: typeof box) => { const w = Math.max(10, Math.min(b.w, nat.w)), h = Math.max(10, Math.min(b.h, nat.h)); return { w, h, x: Math.max(0, Math.min(b.x, nat.w - w)), y: Math.max(0, Math.min(b.y, nat.h - h)) }; };
  const onDown = (mode: "move" | "size") => (e: RPointerEvent) => { e.preventDefault(); e.stopPropagation(); (e.target as Element).setPointerCapture(e.pointerId); drag.current = { sx: e.clientX, sy: e.clientY, b: box, mode }; };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current; if (!d) return; const s = scale(); const dx = (e.clientX - d.sx) * s, dy = (e.clientY - d.sy) * s;
    if (d.mode === "move") setBox(clamp({ ...d.b, x: d.b.x + dx, y: d.b.y + dy }));
    else { let w = d.b.w + dx, h = d.b.h + dy; if (ar) h = w / ar; if (d.b.x + w > nat.w) { w = nat.w - d.b.x; if (ar) h = w / ar; } if (d.b.y + h > nat.h) { h = nat.h - d.b.y; if (ar) w = h * ar; } setBox(clamp({ ...d.b, w: Math.round(w), h: Math.round(h) })); }
  };
  const crop = () => {
    const img = imgRef.current; if (!img) return; const b = { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.w), h: Math.round(box.h) };
    const ow = Math.round(num(outW)) > 0 ? Math.round(num(outW)) : b.w, oh = Math.round((ow * b.h) / b.w);
    const c = document.createElement("canvas"); c.width = ow; c.height = oh; const x = c.getContext("2d")!;
    if (fmt === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, ow, oh); }
    x.imageSmoothingQuality = "high"; x.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, ow, oh);
    c.toBlob((bl) => bl && setRes(bl), fmt, q);
  };
  const ext = fmt === "image/png" ? "png" : fmt === "image/webp" ? "webp" : "jpg";
  const s = imgRef.current && nat.w ? imgRef.current.clientWidth / nat.w : 0;
  return (
    <div>
      <FileDrop accept="image/*" onFiles={(f) => load(f[0])}>Choose a photo to crop</FileDrop>
      {src && <>
        <div className="ft-chips" role="group" aria-label="Aspect ratio" style={{ marginTop: ".8rem" }}>{ASPECTS.map(([l, a]) => <button key={l} type="button" className="ft-chip" aria-pressed={ar === a} onClick={() => { setAr(a); fit(a); }}>{l}</button>)}</div>
        <div className="ft-crop" onPointerMove={onMove} onPointerUp={() => (drag.current = null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imgRef} src={src} alt="Image to crop" draggable={false} onLoad={() => setBox((b) => ({ ...b }))} />
          {s > 0 && <div className="ft-crop-box" style={{ left: box.x * s, top: box.y * s, width: box.w * s, height: box.h * s }} onPointerDown={onDown("move")} aria-label="Crop area — drag to move">
            <span className="ft-crop-handle" onPointerDown={onDown("size")} aria-label="Drag to resize" />
          </div>}
        </div>
        <div className="ft-row" style={{ marginTop: ".8rem" }}>
          {(["x", "y", "w", "h"] as const).map((k) => <F key={k} label={{ x: "Left (px)", y: "Top (px)", w: "Width (px)", h: "Height (px)" }[k]}><input type="number" value={Math.round(box[k])} onChange={(e) => { const v = +e.target.value || 0; const nb = { ...box, [k]: v }; if (ar && k === "w") nb.h = Math.round(v / ar); if (ar && k === "h") nb.w = Math.round(v * ar); setBox(clamp(nb)); }} /></F>)}
        </div>
        <div className="ft-row" style={{ marginTop: ".6rem" }}>
          <F label="Format"><select value={fmt} onChange={(e) => setFmt(e.target.value)}><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></F>
          {fmt !== "image/png" && <F label={`Quality ${Math.round(q * 100)}%`}><input type="range" min={0.3} max={1} step={0.05} value={q} onChange={(e) => setQ(+e.target.value)} /></F>}
          <F label="Output width (px, optional)"><input type="number" value={outW} placeholder={String(Math.round(box.w))} onChange={(e) => setOutW(e.target.value)} /></F>
          <button type="button" className="ft-btn primary" onClick={crop}>Crop image</button>
        </div>
        <p className="ft-muted">Original {nat.w}×{nat.h}px · crop {Math.round(box.w)}×{Math.round(box.h)}px</p>
        {res && <div className="ft-out"><p style={{ margin: 0 }}>Cropped: <b>{fmtBytes(res.size)}</b></p><button type="button" className="ft-btn primary" style={{ marginTop: ".5rem" }} onClick={() => downloadBlob(res, `${name}-cropped.${ext}`)}>⬇ Download</button></div>}
      </>}
    </div>
  );
}

/* ---------- robots.txt ---------- */
const AI_BOTS = ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "PerplexityBot", "CCBot", "Bytespider", "Applebot-Extended", "meta-externalagent"];
export function RobotsTxt() {
  const [site, setSite] = useState("https://example.com"), [dis, setDis] = useState("/admin/\n/cart/\n/checkout/\n/search"), [allow, setAllow] = useState(""), [ai, setAi] = useState(false), [all, setAll] = useState(false), [delay, setDelay] = useState(""), [preset, setPreset] = useState("");
  const base = site.trim().replace(/\/+$/, "");
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean).map((x) => (x.startsWith("/") || x.startsWith("*") ? x : "/" + x));
  const out = [
    "User-agent: *",
    ...(all ? ["Disallow: /"] : [...lines(allow).map((x) => `Allow: ${x}`), ...lines(dis).map((x) => `Disallow: ${x}`)]),
    ...(!all && !lines(dis).length && !lines(allow).length ? ["Disallow:"] : []),
    ...(num(delay) > 0 ? [`Crawl-delay: ${Math.round(num(delay))}`] : []),
    ...(ai ? ["", ...AI_BOTS.flatMap((b) => [`User-agent: ${b}`]), "Disallow: /"] : []),
    ...(base ? ["", `Sitemap: ${base}/sitemap.xml`] : []),
  ].join("\n") + "\n";
  const applyPreset = (p: string) => { setPreset(p); if (p === "wp") { setDis("/wp-admin/\n/?s=\n/search/"); setAllow("/wp-admin/admin-ajax.php"); } else if (p === "shop") { setDis("/cart\n/checkout\n/account\n/*?sort=\n/*?filter="); setAllow(""); } else if (p === "next") { setDis("/api/\n/admin/"); setAllow(""); } };
  return (
    <div className="ft-grid2">
      <div style={{ display: "grid", gap: ".6rem", alignContent: "start" }}>
        <Txt label="Website URL" type="url" v={site} set={setSite} />
        <F label="Start from a preset"><select value={preset} onChange={(e) => applyPreset(e.target.value)}><option value="">Custom</option><option value="wp">WordPress</option><option value="shop">Online store (Shopify/WooCommerce)</option><option value="next">Next.js / app</option></select></F>
        <F label="Disallow paths (one per line)"><textarea rows={5} value={dis} onChange={(e) => setDis(e.target.value)} /></F>
        <F label="Allow paths (exceptions)"><textarea rows={2} value={allow} onChange={(e) => setAllow(e.target.value)} /></F>
        <Txt label="Crawl-delay seconds (Bing/Yandex; Google ignores)" v={delay} set={setDelay} />
        <label className="ft-check"><input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} /> Block AI training crawlers (GPTBot, ClaudeBot, Google-Extended…)</label>
        <label className="ft-check"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Block everything (staging site)</label>
      </div>
      <div>
        <F label="robots.txt"><textarea readOnly rows={18} value={out} className="ft-mono" /></F>
        {all && <p className="ft-err">This hides the entire site from search engines. Use only on staging.</p>}
        <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={out} /><DownloadBtn text={out} name="robots.txt" /></div>
        <p className="ft-muted">Upload it to the root: {base || "https://example.com"}/robots.txt. robots.txt controls crawling, not indexing — use a noindex tag to keep a page out of Google.</p>
      </div>
    </div>
  );
}

/* ---------- XML sitemap ---------- */
export function XmlSitemap() {
  const [urls, setUrls] = useState("https://example.com/\nhttps://example.com/about\nhttps://example.com/services\nhttps://example.com/contact"), [lastmod, setLastmod] = useState(localISODate), [freq, setFreq] = useState(""), [prio, setPrio] = useState(false);
  const list = urls.split("\n").map((s) => s.trim()).filter(Boolean);
  const bad = list.filter((u) => { try { const x = new URL(u); return !/^https?:$/.test(x.protocol); } catch { return true; } });
  const uniq = Array.from(new Set(list.filter((u) => !bad.includes(u))));
  const hosts = new Set(uniq.map((u) => new URL(u).host));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniq.map((u, i) => `  <url>\n    <loc>${xmlEsc(u)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}${freq ? `\n    <changefreq>${freq}</changefreq>` : ""}${prio ? `\n    <priority>${new URL(u).pathname === "/" ? "1.0" : i < 10 ? "0.8" : "0.6"}</priority>` : ""}\n  </url>`).join("\n")}\n</urlset>\n`;
  return (
    <div>
      <F label={`Page URLs, one per line (${uniq.length} valid)`}><textarea rows={8} value={urls} onChange={(e) => setUrls(e.target.value)} /></F>
      <div className="ft-row" style={{ marginTop: ".6rem" }}>
        <F label="Last modified (optional)"><input type="date" value={lastmod} onChange={(e) => setLastmod(e.target.value)} /></F>
        <F label="Change frequency (optional)"><select value={freq} onChange={(e) => setFreq(e.target.value)}><option value="">Leave out (Google ignores it)</option>{["daily", "weekly", "monthly", "yearly"].map((x) => <option key={x}>{x}</option>)}</select></F>
        <label className="ft-check"><input type="checkbox" checked={prio} onChange={(e) => setPrio(e.target.checked)} /> Add priority</label>
      </div>
      {bad.length > 0 && <p className="ft-err">Skipped {bad.length} invalid line(s): {bad.slice(0, 3).join(", ")} — URLs must be absolute (https://…).</p>}
      {hosts.size > 1 && <p className="ft-err">URLs from {hosts.size} different hosts — a sitemap should list only URLs from its own site.</p>}
      {list.length !== uniq.length + bad.length && <p className="ft-muted">Duplicates removed.</p>}
      <textarea readOnly rows={12} value={xml} className="ft-mono" aria-label="sitemap.xml" style={{ marginTop: ".8rem" }} />
      <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={xml} /><DownloadBtn text={xml} name="sitemap.xml" mime="application/xml" /></div>
      <p className="ft-muted">Upload sitemap.xml to your site root, add a “Sitemap:” line to robots.txt and submit it in Google Search Console. Max 50,000 URLs per file.</p>
    </div>
  );
}

/* ---------- Schema / JSON-LD ---------- */
const SCHEMA_TYPES = ["LocalBusiness", "Organization", "Product", "Article", "FAQPage", "Event"] as const;
export function SchemaGenerator() {
  const [type, setType] = useState<(typeof SCHEMA_TYPES)[number]>("LocalBusiness");
  const [f, setF] = useState<Record<string, string>>({ name: "Sri Krishna Mobiles", url: "https://example.com", image: "https://example.com/shop.jpg", phone: "+91-98400-12345", street: "12 Gandhi Street, T. Nagar", city: "Chennai", region: "Tamil Nadu", pin: "600017", hours: "Mo-Sa 10:00-21:00", price: "₹₹", desc: "Mobile phones, accessories and repairs.", brand: "Samsung", sku: "SM-A55", amount: "38999", rating: "4.6", reviews: "128", author: "Daniel", date: localISODate(), faq: "Do you repair iPhones?|Yes, same-day screen and battery replacement.\nDo you deliver?|Yes, across Chennai within 24 hours.", start: `${localISODate()}T18:00`, venue: "Music Academy, Chennai" });
  const up = (k: string) => (v: string) => setF({ ...f, [k]: v });
  const addr = { "@type": "PostalAddress", streetAddress: f.street, addressLocality: f.city, addressRegion: f.region, postalCode: f.pin, addressCountry: "IN" };
  const obj: Record<string, unknown> = { "@context": "https://schema.org", "@type": type };
  if (type === "LocalBusiness") Object.assign(obj, { name: f.name, url: f.url, image: f.image, telephone: f.phone, priceRange: f.price, address: addr, openingHours: f.hours });
  if (type === "Organization") Object.assign(obj, { name: f.name, url: f.url, logo: f.image, contactPoint: { "@type": "ContactPoint", telephone: f.phone, contactType: "customer service", areaServed: "IN" } });
  if (type === "Product") Object.assign(obj, { name: f.name, image: f.image, description: f.desc, brand: { "@type": "Brand", name: f.brand }, sku: f.sku, offers: { "@type": "Offer", url: f.url, priceCurrency: "INR", price: f.amount, availability: "https://schema.org/InStock" }, ...(num(f.rating) > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: f.rating, reviewCount: f.reviews } } : {}) });
  if (type === "Article") Object.assign(obj, { headline: f.name, image: f.image, datePublished: f.date, author: { "@type": "Person", name: f.author }, publisher: { "@type": "Organization", name: f.brand } });
  if (type === "FAQPage") obj.mainEntity = f.faq.split("\n").map((l) => l.split("|")).filter((x) => x[0]?.trim() && x[1]?.trim()).map(([q, a]) => ({ "@type": "Question", name: q.trim(), acceptedAnswer: { "@type": "Answer", text: a.trim() } }));
  if (type === "Event") Object.assign(obj, { name: f.name, startDate: f.start, eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", location: { "@type": "Place", name: f.venue, address: addr }, image: f.image, description: f.desc, offers: { "@type": "Offer", price: f.amount, priceCurrency: "INR", url: f.url } });
  const strip = (v: unknown): unknown => (Array.isArray(v) ? v.map(strip) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== "" && x != null).map(([k, x]) => [k, strip(x)])) : v);
  const json = JSON.stringify(strip(obj), null, 2);
  const html = `<script type="application/ld+json">\n${json.replace(/</g, "\\u003c")}\n</script>`;
  const show = (k: string) => ({ LocalBusiness: "name url image phone street city region pin hours price", Organization: "name url image phone", Product: "name url image desc brand sku amount rating reviews", Article: "name image date author brand", FAQPage: "faq", Event: "name url image desc start venue city region amount" }[type].split(" ").includes(k));
  const L: Record<string, string> = { name: type === "Article" ? "Headline" : "Name", url: "URL", image: type === "Organization" ? "Logo URL" : "Image URL", phone: "Phone", street: "Street", city: "City", region: "State", pin: "PIN code", hours: "Opening hours", price: "Price range", desc: "Description", brand: type === "Article" ? "Publisher" : "Brand", sku: "SKU", amount: "Price (₹)", rating: "Rating (1–5)", reviews: "Review count", author: "Author", date: "Published date", start: "Start (date & time)", venue: "Venue" };
  return (
    <div className="ft-grid2">
      <div style={{ display: "grid", gap: ".6rem", alignContent: "start" }}>
        <div className="ft-chips" role="group" aria-label="Schema type" style={{ margin: 0 }}>{SCHEMA_TYPES.map((t) => <button key={t} type="button" className="ft-chip" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}</div>
        {Object.keys(L).filter(show).map((k) => k === "date" ? <F key={k} label={L[k]}><input type="date" value={f[k]} onChange={(e) => up(k)(e.target.value)} /></F> : k === "start" ? <F key={k} label={L[k]}><input type="datetime-local" value={f[k]} onChange={(e) => up(k)(e.target.value)} /></F> : <Txt key={k} label={L[k]} v={f[k]} set={up(k)} />)}
        {show("faq") && <F label="Questions — one per line as Question|Answer"><textarea rows={6} value={f.faq} onChange={(e) => up("faq")(e.target.value)} /></F>}
      </div>
      <div>
        <F label="JSON-LD"><textarea readOnly rows={20} value={html} className="ft-mono" /></F>
        <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={html} label="Copy script tag" /><DownloadBtn text={json} name={`${type.toLowerCase()}-schema.json`} mime="application/ld+json" label="JSON" /></div>
        <p className="ft-muted">Paste into the page &lt;head&gt; or body, then test with Google&apos;s Rich Results Test. Mark up only content that is visible on the page.</p>
      </div>
    </div>
  );
}

/* ---------- Open Graph preview ---------- */
export function OgPreview() {
  const [title, setTitle] = useState("Diwali Sale — Up to 40% off Smartphones"), [desc, setDesc] = useState("Latest 5G phones with free delivery across Chennai. Exchange offers and no-cost EMI available."), [img, setImg] = useState(""), [url, setUrl] = useState("https://example.com/diwali-sale"), [site, setSite] = useState("Sri Krishna Mobiles");
  const [imgOk, setImgOk] = useState<null | { w: number; h: number }>(null), [imgErr, setImgErr] = useState(false);
  useEffect(() => { setImgOk(null); setImgErr(false); if (!img) return; const i = new Image(); i.onload = () => setImgOk({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => setImgErr(true); i.src = img; }, [img]);
  let host = ""; try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { host = ""; }
  const cut = (s: string, n: number) => (Array.from(s).length > n ? Array.from(s).slice(0, n - 1).join("") + "…" : s);
  const tags = [`<meta property="og:title" content="${xmlEsc(title)}" />`, `<meta property="og:description" content="${xmlEsc(desc)}" />`, url && `<meta property="og:url" content="${xmlEsc(url)}" />`, img && `<meta property="og:image" content="${xmlEsc(img)}" />`, site && `<meta property="og:site_name" content="${xmlEsc(site)}" />`, `<meta property="og:type" content="website" />`, `<meta name="twitter:card" content="${img ? "summary_large_image" : "summary"}" />`].filter(Boolean).join("\n");
  const Pic = ({ ratio }: { ratio: string }) => (img && !imgErr ? <div className="ft-og-img" style={{ aspectRatio: ratio, backgroundImage: `url("${img.replace(/"/g, "%22")}")` }} /> : <div className="ft-og-img ft-og-empty" style={{ aspectRatio: ratio }}>{img ? "Image failed to load" : "No og:image — add a 1200×630 image"}</div>);
  const checks: [boolean, string][] = [
    [title.length >= 15 && title.length <= 60, `Title ${title.length} chars (aim 15–60)`],
    [desc.length >= 50 && desc.length <= 160, `Description ${desc.length} chars (aim 50–160)`],
    [!!img && !imgErr, img ? (imgErr ? "Image URL does not load" : "Image set") : "Image missing"],
    [!imgOk || (imgOk.w >= 1200 && Math.abs(imgOk.w / imgOk.h - 1.91) < 0.15), imgOk ? `Image ${imgOk.w}×${imgOk.h}px (best 1200×630)` : "Image size unknown"],
    [/^https:\/\//.test(url) && !!host, "URL uses https"],
  ];
  return (
    <div className="ft-grid2">
      <div style={{ display: "grid", gap: ".6rem", alignContent: "start" }}>
        <Txt label="Title (og:title)" v={title} set={setTitle} />
        <F label="Description (og:description)"><textarea className="ft-prose" rows={3} style={{ minHeight: 80 }} value={desc} onChange={(e) => setDesc(e.target.value)} /></F>
        <Txt label="Image URL (og:image)" type="url" v={img} set={setImg} ph="https://example.com/share.jpg" />
        <Txt label="Page URL" type="url" v={url} set={setUrl} />
        <Txt label="Site name" v={site} set={setSite} />
        <ul className="ft-list">{checks.map(([ok, t]) => <li key={t}><span className={ok ? "ft-ok" : "ft-err"}>{ok ? "✓" : "✗"}</span><span className="grow">{t}</span></li>)}</ul>
        <F label="Meta tags"><textarea readOnly rows={7} value={tags} className="ft-mono" /></F>
        <div className="ft-row"><CopyBtn text={tags} label="Copy tags" /></div>
      </div>
      <div style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
        <div><p className="ft-muted" style={{ margin: "0 0 .3rem" }}>WhatsApp / Facebook</p><div className="ft-og ft-og-fb"><Pic ratio="1.91" /><div className="ft-og-body"><small>{host.toUpperCase()}</small><b>{cut(title, 65)}</b><span>{cut(desc, 110)}</span></div></div></div>
        <div><p className="ft-muted" style={{ margin: "0 0 .3rem" }}>X / Twitter</p><div className="ft-og ft-og-x"><Pic ratio="1.91" /><div className="ft-og-body"><b>{cut(title, 70)}</b><small>From {host}</small></div></div></div>
        <div><p className="ft-muted" style={{ margin: "0 0 .3rem" }}>LinkedIn</p><div className="ft-og ft-og-li"><Pic ratio="1.91" /><div className="ft-og-body"><b>{cut(title, 70)}</b><small>{host}</small></div></div></div>
      </div>
    </div>
  );
}

/* ---------- Time zones ---------- */
const ZONES: [string, string][] = [["Asia/Kolkata", "India (IST)"], ["UTC", "UTC / GMT"], ["America/New_York", "New York (ET)"], ["America/Chicago", "Chicago (CT)"], ["America/Los_Angeles", "California (PT)"], ["Europe/London", "London (UK)"], ["Europe/Berlin", "Germany / Paris (CET)"], ["Asia/Dubai", "Dubai (GST)"], ["Asia/Riyadh", "Saudi Arabia"], ["Asia/Singapore", "Singapore"], ["Asia/Kuala_Lumpur", "Malaysia"], ["Asia/Colombo", "Sri Lanka"], ["Asia/Dhaka", "Bangladesh"], ["Asia/Kathmandu", "Nepal"], ["Asia/Tokyo", "Japan"], ["Australia/Sydney", "Sydney"], ["Pacific/Auckland", "New Zealand"], ["America/Toronto", "Toronto"]];
export function TimeZoneConverter() {
  const [from, setFrom] = useState("Asia/Kolkata");
  const [dt, setDt] = useState(() => { const d = new Date(Date.now() + 5.5 * 3600e3); return d.toISOString().slice(0, 13) + ":00"; });
  const [sel, setSel] = useState<string[]>(["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Asia/Dubai", "Asia/Singapore", "Australia/Sydney"]);
  const utc = zonedToUtc(dt, from);
  const off = (z: string) => { const m = tzOffsetMinutes(utc, z); const s = m < 0 ? "−" : "+"; const a = Math.abs(m); return `UTC${s}${Math.floor(a / 60)}${a % 60 ? ":" + String(a % 60).padStart(2, "0") : ""}`; };
  const show = (z: string) => new Date(utc).toLocaleString("en-IN", { timeZone: z, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
  const rows = [from, ...(from === "Asia/Kolkata" ? [] : ["Asia/Kolkata"]), ...sel.filter((z) => z !== from && z !== "Asia/Kolkata")];
  const text = rows.map((z) => `${ZONES.find((x) => x[0] === z)?.[1] || z}: ${show(z)}`).join("\n");
  return (
    <div>
      <div className="ft-row">
        <F label="Date & time"><input type="datetime-local" value={dt} onChange={(e) => setDt(e.target.value)} /></F>
        <F label="In time zone"><select value={from} onChange={(e) => setFrom(e.target.value)}>{ZONES.map(([z, l]) => <option key={z} value={z}>{l}</option>)}</select></F>
      </div>
      {!Number.isFinite(utc) ? <p className="ft-err">Pick a date and time.</p> : <>
        <table className="ft-table" style={{ marginTop: "1rem" }} aria-live="polite"><thead><tr><th>Place</th><th>Local time</th><th>Offset</th></tr></thead>
          <tbody>{rows.map((z) => <tr key={z}><td>{z === from ? <b>{ZONES.find((x) => x[0] === z)?.[1]}</b> : ZONES.find((x) => x[0] === z)?.[1] || z}</td><td>{show(z)}</td><td className="ft-mono">{off(z)}</td></tr>)}</tbody></table>
        <div className="ft-row" style={{ marginTop: ".6rem" }}><CopyBtn text={text} label="Copy meeting times" /></div>
      </>}
      <details style={{ marginTop: "1rem" }}><summary><b>Choose places to show</b></summary>
        <div className="ft-chips" style={{ marginTop: ".5rem" }}>{ZONES.map(([z, l]) => <button key={z} type="button" className="ft-chip" aria-pressed={sel.includes(z)} onClick={() => setSel(sel.includes(z) ? sel.filter((x) => x !== z) : [...sel, z])}>{l}</button>)}</div>
      </details>
      <p className="ft-muted">Daylight saving (US, UK, Europe, Australia) is applied automatically from your browser&apos;s time-zone data. India has no daylight saving.</p>
    </div>
  );
}
