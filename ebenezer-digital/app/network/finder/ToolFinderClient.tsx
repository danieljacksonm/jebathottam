"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { searchNetworkToolsLocalized } from "@/lib/network/search";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { CATEGORY_LABELS } from "@/lib/network/types";
import { useNx } from "@/components/network/NxI18n";

const FALLBACK_CATS = ["image", "seo", "developer", "calculators"] as const;

export default function ToolFinderClient() {
  const { t, href, locale } = useNx();
  const [goal, setGoal] = useState("");
  const [submitted, setSubmitted] = useState("");
  const query = submitted || goal;
  const results = useMemo(
    () => (query.trim().length > 2 ? searchNetworkToolsLocalized(query, 5, locale === "en" ? undefined : t) : []),
    [query, locale, t]
  );

  return (
    <div className="nx-page py-10 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("What are you trying to accomplish?")}</h1>
      <p className="mt-2 text-[var(--nx-muted)]">
        {t("Describe the task in plain language. We recommend tools that actually exist on this network.")}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(goal);
          trackNetworkEvent("search", { q: goal, source: "finder" });
        }}
      >
        <textarea
          className="nx-textarea mt-6"
          value={goal}
          onChange={(e) => {
            setGoal(e.target.value);
            setSubmitted("");
          }}
          placeholder={t("Example: I need to reduce the size of a photo for my website.")}
          aria-label={t("Describe your goal")}
        />
        <button type="submit" className="nx-btn nx-btn-primary mt-3">
          {t("Find tools")}
        </button>
      </form>
      <div className="mt-8 space-y-3" aria-live="polite">
        {results.map((tool) => (
          <div key={tool.id} className="nx-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="font-semibold">{t(tool.name)}</p>
              <p className="text-sm text-[var(--nx-muted)]">{t(tool.description)}</p>
            </div>
            <Link href={href(`/network/tools/${tool.slug}`)} className="nx-btn nx-btn-primary shrink-0">
              {t("Use tool")}
            </Link>
          </div>
        ))}
        {query.trim().length > 2 && results.length === 0 ? (
          <div className="text-center py-6">
            <p className="font-semibold">{t("We couldn't find that tool yet.")}</p>
            <p className="mt-2 text-sm text-[var(--nx-muted)]">{t("Try one of these categories:")}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {FALLBACK_CATS.map((c) => (
                <Link key={c} href={href(`/network/tools/c/${c}`)} className="nx-chip">
                  {t(CATEGORY_LABELS[c])}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
