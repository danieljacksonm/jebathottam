"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { searchNetworkToolsLocalized } from "@/lib/network/search";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { CATEGORY_LABELS } from "@/lib/network/types";
import { tx } from "@/lib/network/i18n";
import { useNx } from "@/components/network/NxI18n";
import Link from "next/link";

const EXAMPLES = [
  tx("Compress an image"),
  tx("Convert photo to WebP"),
  tx("Calculate GST"),
  tx("Format JSON"),
  tx("Generate a QR code"),
  tx("Create an SEO meta description"),
  tx("Convert units"),
  tx("Clean text"),
];

const FALLBACK_CATS = ["image", "seo", "developer", "calculators"] as const;

export function NetworkSearch({ large, initialQuery = "" }: { large?: boolean; initialQuery?: string }) {
  const router = useRouter();
  const { t, href, locale } = useNx();
  const [query, setQuery] = useState(initialQuery);
  const [placeholder, setPlaceholder] = useState(EXAMPLES[0]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (large) return;
    let i = 0;
    const id = window.setInterval(() => {
      i = (i + 1) % EXAMPLES.length;
      setPlaceholder(EXAMPLES[i]);
    }, 2800);
    return () => window.clearInterval(id);
  }, [large]);

  const results = useMemo(
    () => (query.trim().length >= 2 ? searchNetworkToolsLocalized(query, 6, locale === "en" ? undefined : t) : []),
    [query, locale, t]
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    trackNetworkEvent("search", { q });
    if (!q) {
      router.push(href("/network/tools"));
      return;
    }
    router.push(href(`/network/tools?q=${encodeURIComponent(q)}`));
  }

  return (
    <div className={`relative ${large ? "max-w-xl" : "max-w-xl"}`}>
      <form className="nx-search" onSubmit={submit}>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 180)}
          placeholder={large ? t("What do you want to do?") : t(placeholder)}
          aria-label={t("Search tools")}
          autoComplete="off"
        />
        <button type="submit" className="nx-btn nx-btn-primary shrink-0">
          {t("Search")}
        </button>
      </form>
      {open && query.trim().length >= 2 ? (
        <div
          className="absolute z-20 mt-2 w-full rounded-xl border border-[var(--nx-line)] bg-[var(--nx-bg-elev)] p-2 shadow-lg"
          role="listbox"
        >
          {results.length > 0 ? (
            results.map((tool) => (
              <Link
                key={tool.id}
                href={href(`/network/tools/${tool.slug}`)}
                className="block rounded-lg px-3 py-2.5 text-sm hover:bg-[var(--nx-brand-soft)]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  trackNetworkEvent("search_result_click", { slug: tool.slug, q: query });
                  setOpen(false);
                }}
              >
                <span className="font-semibold">{t(tool.name)}</span>
                <span className="mt-0.5 block text-xs text-[var(--nx-muted)]">{t(tool.description)}</span>
                <span className="mt-1 inline-block text-[0.65rem] font-bold uppercase tracking-wide text-[var(--nx-brand)]">
                  {t(CATEGORY_LABELS[tool.category])} · {t("Use Tool")}
                </span>
              </Link>
            ))
          ) : (
            <div className="px-3 py-4 text-sm text-[var(--nx-muted)]">
              <p className="font-semibold text-[var(--nx-ink)]">{t("We couldn't find that tool.")}</p>
              <p className="mt-1">{t("Try one of these categories:")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {FALLBACK_CATS.map((c) => (
                  <Link key={c} href={href(`/network/tools/c/${c}`)} className="nx-chip">
                    {t(CATEGORY_LABELS[c])}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
