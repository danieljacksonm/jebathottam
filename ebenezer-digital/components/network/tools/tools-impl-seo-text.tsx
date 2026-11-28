"use client";

import { useMemo, useState } from "react";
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
  downloadText,
  fmtNum,
  parseNum,
  useNxT,
} from "./tool-ui";

/* ─── helpers ─── */

/**
 * URL slug that works for every script: Latin accents are folded (café → cafe),
 * while Tamil, Hindi, Arabic, CJK … letters are kept (browsers and Google handle them fine).
 */
function toSlug(text: string, opts: { ascii?: boolean; sep?: string; maxLen?: number } = {}): string {
  const sep = opts.sep ?? "-";
  let s = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "");
  s = opts.ascii ? s.replace(/[^a-z0-9]+/g, sep) : s.replace(new RegExp(String.raw`[^\p{L}\p{M}\p{N}]+`, "gu"), sep);
  const esc = sep.replace(/[-_]/g, "\\$&");
  s = s.replace(new RegExp(`^${esc}+|${esc}+$`, "g"), "").replace(new RegExp(`${esc}{2,}`, "g"), sep);
  if (opts.maxLen && s.length > opts.maxLen) {
    const cut = s.slice(0, opts.maxLen);
    const at = cut.lastIndexOf(sep);
    s = at > opts.maxLen / 2 ? cut.slice(0, at) : cut;
  }
  return s;
}

/** Words in any script (letters + combining marks + digits, inner apostrophes/hyphens). */
function wordsOf(text: string): string[] {
  return text.match(new RegExp(String.raw`[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*`, "gu")) ?? [];
}

function escapeAttr(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function isAbsUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** "52 / 60" with a colour cue. */
function LengthMeter({ value, min, max }: { value: string; min: number; max: number }) {
  const t = useNxT();
  const n = Array.from(value).length;
  if (!n) return null;
  const ok = n >= min && n <= max;
  return (
    <p className="nx-hint" style={{ color: ok ? "var(--nx-brand)" : n > max ? "#b45309" : undefined, marginTop: "-0.35rem" }}>
      {t("{n} characters (aim for {min}–{max})", { n, min, max })}
      {n > max ? ` · ${t("may be cut off in Google results")}` : ""}
    </p>
  );
}

/* ─── Meta tags ─── */

export function MetaTagGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [author, setAuthor] = useState("");
  const [url, setUrl] = useState("");
  const [robots, setRobots] = useState("index, follow");

  const urlBad = url.trim() !== "" && !isAbsUrl(url.trim());

  const html = useMemo(() => {
    if (!title.trim() && !description.trim()) return "";
    const lines = [
      `<meta charset="utf-8" />`,
      `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
      title.trim() ? `<title>${escapeHtml(title.trim())}</title>` : "",
      description.trim() ? `<meta name="description" content="${escapeAttr(description.trim())}" />` : "",
      keywords.trim() ? `<meta name="keywords" content="${escapeAttr(keywords.split(",").map((k) => k.trim()).filter(Boolean).join(", "))}" />` : "",
      author.trim() ? `<meta name="author" content="${escapeAttr(author.trim())}" />` : "",
      url.trim() && !urlBad ? `<link rel="canonical" href="${escapeAttr(url.trim())}" />` : "",
      `<meta name="robots" content="${robots}" />`,
    ].filter(Boolean);
    return lines.join("\n");
  }, [title, description, keywords, author, url, robots, urlBad]);

  return (
    <Panel>
      <Field label="Title">
        <input className="nx-input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <LengthMeter value={title} min={30} max={60} />
      <Field label="Description">
        <textarea className="nx-textarea" style={{ minHeight: 90 }} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <LengthMeter value={description} min={70} max={160} />
      <Field label="Keywords (comma-separated)" hint="Optional — Google ignores this tag, but some site search tools use it.">
        <input className="nx-input" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
      </Field>
      <Field label="Author">
        <input className="nx-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
      </Field>
      <Field label="Canonical URL">
        <input className="nx-input" value={url} placeholder="https://example.com/page" onChange={(e) => setUrl(e.target.value)} />
      </Field>
      <ErrorMsg>{urlBad ? "Canonical URL must be a full address starting with https://" : ""}</ErrorMsg>
      <Field label="Robots">
        <select className="nx-select" value={robots} onChange={(e) => setRobots(e.target.value)}>
          <Options
            items={[
              { value: "index, follow", label: tx("Index this page (normal)") },
              { value: "noindex, follow", label: tx("Hide from search, follow links") },
              { value: "noindex, nofollow", label: tx("Hide from search completely") },
            ]}
          />
        </select>
      </Field>
      <Toolbar>
        <CopyButton text={html} slug={slug} />
        <GhostBtn
          disabled={!html}
          onClick={() => {
            downloadText("meta-tags.html", html, "text/html");
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
      </Toolbar>
      {html ? (
        <>
          <Field label="HTML">
            <textarea className="nx-textarea" value={html} readOnly spellCheck={false} />
          </Field>
          <p className="nx-label">{t("Google preview")}</p>
          <div className="nx-result" style={{ marginTop: 0 }}>
            <div style={{ fontSize: "0.8rem", opacity: 0.75 }}>{url.trim() && !urlBad ? url.trim() : "https://example.com"}</div>
            <div style={{ color: "#1a0dab", fontSize: "1.1rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {title.trim() || t("Title")}
            </div>
            <div style={{ fontSize: "0.88rem" }}>{description.trim().slice(0, 160)}{Array.from(description.trim()).length > 160 ? "…" : ""}</div>
          </div>
        </>
      ) : (
        <Result>{t("Type a title or description and the tags appear here.")}</Result>
      )}
    </Panel>
  );
}

/* ─── robots.txt ─── */

const AI_BOTS = ["GPTBot", "ChatGPT-User", "CCBot", "Google-Extended", "anthropic-ai", "ClaudeBot", "PerplexityBot", "Bytespider"];

export function RobotsTxtGenerator({ slug }: { slug: string }) {
  const [mode, setMode] = useState("allow");
  const [disallow, setDisallow] = useState("/admin\n/api");
  const [sitemap, setSitemap] = useState("https://example.com/sitemap.xml");
  const [crawlDelay, setCrawlDelay] = useState("");
  const [blockAi, setBlockAi] = useState(false);

  const sitemapBad = sitemap.trim() !== "" && !isAbsUrl(sitemap.trim());
  const delay = parseNum(crawlDelay);
  const delayBad = crawlDelay.trim() !== "" && (delay == null || delay < 0 || delay > 60);

  const text = useMemo(() => {
    const lines = ["User-agent: *"];
    if (mode === "block") {
      lines.push("Disallow: /");
    } else {
      const paths = disallow
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((p) => (p.startsWith("/") || p.startsWith("*") ? p : `/${p}`));
      if (!paths.length) lines.push("Allow: /");
      else paths.forEach((p) => lines.push(`Disallow: ${p}`));
    }
    if (!delayBad && delay != null && delay > 0) lines.push(`Crawl-delay: ${delay}`);
    if (blockAi) {
      for (const bot of AI_BOTS) lines.push("", `User-agent: ${bot}`, "Disallow: /");
    }
    if (sitemap.trim() && !sitemapBad) lines.push("", `Sitemap: ${sitemap.trim()}`);
    return lines.join("\n") + "\n";
  }, [mode, disallow, sitemap, delay, delayBad, sitemapBad, blockAi]);

  return (
    <Panel>
      <Field label="Search engines may crawl">
        <select className="nx-select" value={mode} onChange={(e) => setMode(e.target.value)}>
          <Options
            items={[
              { value: "allow", label: tx("Everything except the paths below") },
              { value: "block", label: tx("Nothing (block the whole site)") },
            ]}
          />
        </select>
      </Field>
      {mode === "allow" ? (
        <Field label="Disallow paths (one per line)">
          <textarea className="nx-textarea" style={{ minHeight: 100 }} value={disallow} onChange={(e) => setDisallow(e.target.value)} />
        </Field>
      ) : null}
      <Check checked={blockAi} onChange={setBlockAi} label="Also block AI training crawlers (GPTBot, CCBot, Google-Extended…)" />
      <Field label="Sitemap URL">
        <input className="nx-input" value={sitemap} onChange={(e) => setSitemap(e.target.value)} />
      </Field>
      <Field label="Crawl-delay in seconds (optional)" hint="Google ignores Crawl-delay; Bing and Yandex respect it.">
        <input className="nx-input" inputMode="numeric" value={crawlDelay} onChange={(e) => setCrawlDelay(e.target.value)} />
      </Field>
      <ErrorMsg>
        {sitemapBad ? "Sitemap URL must be a full address starting with https://" : delayBad ? "Crawl-delay must be a number from 0 to 60." : ""}
      </ErrorMsg>
      <Toolbar>
        <CopyButton text={text} slug={slug} />
        <GhostBtn
          onClick={() => {
            downloadText("robots.txt", text);
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
      </Toolbar>
      <Field label="robots.txt">
        <textarea className="nx-textarea" value={text} readOnly spellCheck={false} />
      </Field>
    </Panel>
  );
}

/* ─── sitemap.xml ─── */

export function SitemapGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [base, setBase] = useState("https://example.com");
  const [paths, setPaths] = useState("/\n/about\n/blog\n/contact");
  const [changefreq, setChangefreq] = useState("weekly");
  const [priority, setPriority] = useState("0.8");
  const [lastmod, setLastmod] = useState(true);

  const result = useMemo(() => {
    const b = base.trim();
    if (!isAbsUrl(b)) return { error: tx("Base URL must be a full address like https://example.com"), xml: "", count: 0 };
    const pr = parseNum(priority);
    if (priority.trim() && (pr == null || pr < 0 || pr > 1)) return { error: tx("Priority must be between 0.0 and 1.0."), xml: "", count: 0 };
    const root = b.replace(/\/+$/, "");
    const bad: string[] = [];
    const seen = new Set<string>();
    const urls: string[] = [];
    for (const raw of paths.split("\n").map((p) => p.trim()).filter(Boolean)) {
      let loc = /^https?:\/\//i.test(raw) ? raw : `${root}${raw.startsWith("/") ? raw : `/${raw}`}`;
      try {
        loc = new URL(loc).toString();
      } catch {
        bad.push(raw);
        continue;
      }
      if (!seen.has(loc)) {
        seen.add(loc);
        urls.push(loc);
      }
    }
    if (bad.length) return { error: t("These lines are not valid URLs: {list}", { list: bad.slice(0, 3).join(", ") }), xml: "", count: 0 };
    if (!urls.length) return { error: tx("Add at least one page path."), xml: "", count: 0 };
    const today = new Date().toISOString().slice(0, 10);
    const body = urls
      .map((loc) =>
        [
          "  <url>",
          `    <loc>${escapeHtml(loc)}</loc>`,
          lastmod ? `    <lastmod>${today}</lastmod>` : "",
          `    <changefreq>${changefreq}</changefreq>`,
          pr != null ? `    <priority>${pr.toFixed(1)}</priority>` : "",
          "  </url>",
        ]
          .filter(Boolean)
          .join("\n")
      )
      .join("\n");
    return {
      error: "",
      count: urls.length,
      xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    };
  }, [base, paths, changefreq, priority, lastmod, t]);

  return (
    <Panel>
      <Field label="Base URL">
        <input className="nx-input" value={base} onChange={(e) => setBase(e.target.value)} />
      </Field>
      <Field label="Paths or full URLs (one per line)">
        <textarea className="nx-textarea" value={paths} onChange={(e) => setPaths(e.target.value)} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <Field label="Change frequency">
          <select className="nx-select" value={changefreq} onChange={(e) => setChangefreq(e.target.value)}>
            <Options items={["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"]} />
          </select>
        </Field>
        <Field label="Priority (0.0–1.0)">
          <input className="nx-input" inputMode="decimal" value={priority} onChange={(e) => setPriority(e.target.value)} />
        </Field>
      </div>
      <Check checked={lastmod} onChange={setLastmod} label="Add today's date as lastmod" />
      <ErrorMsg>{result.error}</ErrorMsg>
      <Toolbar>
        <CopyButton text={result.xml} slug={slug} />
        <GhostBtn
          disabled={!result.xml}
          onClick={() => {
            downloadText("sitemap.xml", result.xml, "application/xml");
            trackNetworkEvent("download", { tool: slug });
          }}
        >
          Download
        </GhostBtn>
      </Toolbar>
      {result.xml ? <Result>{result.count === 1 ? t("1 URL") : t("{n} URLs", { n: result.count })}</Result> : null}
      <Field label="XML">
        <textarea className="nx-textarea" value={result.xml} readOnly spellCheck={false} />
      </Field>
    </Panel>
  );
}

/* ─── Slug ─── */

export function SlugGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [input, setInput] = useState("");
  const [ascii, setAscii] = useState(false);
  const [underscore, setUnderscore] = useState(false);
  const [maxLen, setMaxLen] = useState("80");

  const lines = input.split("\n").filter((l) => l.trim());
  const ml = parseNum(maxLen);
  const out = lines.map((l) => toSlug(l, { ascii, sep: underscore ? "_" : "-", maxLen: ml && ml > 0 ? ml : undefined })).join("\n");
  const lostAll = lines.length > 0 && !out.replace(/\n/g, "");

  return (
    <Panel>
      <Field label="Title or text (one per line for bulk)">
        <textarea
          className="nx-textarea"
          style={{ minHeight: 100 }}
          value={input}
          placeholder="10 Best Free Tools for Small Business in 2026"
          onChange={(e) => setInput(e.target.value)}
          onBlur={() => input && trackNetworkEvent("tool_complete", { tool: slug, action: "generate" })}
        />
      </Field>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "end" }}>
        <Check checked={ascii} onChange={setAscii} label="Latin letters only (a–z, 0–9)" />
        <Check checked={underscore} onChange={setUnderscore} label="Use _ instead of -" />
        <Field label="Max length">
          <input className="nx-input" style={{ width: 100 }} inputMode="numeric" value={maxLen} onChange={(e) => setMaxLen(e.target.value)} />
        </Field>
      </div>
      <Toolbar>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{lostAll ? "Nothing is left in Latin-only mode — untick it to keep non-English letters." : ""}</ErrorMsg>
      <Result>{out ? <span style={{ whiteSpace: "pre-wrap", fontFamily: "var(--nx-mono)" }}>{out}</span> : t("Enter text to create a URL slug.")}</Result>
    </Panel>
  );
}

/* ─── Open Graph ─── */

export function OpenGraphGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [image, setImage] = useState("");
  const [type, setType] = useState("website");
  const [siteName, setSiteName] = useState("");

  const urlBad = url.trim() !== "" && !isAbsUrl(url.trim());
  const imgBad = image.trim() !== "" && !isAbsUrl(image.trim());

  const html = useMemo(() => {
    if (!title.trim()) return "";
    const T = title.trim();
    const D = description.trim();
    return [
      `<meta property="og:title" content="${escapeAttr(T)}" />`,
      D ? `<meta property="og:description" content="${escapeAttr(D)}" />` : "",
      url.trim() && !urlBad ? `<meta property="og:url" content="${escapeAttr(url.trim())}" />` : "",
      image.trim() && !imgBad ? `<meta property="og:image" content="${escapeAttr(image.trim())}" />` : "",
      `<meta property="og:type" content="${type}" />`,
      siteName.trim() ? `<meta property="og:site_name" content="${escapeAttr(siteName.trim())}" />` : "",
      `<meta name="twitter:card" content="${image.trim() && !imgBad ? "summary_large_image" : "summary"}" />`,
      `<meta name="twitter:title" content="${escapeAttr(T)}" />`,
      D ? `<meta name="twitter:description" content="${escapeAttr(D)}" />` : "",
      image.trim() && !imgBad ? `<meta name="twitter:image" content="${escapeAttr(image.trim())}" />` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }, [title, description, url, image, type, siteName, urlBad, imgBad]);

  let host = "";
  try {
    host = url.trim() ? new URL(url.trim()).hostname : "";
  } catch {
    host = "";
  }

  return (
    <Panel>
      <Field label="Title">
        <input className="nx-input" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <LengthMeter value={title} min={30} max={70} />
      <Field label="Description">
        <textarea className="nx-textarea" style={{ minHeight: 80 }} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <LengthMeter value={description} min={60} max={200} />
      <Field label="Page URL">
        <input className="nx-input" value={url} placeholder="https://example.com/page" onChange={(e) => setUrl(e.target.value)} />
      </Field>
      <Field label="Image URL" hint="Best size: 1200 × 630 px, under 5 MB.">
        <input className="nx-input" value={image} placeholder="https://example.com/cover.jpg" onChange={(e) => setImage(e.target.value)} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <Field label="Site name">
          <input className="nx-input" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </Field>
        <Field label="Type">
          <select className="nx-select" value={type} onChange={(e) => setType(e.target.value)}>
            <Options items={["website", "article", "product", "profile"]} />
          </select>
        </Field>
      </div>
      <ErrorMsg>{urlBad || imgBad ? "Page and image URLs must be full addresses starting with https://" : ""}</ErrorMsg>
      <Toolbar>
        <CopyButton text={html} slug={slug} />
      </Toolbar>
      {html ? (
        <>
          <Field label="Tags">
            <textarea className="nx-textarea" value={html} readOnly spellCheck={false} />
          </Field>
          <p className="nx-label">{t("Share preview")}</p>
          <div style={{ border: "1px solid var(--nx-line)", borderRadius: 12, overflow: "hidden", maxWidth: 520 }}>
            {image.trim() && !imgBad ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image.trim()} alt="" style={{ width: "100%", aspectRatio: "1.91 / 1", objectFit: "cover", display: "block", background: "var(--nx-bg)" }} />
            ) : null}
            <div style={{ padding: "0.6rem 0.8rem" }}>
              {host ? <div style={{ fontSize: "0.75rem", textTransform: "uppercase", opacity: 0.7 }}>{host}</div> : null}
              <strong style={{ display: "block" }}>{title.trim()}</strong>
              {description.trim() ? <div style={{ fontSize: "0.85rem", opacity: 0.85 }}>{description.trim().slice(0, 120)}</div> : null}
            </div>
          </div>
        </>
      ) : (
        <Result>{t("Add a title to generate Open Graph tags.")}</Result>
      )}
    </Panel>
  );
}

/* ─── Canonical ─── */

const TRACKING = /^(utm_[a-z]+|gclid|fbclid|msclkid|dclid|yclid|mc_cid|mc_eid|_ga|ref|igshid)$/i;

export function CanonicalUrlGenerator({ slug }: { slug: string }) {
  const t = useNxT();
  const [url, setUrl] = useState("");
  const [stripTracking, setStripTracking] = useState(true);
  const [stripAll, setStripAll] = useState(false);
  const [trailing, setTrailing] = useState("keep");
  const [error, setError] = useState("");
  const [out, setOut] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);

  const run = () => {
    const raw = url.trim();
    if (!raw) return setError("Enter the page URL first.");
    let u: URL;
    try {
      u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
      if (!/^https?:$/.test(u.protocol)) throw new Error("proto");
      if (!u.hostname.includes(".") && u.hostname !== "localhost") throw new Error("host");
    } catch {
      setOut("");
      return setError("Enter a valid absolute URL (https://…).");
    }
    u.hash = "";
    u.hostname = u.hostname.toLowerCase();
    const gone: string[] = [];
    for (const k of Array.from(u.searchParams.keys())) {
      if (stripAll || (stripTracking && TRACKING.test(k))) {
        u.searchParams.delete(k);
        if (!gone.includes(k)) gone.push(k);
      }
    }
    if (u.pathname !== "/") {
      if (trailing === "remove") u.pathname = u.pathname.replace(/\/+$/, "");
      if (trailing === "add" && !/\/$|\.[a-z0-9]{2,5}$/i.test(u.pathname)) u.pathname += "/";
    }
    const clean = u.toString();
    setOut(`<link rel="canonical" href="${escapeAttr(clean)}" />`);
    setRemoved(gone);
    setError("");
    trackNetworkEvent("tool_complete", { tool: slug, action: "generate" });
  };

  return (
    <Panel>
      <Field label="Page URL">
        <input className="nx-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/page?utm_source=x" />
      </Field>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        <Check checked={stripTracking} onChange={setStripTracking} label="Remove tracking parameters (utm_*, gclid, fbclid…)" />
        <Check checked={stripAll} onChange={setStripAll} label="Remove all query parameters" />
      </div>
      <Field label="Trailing slash">
        <select className="nx-select" value={trailing} onChange={(e) => setTrailing(e.target.value)}>
          <Options
            items={[
              { value: "keep", label: tx("Keep as typed") },
              { value: "remove", label: tx("Remove") },
              { value: "add", label: tx("Add") },
            ]}
          />
        </select>
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={run}>Generate</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {out ? <Result><span style={{ fontFamily: "var(--nx-mono)", wordBreak: "break-all" }}>{out}</span></Result> : null}
      {out && removed.length ? <p className="nx-hint">{t("Removed: {list}", { list: removed.join(", ") })}</p> : null}
    </Panel>
  );
}

/* ─── Keyword density ─── */

const STOP = new Set(
  "a an and are as at be but by for from has have he her his i in is it its of on or our she that the their them they this to was we were will with you your not can do if so than then there these those what when which who why how all any been into more most no only other out over some such up very just also about after before".split(
    " "
  )
);

export function KeywordDensity({ slug }: { slug: string }) {
  const t = useNxT();
  const [text, setText] = useState("");
  const [keyword, setKeyword] = useState("");
  const [skipStop, setSkipStop] = useState(true);

  const stats = useMemo(() => {
    const words = wordsOf(text.toLocaleLowerCase());
    const total = words.length;
    const phrase = wordsOf(keyword.trim().toLocaleLowerCase());
    let count = 0;
    if (phrase.length && total) {
      for (let i = 0; i <= words.length - phrase.length; i++) {
        if (phrase.every((p, j) => words[i + j] === p)) count++;
      }
    }
    const freq = new Map<string, number>();
    words.forEach((w) => {
      if (skipStop && (STOP.has(w) || w.length < 2)) return;
      freq.set(w, (freq.get(w) || 0) + 1);
    });
    const top = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 15)
      .map(([w, c]) => ({ w, c, d: (c / total) * 100 }));
    const density = total ? ((count * phrase.length) / total) * 100 : 0;
    return { total, unique: new Set(words).size, count, density, top, hasKw: phrase.length > 0 };
  }, [text, keyword, skipStop]);

  return (
    <Panel>
      <Field label="Content">
        <textarea
          className="nx-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => text && trackNetworkEvent("tool_complete", { tool: slug, action: "analyze" })}
        />
      </Field>
      <Field label="Keyword / phrase (optional)">
        <input className="nx-input" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      </Field>
      <Check checked={skipStop} onChange={setSkipStop} label="Hide common English words (the, and, of…) in the top list" />
      {stats.total ? (
        <>
          <Stats
            items={[
              { label: "Words", value: stats.total },
              { label: "Unique words", value: stats.unique },
              ...(stats.hasKw
                ? [
                    { label: "Keyword hits", value: stats.count },
                    { label: "Keyword density", value: `${fmtNum(stats.density, 2)}%` },
                  ]
                : []),
            ]}
          />
          {stats.hasKw ? (
            <p className="nx-hint">
              {stats.density > 3
                ? t("Above 3% can read as keyword stuffing — consider using synonyms.")
                : stats.count === 0
                  ? t("The keyword does not appear in this text.")
                  : t("A natural density is usually 0.5–2.5%.")}
            </p>
          ) : null}
          {stats.top.length ? (
            <div className="nx-table-wrap">
              <table className="nx-table">
                <thead>
                  <tr>
                    <th>{t("Word")}</th>
                    <th>{t("Count")}</th>
                    <th>{t("Density")}</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.top.map((r) => (
                    <tr key={r.w}>
                      <td>{r.w}</td>
                      <td>{r.c}</td>
                      <td>{fmtNum(r.d, 2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </>
      ) : (
        <Result>{t("Paste your content to see word counts and keyword density.")}</Result>
      )}
    </Panel>
  );
}

/* ─── Word counter ─── */

export function WordCounter({ slug }: { slug: string }) {
  const t = useNxT();
  const [text, setText] = useState("");
  const words = wordsOf(text).length;
  const chars = Array.from(text).length;
  const charsNoSpace = Array.from(text.replace(/\s/g, "")).length;
  const trimmed = text.trim();
  const sentences = trimmed ? (trimmed.match(/[^.!?\u0964\u0965\u3002\uff01\uff1f]+(?:[.!?\u0964\u0965\u3002\uff01\uff1f]+|$)/g) || []).filter((x) => wordsOf(x).length).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const readMin = words / 200;
  const speakMin = words / 130;
  const dur = (m: number) => (m === 0 ? "0" : m < 1 ? t("{s} sec", { s: Math.max(1, Math.round(m * 60)) }) : t("{m} min", { m: Math.round(m) }));

  return (
    <Panel>
      <Field label="Text">
        <textarea className="nx-textarea" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text && trackNetworkEvent("tool_use", { tool: slug })} />
      </Field>
      <Stats
        items={[
          { label: "Words", value: words },
          { label: "Characters", value: chars },
          { label: "Characters without spaces", value: charsNoSpace },
          { label: "Sentences", value: sentences },
          { label: "Paragraphs", value: paragraphs },
          { label: "Reading time", value: dur(readMin) },
          { label: "Speaking time", value: dur(speakMin) },
        ]}
      />
      <Toolbar>
        <GhostBtn disabled={!text} onClick={() => setText("")}>
          Clear
        </GhostBtn>
      </Toolbar>
    </Panel>
  );
}

/* ─── Case converter ─── */

function splitWords(s: string): string[] {
  return (
    s
      .replace(new RegExp(String.raw`([\p{Ll}\p{N}])(\p{Lu})`, "gu"), "$1 $2")
      .match(new RegExp(String.raw`[\p{L}\p{M}\p{N}]+`, "gu")) ?? []
  );
}
const cap = (w: string) => w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase();
const SMALL = new Set("a an and as at but by for in nor of on or the to up via vs".split(" "));

export function CaseConverter({ slug }: { slug: string }) {
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  const apply = (mode: string, fn: (s: string) => string) => {
    if (!text.trim()) return setError("Type or paste some text first.");
    setError("");
    setOut(fn(text));
    trackNetworkEvent("tool_complete", { tool: slug, action: mode });
  };

  return (
    <Panel>
      <Field label="Text">
        <textarea className="nx-textarea" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <Toolbar>
        <PrimaryBtn onClick={() => apply("upper", (s) => s.toLocaleUpperCase())}>UPPER CASE</PrimaryBtn>
        <GhostBtn onClick={() => apply("lower", (s) => s.toLocaleLowerCase())}>lower case</GhostBtn>
        <GhostBtn
          onClick={() =>
            apply("title", (s) => {
              let i = 0;
              return s.replace(new RegExp(String.raw`[\p{L}\p{M}\p{N}]+(?:['’][\p{L}]+)?`, "gu"), (w) => {
                const first = i++ === 0;
                return !first && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : cap(w);
              });
            })
          }
        >
          Title Case
        </GhostBtn>
        <GhostBtn
          onClick={() =>
            apply("sentence", (s) => s.toLocaleLowerCase().replace(new RegExp(String.raw`(^\s*|[.!?]\s+|\n\s*)(\p{Ll})`, "gu"), (_m, p: string, c: string) => p + c.toLocaleUpperCase()))
          }
        >
          Sentence case
        </GhostBtn>
        <GhostBtn onClick={() => apply("camel", (s) => splitWords(s).map((w, i) => (i ? cap(w) : w.toLocaleLowerCase())).join(""))}>camelCase</GhostBtn>
        <GhostBtn onClick={() => apply("pascal", (s) => splitWords(s).map(cap).join(""))}>PascalCase</GhostBtn>
        <GhostBtn onClick={() => apply("snake", (s) => splitWords(s).map((w) => w.toLocaleLowerCase()).join("_"))}>snake_case</GhostBtn>
        <GhostBtn onClick={() => apply("kebab", (s) => splitWords(s).map((w) => w.toLocaleLowerCase()).join("-"))}>kebab-case</GhostBtn>
        <GhostBtn onClick={() => apply("constant", (s) => splitWords(s).map((w) => w.toLocaleUpperCase()).join("_"))}>CONSTANT_CASE</GhostBtn>
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      <Field label="Output">
        <textarea className="nx-textarea" value={out} readOnly />
      </Field>
      <Toolbar>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
    </Panel>
  );
}

/* ─── Text cleaner ─── */

export function TextCleaner({ slug }: { slug: string }) {
  const t = useNxT();
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [error, setError] = useState("");
  const [opt, setOpt] = useState({ spaces: true, blank: true, quotes: false, invisible: true, lineBreaks: false });
  const [summary, setSummary] = useState("");

  const set = (k: keyof typeof opt) => (v: boolean) => setOpt((o) => ({ ...o, [k]: v }));

  const clean = () => {
    if (!text.trim()) return setError("Paste some text to clean.");
    setError("");
    let s = text.replace(/\r\n?/g, "\n");
    if (opt.invisible) s = s.replace(/[\u200B\u200E\u200F\u2060\uFEFF\u00AD]/g, "").replace(/[\u00A0\u2007\u202F]/g, " ");
    if (opt.quotes) s = s.replace(/[‘’‚‛]/g, "'").replace(/[“”„‟]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...");
    if (opt.lineBreaks) s = s.replace(/([^\n])\n(?!\n)/g, "$1 ");
    if (opt.spaces) s = s.replace(/[ \t]{2,}/g, " ").split("\n").map((l) => l.trim()).join("\n");
    if (opt.blank) s = s.replace(/\n{3,}/g, "\n\n");
    s = s.trim();
    setOut(s);
    setSummary(t("{a} → {b} characters", { a: Array.from(text).length, b: Array.from(s).length }));
    trackNetworkEvent("tool_complete", { tool: slug, action: "clean" });
  };

  return (
    <Panel>
      <Field label="Text">
        <textarea className="nx-textarea" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem" }}>
        <Check checked={opt.spaces} onChange={set("spaces")} label="Collapse extra spaces and trim lines" />
        <Check checked={opt.blank} onChange={set("blank")} label="Remove extra blank lines" />
        <Check checked={opt.invisible} onChange={set("invisible")} label="Remove invisible characters" />
        <Check checked={opt.quotes} onChange={set("quotes")} label="Straighten curly quotes and dashes" />
        <Check checked={opt.lineBreaks} onChange={set("lineBreaks")} label="Join broken lines (from PDFs)" />
      </div>
      <Toolbar>
        <PrimaryBtn onClick={clean}>Clean</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {out ? <Result>{summary}</Result> : null}
      <Field label="Cleaned">
        <textarea className="nx-textarea" value={out} readOnly />
      </Field>
    </Panel>
  );
}

/* ─── Lorem ipsum ─── */

const LOREM_WORDS = (
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum pellentesque habitant morbi tristique senectus netus malesuada fames ac turpis egestas integer feugiat scelerisque varius vitae congue mauris rhoncus aenean vel elit porta nibh venenatis cras semper auctor neque vivamus arcu felis bibendum mattis ullamcorper velit sed blandit massa"
).split(" ");
const LOREM_START = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";

function loremSentence(rand: () => number): string {
  const len = 6 + Math.floor(rand() * 10);
  const words: string[] = [];
  for (let i = 0; i < len; i++) words.push(LOREM_WORDS[Math.floor(rand() * LOREM_WORDS.length)]);
  if (len > 9) words[Math.floor(len / 2)] += ",";
  const s = words.join(" ");
  return s.charAt(0).toUpperCase() + s.slice(1) + ".";
}

export function LoremIpsum({ slug }: { slug: string }) {
  const [count, setCount] = useState("3");
  const [unit, setUnit] = useState("paragraphs");
  const [classic, setClassic] = useState(true);
  const [html, setHtml] = useState(false);
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  const generate = () => {
    const max = unit === "words" ? 2000 : unit === "sentences" ? 200 : 50;
    const n = parseNum(count);
    if (n == null || n < 1 || n > max || !Number.isInteger(n)) {
      return setError(unit === "words" ? "Choose 1 to 2000 words." : unit === "sentences" ? "Choose 1 to 200 sentences." : "Choose 1 to 50 paragraphs.");
    }
    setError("");
    const rand = Math.random;
    let text = "";
    if (unit === "words") {
      const w: string[] = classic ? LOREM_START.replace(/[.,]/g, "").toLowerCase().split(" ") : [];
      while (w.length < n) w.push(LOREM_WORDS[Math.floor(rand() * LOREM_WORDS.length)]);
      const s = w.slice(0, n).join(" ");
      text = s.charAt(0).toUpperCase() + s.slice(1) + ".";
    } else if (unit === "sentences") {
      const s: string[] = classic ? [LOREM_START] : [];
      while (s.length < n) s.push(loremSentence(rand));
      text = s.slice(0, n).join(" ");
    } else {
      const paras: string[] = [];
      for (let p = 0; p < n; p++) {
        const s: string[] = p === 0 && classic ? [LOREM_START] : [];
        const target = 4 + Math.floor(rand() * 4);
        while (s.length < target) s.push(loremSentence(rand));
        paras.push(s.join(" "));
      }
      text = html ? paras.map((p) => `<p>${p}</p>`).join("\n") : paras.join("\n\n");
    }
    setOut(text);
    trackNetworkEvent("tool_complete", { tool: slug, action: "generate", count: n });
  };

  return (
    <Panel>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <Field label="How many">
          <input className="nx-input" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
        </Field>
        <Field label="Of">
          <select className="nx-select" value={unit} onChange={(e) => setUnit(e.target.value)}>
            <Options
              items={[
                { value: "paragraphs", label: tx("Paragraphs") },
                { value: "sentences", label: tx("Sentences") },
                { value: "words", label: tx("Words") },
              ]}
            />
          </select>
        </Field>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        <Check checked={classic} onChange={setClassic} label="Start with “Lorem ipsum dolor sit amet…”" />
        {unit === "paragraphs" ? <Check checked={html} onChange={setHtml} label="Wrap in <p> tags" /> : null}
      </div>
      <Toolbar>
        <PrimaryBtn onClick={generate}>Generate</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      <Field label="Output">
        <textarea className="nx-textarea" value={out} readOnly />
      </Field>
    </Panel>
  );
}

/* ─── Duplicate lines ─── */

export function DuplicateLineRemover({ slug }: { slug: string }) {
  const t = useNxT();
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [trim, setTrim] = useState(true);
  const [dropEmpty, setDropEmpty] = useState(true);
  const [sort, setSort] = useState(false);

  const run = () => {
    if (!text.trim()) return setError("Paste some lines first.");
    setError("");
    const lines = text.split(/\r?\n/);
    const seen = new Set<string>();
    let kept: string[] = [];
    let dup = 0;
    let empty = 0;
    for (const raw of lines) {
      const line = trim ? raw.trim() : raw;
      if (dropEmpty && !line.trim()) {
        empty++;
        continue;
      }
      const key = ignoreCase ? line.toLocaleLowerCase() : line;
      if (seen.has(key)) {
        dup++;
        continue;
      }
      seen.add(key);
      kept.push(line);
    }
    if (sort) kept = [...kept].sort((a, b) => a.localeCompare(b));
    setOut(kept.join("\n"));
    setMsg(
      t("Removed {dup} duplicate line(s){empty}. {kept} unique line(s) left.", {
        dup,
        kept: kept.length,
        empty: empty ? t(" and {n} empty line(s)", { n: empty }) : "",
      })
    );
    trackNetworkEvent("tool_complete", { tool: slug, action: "dedupe", removed: dup });
  };

  return (
    <Panel>
      <Field label="Text (one item per line)">
        <textarea className="nx-textarea" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem" }}>
        <Check checked={ignoreCase} onChange={setIgnoreCase} label="Ignore upper/lower case" />
        <Check checked={trim} onChange={setTrim} label="Ignore spaces at line ends" />
        <Check checked={dropEmpty} onChange={setDropEmpty} label="Remove empty lines" />
        <Check checked={sort} onChange={setSort} label="Sort A–Z" />
      </div>
      <Toolbar>
        <PrimaryBtn onClick={run}>Remove duplicates</PrimaryBtn>
        <CopyButton text={out} slug={slug} />
      </Toolbar>
      <ErrorMsg>{error}</ErrorMsg>
      {msg && out !== "" ? <Result>{msg}</Result> : null}
      <Field label="Output">
        <textarea className="nx-textarea" value={out} readOnly />
      </Field>
    </Panel>
  );
}
