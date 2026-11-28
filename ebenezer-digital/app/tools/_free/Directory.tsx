"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { FREE_TOOL_CATEGORIES, type FreeToolCategory } from "./registry";
import { ALL_FREE_TOOLS } from "./registry-net";
import { ToolCard } from "./icons";
import { CATEGORY_META, categorySlug } from "./categories";
import { useNx } from "@/components/network/NxI18n";

type Card = { slug: string; name: string; category: FreeToolCategory; description: string; keywords?: string[] };
const ALL: Card[] = ALL_FREE_TOOLS;

export function Directory({ only }: { only?: FreeToolCategory }) {
  const { t, locale } = useNx();
  const pool = only ? ALL.filter((t) => t.category === only) : ALL;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<FreeToolCategory | "All">("All");
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("q");
    if (s) setQ(s.slice(0, 80));
  }, []);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return pool.filter((t) => (cat === "All" || t.category === cat) && (!s || [t.name, t.description, t.category, ...(t.keywords || [])].join(" ").toLowerCase().includes(s)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, cat, only]);
  const cats = (only ? [only] : FREE_TOOL_CATEGORIES).filter((c) => pool.some((t) => t.category === c));
  return (
    <>
      <div className="ft-filter">
        <label className="ft-search">
          <Search width={18} height={18} strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Search tools</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={only ? t("Search these {n} tools", { n: pool.length }) : t("Search {n} tools, e.g. compress, GST, QR", { n: ALL.length })} aria-label={t("Search tools")} />
        </label>
        {!only && (
          <div className="ft-chips" role="group" aria-label={t("Filter by category")}>
            {(["All", ...cats] as const).map((c) => (
              <button key={c} type="button" className="ft-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
                {c === "All" ? t("All") : t(c)} <span>{c === "All" ? ALL.length : ALL.filter((t) => t.category === c).length}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="ft-count" aria-live="polite">{list.length} tool{list.length === 1 ? "" : "s"}{q.trim() ? ` matching “${q.trim()}”` : ""}</p>
      {cats.filter((c) => cat === "All" || c === cat).map((c) => {
        const items = list.filter((t) => t.category === c);
        if (!items.length) return null;
        return (
          <section key={c} id={c} className="ft-sec ft-group">
            {!only && (
              <div className="ft-sechead">
                <h2>{c}</h2>
                <Link href={`/${categorySlug(c)}`}>{CATEGORY_META.find((m) => m.category === c)?.label || c} →</Link>
              </div>
            )}
            <div className="ft-cards">
              {items.map((t) => <ToolCard key={t.slug} t={t} />)}
            </div>
          </section>
        );
      })}
      {!list.length && <p className="ft-empty">{t("No tools match “{q}”.", { q })} <button type="button" className="ft-btn sm" onClick={() => (setQ(""), setCat("All"))}>{t("Clear search")}</button></p>}
    </>
  );
}
