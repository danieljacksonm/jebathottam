"use client";

import { useMemo, useState } from "react";
import { CopyBtn, DownloadBtn, useDebounced } from "../ui";
import { CASES, textStats, youtubeId } from "./logic";

export function WordCounter() {
  const [t, setT] = useState("");
  const dt = useDebounced(t, 120);
  const s = useMemo(() => textStats(dt), [dt]);
  const mins = (m: number) => (m < 1 ? `${Math.max(0, Math.round(m * 60))} sec` : `${Math.floor(m)} min ${Math.round((m % 1) * 60)} sec`);
  return (
    <div>
      <label className="ft-field">Your text<textarea className="ft-prose" rows={9} value={t} onChange={(e) => setT(e.target.value)} placeholder="Type or paste your text here…" /></label>
      <div className="ft-stats" style={{ marginTop: "1rem" }} aria-live="polite">
        {[["Words", s.words], ["Characters", s.chars], ["Characters (no spaces)", s.noSpace], ["Sentences", s.sentences], ["Paragraphs", s.paragraphs]].map(([k, v]) => (
          <div className="ft-stat" key={k as string}><span>{k}</span><b>{(v as number).toLocaleString("en-IN")}</b></div>
        ))}
        <div className="ft-stat"><span>Reading time</span><b>{mins(s.readMin)}</b></div>
        <div className="ft-stat"><span>Speaking time</span><b>{mins(s.speakMin)}</b></div>
      </div>
      {s.top.length > 0 && (
        <p className="ft-muted" style={{ marginTop: "1rem" }}>Top words: {s.top.map(([w, c]) => `${w} (${c})`).join(", ")}</p>
      )}
      <div className="ft-row" style={{ marginTop: ".6rem" }}>
        <CopyBtn text={t} label="Copy text" />
        <button type="button" className="ft-btn sm" onClick={() => setT("")} disabled={!t}>Clear</button>
      </div>
    </div>
  );
}

export function CaseConverter() {
  const [t, setT] = useState("");
  return (
    <div>
      <label className="ft-field">Text<textarea className="ft-prose" rows={7} value={t} onChange={(e) => setT(e.target.value)} placeholder="Paste text, then pick a case" /></label>
      <div className="ft-chips" role="group" aria-label="Convert to">
        {Object.keys(CASES).map((k) => (
          <button key={k} type="button" className="ft-chip" onClick={() => setT(CASES[k](t))} disabled={!t}>{k}</button>
        ))}
      </div>
      <div className="ft-row">
        <CopyBtn text={t} />
        <DownloadBtn text={t} name="converted.txt" />
        <button type="button" className="ft-btn sm" onClick={() => setT("")} disabled={!t}>Clear</button>
      </div>
    </div>
  );
}

const LOREM = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum".split(" ");
function lorem(kind: string, n: number, classic: boolean, html: boolean) {
  const w = () => LOREM[Math.floor(Math.random() * LOREM.length)];
  const sentence = () => {
    const len = 8 + Math.floor(Math.random() * 10);
    const ws = Array.from({ length: len }, w);
    if (Math.random() > 0.6) ws[Math.floor(len / 2)] += ",";
    const s = ws.join(" ");
    return s[0].toUpperCase() + s.slice(1) + ".";
  };
  const para = () => Array.from({ length: 4 + Math.floor(Math.random() * 4) }, sentence).join(" ");
  const opening = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";
  let out: string[];
  if (kind === "words") {
    const ws = Array.from({ length: n }, w);
    if (classic) ws.splice(0, Math.min(5, n), ..."lorem ipsum dolor sit amet".split(" ").slice(0, Math.min(5, n)));
    const s = ws.join(" ");
    return s ? s[0].toUpperCase() + s.slice(1) + "." : "";
  }
  if (kind === "sentences") {
    out = [Array.from({ length: n }, sentence).join(" ")];
    if (classic) out[0] = opening + " " + out[0].split(". ").slice(1).join(". ");
  } else {
    out = Array.from({ length: n }, para);
    if (classic) out[0] = opening + " " + out[0];
  }
  return html ? out.map((p) => `<p>${p}</p>`).join("\n") : out.join("\n\n");
}

export function LoremIpsum() {
  const [kind, setKind] = useState("paragraphs");
  const [n, setN] = useState(3);
  const [classic, setClassic] = useState(true);
  const [html, setHtml] = useState(false);
  const [seed, setSeed] = useState(0);
  const out = useMemo(() => lorem(kind, Math.max(1, Math.min(500, n || 1)), classic, html), [kind, n, classic, html, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <div className="ft-row">
        <label className="ft-field">Amount<input type="number" min={1} max={500} value={n} onChange={(e) => setN(parseInt(e.target.value, 10))} /></label>
        <label className="ft-field">Of<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="paragraphs">Paragraphs</option><option value="sentences">Sentences</option><option value="words">Words</option></select></label>
        <button type="button" className="ft-btn primary" onClick={() => setSeed(seed + 1)}>Regenerate</button>
      </div>
      <p>
        <label><input type="checkbox" checked={classic} onChange={(e) => setClassic(e.target.checked)} /> Start with “Lorem ipsum dolor sit amet”</label>{"  "}
        <label><input type="checkbox" checked={html} onChange={(e) => setHtml(e.target.checked)} disabled={kind === "words"} /> Wrap in &lt;p&gt;</label>
      </p>
      <textarea className="ft-prose" readOnly rows={10} value={out} aria-label="Generated text" />
      <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={out} /><DownloadBtn text={out} name="lorem-ipsum.txt" /></div>
    </div>
  );
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function MetaTagGenerator() {
  const [title, setTitle] = useState("Best Mobile Shop in Chennai | Sri Krishna Mobiles");
  const [desc, setDesc] = useState("Latest 5G smartphones, accessories and repairs at honest prices. Visit our store or order on WhatsApp for same-day delivery.");
  const [url, setUrl] = useState("https://example.com/");
  const [img, setImg] = useState("https://example.com/og-image.jpg");
  const [site, setSite] = useState("Sri Krishna Mobiles");
  const [tw, setTw] = useState("");
  const [robots, setRobots] = useState("index, follow");
  const html = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<meta name="robots" content="${esc(robots)}" />`,
    url ? `<link rel="canonical" href="${esc(url)}" />` : null,
    `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
    ``,
    `<!-- Open Graph -->`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    url ? `<meta property="og:url" content="${esc(url)}" />` : null,
    img ? `<meta property="og:image" content="${esc(img)}" />` : null,
    site ? `<meta property="og:site_name" content="${esc(site)}" />` : null,
    ``,
    `<!-- Twitter / X -->`,
    `<meta name="twitter:card" content="${img ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    img ? `<meta name="twitter:image" content="${esc(img)}" />` : null,
    tw ? `<meta name="twitter:site" content="${esc(tw.startsWith("@") ? tw : "@" + tw)}" />` : null,
  ].filter((x) => x !== null).join("\n");
  const tl = title.length, dl = desc.length;
  let host = "";
  try { host = new URL(url).hostname; } catch { host = url; }
  return (
    <div className="ft-grid2">
      <div style={{ display: "grid", gap: ".7rem" }}>
        <label className="ft-field">Page title <small className={tl > 60 || tl < 30 ? "ft-err" : "ft-ok"}>{tl} chars (aim 30–60)</small><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="ft-field">Meta description <small className={dl > 160 || dl < 70 ? "ft-err" : "ft-ok"}>{dl} chars (aim 70–160)</small><textarea className="ft-prose" rows={3} style={{ minHeight: 90 }} value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        <label className="ft-field">Canonical URL<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
        <label className="ft-field">Share image URL (1200×630)<input type="url" value={img} onChange={(e) => setImg(e.target.value)} /></label>
        <div className="ft-row">
          <label className="ft-field">Site name<input value={site} onChange={(e) => setSite(e.target.value)} /></label>
          <label className="ft-field">X/Twitter handle<input value={tw} onChange={(e) => setTw(e.target.value)} placeholder="@brand" /></label>
        </div>
        <label className="ft-field">Robots<select value={robots} onChange={(e) => setRobots(e.target.value)}><option>index, follow</option><option>noindex, follow</option><option>noindex, nofollow</option></select></label>
      </div>
      <div>
        <p className="ft-muted" style={{ margin: "0 0 .3rem" }}>Google preview</p>
        <div className="ft-out" style={{ background: "#fff", color: "#202124", fontFamily: "Arial, sans-serif" }}>
          <div style={{ fontSize: 12, color: "#4d5156" }}>{host}</div>
          <div style={{ fontSize: 20, color: "#1a0dab", lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title || "Title"}</div>
          <div style={{ fontSize: 14, color: "#4d5156" }}>{desc.length > 158 ? desc.slice(0, 155) + "…" : desc}</div>
        </div>
        <p className="ft-muted" style={{ margin: "1rem 0 .3rem" }}>HTML for your &lt;head&gt;</p>
        <textarea readOnly rows={14} value={html} aria-label="Generated meta tags" />
        <div className="ft-row" style={{ marginTop: ".5rem" }}><CopyBtn text={html} label="Copy HTML" /><DownloadBtn text={html} name="meta-tags.html" mime="text/html" /></div>
      </div>
    </div>
  );
}

const SIZES = [
  ["maxresdefault", "HD 1280×720"],
  ["sddefault", "SD 640×480"],
  ["hqdefault", "HQ 480×360"],
  ["mqdefault", "MQ 320×180"],
  ["default", "Small 120×90"],
] as const;
export function YoutubeThumb() {
  const [u, setU] = useState("");
  const id = youtubeId(u);
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  return (
    <div>
      <label className="ft-field">YouTube link or video ID<input value={u} onChange={(e) => (setU(e.target.value), setMissing({}))} placeholder="https://www.youtube.com/watch?v=… or youtu.be/…" inputMode="url" /></label>
      {u && !id && <p className="ft-err">That doesn&apos;t look like a YouTube video link. Supported: watch?v=, youtu.be/, /shorts/, /embed/, /live/.</p>}
      {id && (
        <>
          <p className="ft-muted">Video ID: <span className="ft-mono">{id}</span> <CopyBtn text={id} /></p>
          <div className="ft-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))" }}>
            {SIZES.map(([k, label]) => {
              const src = `https://i.ytimg.com/vi/${id}/${k}.jpg`;
              if (missing[k]) return null;
              return (
                <figure key={k} className="ft-out" style={{ margin: 0 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`${label} thumbnail`} loading="lazy" style={{ width: "100%", borderRadius: 8 }}
                    onLoad={(e) => { if ((e.target as HTMLImageElement).naturalWidth <= 120 && k !== "default") setMissing((m) => ({ ...m, [k]: true })); }}
                    onError={() => setMissing((m) => ({ ...m, [k]: true }))} />
                  <figcaption className="ft-row" style={{ justifyContent: "space-between", marginTop: ".4rem" }}>
                    <span>{label}</span>
                    <a className="ft-btn sm" href={src} target="_blank" rel="noopener noreferrer">Open image ↗</a>
                  </figcaption>
                </figure>
              );
            })}
          </div>
          <p className="ft-muted" style={{ marginTop: ".8rem" }}>Thumbnails belong to their creators. Reuse only your own or with permission.</p>
        </>
      )}
    </div>
  );
}
