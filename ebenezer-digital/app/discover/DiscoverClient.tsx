"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";
import { discoverShellCopy } from "@/lib/i18n/discover-shell";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { classifyDiscoverQuery, DISCOVER_SUGGESTIONS, type DiscoverResult } from "@/lib/discover/classify";
import { DIRECTORY, DIRECTORY_GOALS, matchesDirectory, type DirectoryEntry } from "@/lib/discover/directory";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { EcosystemNav } from "@/components/EcosystemNav";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { ChannelLogo } from "@/components/ChannelLogo";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";

type Props = { initialQuery?: string; initialResult?: DiscoverResult | null; initialGoal?: string };

const IMAGE_FOR: Record<string, string> = {
  services: "/discover/sites/services.webp",
  store: "/discover/sites/store.webp",
  tools: "/discover/sites/picks.webp",
  products: "/discover/sites/hardware.webp",
  info: "/discover/sites/journal.webp",
  freetools: "/discover/sites/freetools.webp",
  saas: "/discover/sites/saas.webp",
  ai: "/discover/sites/ai.webp",
};

function track(payload: Record<string, unknown>) {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/discover", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/discover", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  } catch {
    /* tracking is optional */
  }
}

function syncUrl(q: string, goal: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (goal && goal !== "all") params.set("goal", goal);
  const qs = params.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

export default function DiscoverClient({ initialQuery = "", initialResult = null, initialGoal = "all" }: Props) {
  const locale = useRequestLocale();
  const copy = discoverShellCopy(locale);
  const goalLabel = (id: string) => {
    const map: Record<string, string | undefined> = {
      all: (copy as any).goalAll,
      build: (copy as any).goalBuild,
      buy: (copy as any).goalBuy,
      compare: (copy as any).goalCompare,
      learn: (copy as any).goalLearn,
      free: (copy as any).goalFree,
    };
    return map[id];
  };

  const [q, setQ] = useState(initialQuery);
  const [result, setResult] = useState<DiscoverResult | null>(initialResult);
  const [goal, setGoal] = useState(DIRECTORY_GOALS.some((g) => g.id === initialGoal) ? initialGoal : "all");

  const visible = useMemo<DirectoryEntry[]>(
    () =>
      DIRECTORY.filter(
        (e) => (goal === "all" || e.goals.includes(goal as DirectoryEntry["goals"][number])) && matchesDirectory(e, q)
      ),
    [goal, q]
  );

  function run(text: string) {
    const query = text.trim().slice(0, 200);
    if (!query) {
      setResult(null);
      syncUrl("", goal);
      return;
    }
    const r = classifyDiscoverQuery(query);
    setResult(r);
    syncUrl(query, goal);
    track({ q: query });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(q);
  }

  function pick(goalId: string) {
    setGoal(goalId);
    syncUrl(result ? result.query : "", goalId);
  }

  function clear() {
    setQ("");
    setResult(null);
    syncUrl("", goal);
  }

  return (
    <div className="discover-root">
      <EcosystemNav active="discover" variant="light" />
      <header className="dx-header">
        <div className="dx-wrap dx-header-row">
          <ChannelLogo channel="discover" href="/" variant="light" />
          <nav aria-label="Discover" className="dx-header-nav">
            <a href="#sites">{copy.navSites}</a>
            <a href="#how">{copy.navHow}</a>
          </nav>
          <LanguageSwitcher compact variant="light" />
        </div>
      </header>

      <main id="main">
        <section className="dx-hero">
          <div className="dx-wrap">
            <h1 className="dx-h1">{copy.h1}</h1>
            <p className="dx-lede">{copy.lede || copy.lead}</p>

            <form onSubmit={onSubmit} role="search" className="dx-search" action="" method="get">
              <label htmlFor="discover-q" className="sr-only">
                {copy.whatNeed || copy.searchAria}
              </label>
              <Search className="dx-search-icon" aria-hidden="true" />
              <input
                id="discover-q"
                name="q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={copy.searchPh}
                autoComplete="off"
                enterKeyHint="search"
                maxLength={200}
              />
              <button type="submit" className="dx-btn">
                {copy.searchBtn}
              </button>
            </form>

            <div className="dx-try">
              <span>{copy.tryLabel || "Try:"}</span>
              <ul>
                {DISCOVER_SUGGESTIONS.slice(0, 6).map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => {
                        setQ(s);
                        run(s);
                      }}
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {result ? (
          <section className="dx-results" aria-live="polite" aria-labelledby="results-h">
            <div className="dx-wrap">
              <div className="dx-results-head">
                <div>
                  <h2 id="results-h" className="dx-h2">
                    {(copy.whereToGo || "Where to go for “{q}”").replace("{q}", result.query)}
                  </h2>
                  <p className="dx-muted">{result.summary}</p>
                </div>
                <button type="button" className="dx-link-btn" onClick={clear}>
                  {copy.clearSearch || "Clear search"}
                </button>
              </div>

              <ol className="dx-rec-list">
                {result.options.map((o, i) => (
                  <li key={o.id}>
                    <a
                      href={o.href}
                      className={`dx-rec ${i === 0 ? "dx-rec-first" : ""}`}
                      onClick={() =>
                        track({ action: "click", query: result.query, intent: result.primaryIntent, destination: o.id })
                      }
                    >
                      <img
                        src={IMAGE_FOR[o.id] || IMAGE_FOR.services}
                        alt=""
                        width={640}
                        height={400}
                        loading={i === 0 ? "eager" : "lazy"}
                        decoding="async"
                        className="dx-rec-img"
                      />
                      <div className="dx-rec-body">
                        <p className="dx-kicker">
                          {i === 0 ? copy.bestMatch : ""}
                          {o.platform}
                        </p>
                        <h3 className="dx-h3">{o.title}</h3>
                        <p className="dx-muted">{o.why}</p>
                        <span className="dx-cta">
                          {o.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </a>
                  </li>
                ))}
              </ol>

              {result.followUps.length > 0 ? (
                <p className="dx-followups">
                  {copy.notQuite || "Not quite right? Narrow it down:"} {result.followUps.slice(0, 3).join(" ")}
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        <section id="sites" className="dx-sites" aria-labelledby="sites-h">
          <div className="dx-wrap">
            <div className="dx-sites-head">
              <h2 id="sites-h" className="dx-h2">
                All Ebenezer sites
              </h2>
              <p className="dx-muted" aria-live="polite">
                {visible.length === DIRECTORY.length
                  ? `${DIRECTORY.length} sites`
                  : `${visible.length} of ${DIRECTORY.length} sites match`}
              </p>
            </div>

            <div className="dx-filters" role="group" aria-label={copy.filterAria}>
              {DIRECTORY_GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={goal === g.id}
                  className="dx-filter"
                  onClick={() => pick(g.id)}
                >
                  {goalLabel(g.id) || g.label}
                </button>
              ))}
            </div>

            {visible.length === 0 ? (
              <div className="dx-empty">
                <p>{copy.noMatch}</p>
                <button
                  type="button"
                  className="dx-link-btn"
                  onClick={() => {
                    setGoal("all");
                    clear();
                  }}
                >
                  Show all sites
                </button>
              </div>
            ) : (
              <ul className="dx-grid">
                {visible.map((e) => (
                  <li key={e.id}>
                    <a href={e.href} className="dx-card">
                      <img src={e.image} alt={`${e.name} home page`} width={640} height={400} loading="lazy" decoding="async" />
                      <div className="dx-card-body">
                        <h3 className="dx-h3">
                          {e.name}
                          <ArrowUpRight className="dx-card-arrow" aria-hidden="true" />
                        </h3>
                        <p className="dx-domain">{e.domain}</p>
                        <p className="dx-card-text">{e.summary}</p>
                        <p className="dx-tags">{e.examples.join(" · ")}</p>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section id="how" className="dx-how" aria-labelledby="how-h">
          <div className="dx-wrap dx-how-grid">
            <h2 id="how-h" className="dx-h2">
              How Discover decides
            </h2>
            <div className="dx-how-text">
              <p>
                Your words are matched against fixed rules: hardware terms and a rupee budget point to Products, “compare”
                or a software name points to Software Picks, “free” with a task like PDF or GST points to Free Tools, and so
                on. The same search always gives the same answer.
              </p>
              <p>
                Discover only sends you to a site. It does not list prices or stock; those live on the site itself. Nothing
                you type is stored with your name.
              </p>
            </div>
          </div>
        </section>

        <div className="dx-wrap">
          <SiteLegalLinks className="dx-legal" linkClassName="hover:text-slate-900" />
        </div>
      </main>
      <EcosystemFooter />
    </div>
  );
}
