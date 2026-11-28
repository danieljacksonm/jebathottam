import { usePathname } from "next/navigation";
import { switcherLocales } from "@/lib/i18n/page-ui";
import { CHROME_LOCALES } from "@/lib/i18n/site-chrome";
import { LOCALE_LABELS, LOCALE_SHORT } from "@/lib/i18n/locale-registry";
import { LOCALE_META, isPublishedLocaleCode } from "@/lib/i18n/supported-locales";
import { useShellMessages } from "@/lib/i18n/use-shell-messages";
import type { SeoLocale } from "@/lib/site-url";

const SITE_BLOG_LOCALES = new Set<string>(["ta", "hi"]);

function localeHref(pathname: string, locale: SeoLocale): string {
  const clean = pathname.replace(/^\/[a-z]{2}(\/|$)/i, "/") || "/";
  const base = clean === "/" ? "" : clean;
  // Per-host site-blog posts are only translated into ta/hi (lib/site-blog.ts); any other
  // locale would 404 (or bounce to the journal host), so fall back to the English URL.
  if (/^\/blog(\/|$)/.test(base) && !SITE_BLOG_LOCALES.has(locale)) return base;
  return locale === "en" ? base || "/" : `/${locale}${base}`;
}

export function LanguageSwitcher({
  compact = false,
  variant = "dark",
  locales,
}: {
  compact?: boolean;
  variant?: "dark" | "light";
  /** Override the studio list. Journal, news, and info pass the chrome locales. */
  locales?: readonly SeoLocale[];
}) {
  const pathname = usePathname() || "/";
  const shell = useShellMessages();
  // Only our 21 supported languages (+ English), never the full SEO registry.
  const ALLOWED = new Set<string>(CHROME_LOCALES);
  const UI_LOCALES = (locales?.length ? locales : switcherLocales()).filter((l) => ALLOWED.has(l));
  const current =
    (pathname.match(/^\/([a-z]{2})(\/|$)/i)?.[1]?.toLowerCase() as SeoLocale | undefined) ||
    "en";

  if (UI_LOCALES.length <= 1) {
    return null;
  }

  const useCompactNav = UI_LOCALES.length > 12;

  const inactiveClass =
    variant === "light"
      ? "rounded px-2 py-0.5 text-xs text-slate-500 hover:text-slate-900"
      : "rounded px-2 py-0.5 text-xs text-white/50 hover:text-white";
  const activeClass =
    variant === "light"
      ? "rounded px-2 py-0.5 text-xs font-medium bg-emerald-500/15 text-emerald-700"
      : "rounded px-2 py-0.5 text-xs font-medium bg-emerald-500/20 text-emerald-300";
  const selectClass =
    variant === "light" ? "lang-switcher-select lang-switcher-select-light" : "lang-switcher-select";

  const labelFor = (loc: SeoLocale) => {
    if (isPublishedLocaleCode(loc)) return LOCALE_META[loc].nativeName || LOCALE_META[loc].name;
    return LOCALE_LABELS[loc] || loc.toUpperCase();
  };
  const langAria = shell.language || "Language";

  return (
    <div className="lang-switcher">
      {!useCompactNav && (
        <nav
          aria-label={langAria}
          className={compact ? "hidden items-center gap-1 sm:flex sm:flex-wrap" : "hidden items-center gap-2 md:flex md:flex-wrap"}
        >
          {/* Plain <a>, not next/link: the root layout renders per-locale data (html lang/dir,
              window.__EBEN_PAGE_UI__ / __EBEN_HOST_PAGES__) from the x-eben-locale header and is kept
              across client-side navigations, so switching language must be a full page load. */}
          {UI_LOCALES.map((loc) => (
            <a
              key={loc}
              href={localeHref(pathname, loc)}
              className={loc === current ? activeClass : inactiveClass}
              hrefLang={loc}
            >
              {LOCALE_SHORT[loc] || loc.toUpperCase()}
            </a>
          ))}
        </nav>
      )}
      <label className="sr-only" htmlFor="eben-lang-select">
        {langAria}
      </label>
      <select
        id="eben-lang-select"
        value={UI_LOCALES.includes(current) ? current : "en"}
        onChange={(e) => {
          const next = e.target.value as SeoLocale;
          window.location.href = localeHref(pathname, next);
        }}
        className={
          useCompactNav
            ? selectClass
            : compact
              ? `${selectClass} sm:hidden`
              : `${selectClass} md:hidden`
        }
        aria-label={langAria}
      >
        {UI_LOCALES.map((loc) => (
          <option key={loc} value={loc}>
            {labelFor(loc)}
          </option>
        ))}
      </select>
    </div>
  );
}
