"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { TOOLS, TOOL_CATEGORY_GROUPS, type Tool } from "./data";
import { resolveToolImage } from "@/lib/affiliate/images";
import { AffiliateMedia } from "@/components/AffiliateMedia";
import { VISIT_REL, visitUrl } from "./affiliate-links";

export function domainFromUrl(url: string): string | undefined {
  try {
    if (!url.startsWith("http")) return undefined;
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

function Row({ tool }: { tool: Tool }) {
  const image = resolveToolImage({ name: tool.name, logoImg: tool.logoImg, logo: tool.logo, domain: tool.domain || domainFromUrl(tool.url) });
  const href = visitUrl(tool);
  const ext = href.startsWith("http");
  return (
    <li className="sw-row">
      <AffiliateMedia image={image} size="thumb" />
      <div className="sw-main">
        <div className="sw-name">
          <Link href={`/${tool.id}`}>{tool.name}</Link>
          {tool.badge ? <span className="sw-badge">{tool.badge}</span> : null}
        </div>
        <p>{tool.tagline}</p>
        <small>{tool.category} · {tool.pricing.free ? "Free tier" : tool.pricing.paidLabel || tool.pricing.paid || "Paid"}</small>
      </div>
      <div className="sw-act">
        <Link href={`/${tool.id}`} className="ft-btn sm">Review</Link>
        <a href={href} target={ext ? "_blank" : undefined} rel={ext ? VISIT_REL : undefined} className="ft-btn sm primary" aria-label={`Visit ${tool.name} (opens official site)`}>
          Visit <ExternalLink width={13} height={13} aria-hidden="true" />
        </a>
      </div>
    </li>
  );
}

export function SoftwareDirectory({ only }: { only?: string } = {}) {
  const [group, setGroup] = useState(only || "All");
  const [q, setQ] = useState("");
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("q");
    if (s) setQ(s.slice(0, 80));
  }, []);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const cats = group === "All" ? null : TOOL_CATEGORY_GROUPS.find((g) => g.id === group)?.categories || [];
    return TOOLS.filter((t) => {
      if (cats && !cats.includes(t.category)) return false;
      if (!s) return true;
      return [t.name, t.tagline, t.category, t.bestFor, ...t.pros].join(" ").toLowerCase().includes(s);
    });
  }, [group, q]);
  return (
    <div>
      <div className="sw-filter">
        <label className="ft-search sw-search">
          <Search width={16} height={16} strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Filter software</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter software, e.g. CRM, video, coding" aria-label="Filter software" />
        </label>
        {!only && <div className="ft-chips" role="group" aria-label="Software groups">
          {["All", ...TOOL_CATEGORY_GROUPS.map((g) => g.id)].map((g) => (
            <button key={g} type="button" className="ft-chip" aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g === "All" ? "All" : TOOL_CATEGORY_GROUPS.find((x) => x.id === g)?.label || g}
            </button>
          ))}
        </div>}
      </div>
      <p className="ft-count" aria-live="polite">{list.length} product{list.length === 1 ? "" : "s"}</p>
      <ul className="sw-list">
        {list.map((t) => <Row key={t.id} tool={t} />)}
      </ul>
      {!list.length ? <p className="ft-empty">Nothing matches that filter.</p> : null}
    </div>
  );
}
