"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { outboundAnchorProps } from "@/lib/outbound-link";
import {
  BookOpen,
  Home,
  Moon,
  Monitor,
  Search,
  Sparkles,
  Sun,
  Wrench,
  LayoutGrid,
} from "lucide-react";
import { AI_URL, JOURNAL_URL, PRODUCTS_URL, SITE_URL, STORE_URL, TOOLS_URL } from "@/lib/site-url";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { EcosystemNav } from "@/components/EcosystemNav";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { ChannelLogo } from "@/components/ChannelLogo";
import { trackNetworkEvent } from "@/lib/network/analytics";
import { PUBLIC_CATEGORIES } from "@/lib/network/paths";
import { CATEGORY_LABELS } from "@/lib/network/types";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { NX_LOCALES, tx } from "@/lib/network/i18n";
import { useNx } from "@/components/network/NxI18n";

const CATEGORY_RE = /^\/tools\/(developer|seo|image|images|pdf|text|calculators?|business|ai|converter)\/?$/;

const NAV = [
  { href: "/network/tools", label: tx("Tools"), key: "tools" },
  { href: "/network/tools/c/developer", label: tx("Categories"), key: "categories" },
  { href: "/network/guides", label: tx("Guides"), key: "guides" },
  { href: "/network/resources", label: tx("Resources"), key: "resources" },
];

/** Public path without the locale prefix (`/ta/tools/x` → `/tools/x`). */
function barePath(pathname: string): string {
  const m = /^\/([a-z]{2})(\/.*)?$/.exec(pathname);
  if (m && (NX_LOCALES as readonly string[]).includes(m[1])) return m[2] || "/";
  return pathname.startsWith("/network") ? pathname.slice("/network".length) || "/" : pathname;
}

function navKey(bare: string): string {
  if (CATEGORY_RE.test(bare)) return "categories";
  if (bare === "/tools" || bare.startsWith("/tools/")) return "tools";
  if (bare.startsWith("/guides")) return "guides";
  if (bare.startsWith("/resources")) return "resources";
  if (bare === "/" || bare === "") return "home";
  return "";
}

type ThemeMode = "light" | "dark" | "system";

function resolveTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "system") {
    if (typeof window === "undefined") return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode;
}

export function NetworkShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const { t, href, locale } = useNx();
  const active = navKey(barePath(pathname));
  const [mode, setMode] = useState<ThemeMode>("system");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = localStorage.getItem("eben-network-theme-mode") as ThemeMode | null;
    const legacy = localStorage.getItem("eben-network-theme") as "light" | "dark" | null;
    const nextMode: ThemeMode = saved || (legacy ? legacy : "system");
    setMode(nextMode);
    setTheme(resolveTheme(nextMode));
  }, []);

  useEffect(() => {
    const applied = resolveTheme(mode);
    setTheme(applied);
    const root = document.querySelector(".nx-root") as HTMLElement | null;
    if (root) root.dataset.theme = applied;
    localStorage.setItem("eben-network-theme-mode", mode);
    if (mode === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => setTheme(resolveTheme("system"));
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
  }, [mode]);

  useEffect(() => {
    const root = document.querySelector(".nx-root") as HTMLElement | null;
    if (root) root.dataset.theme = theme;
  }, [theme]);

  function cycleTheme() {
    setMode((m) => (m === "light" ? "dark" : m === "dark" ? "system" : "light"));
  }

  const ThemeIcon = mode === "system" ? Monitor : theme === "light" ? Moon : Sun;

  const mobile = [
    { href: "/network", label: t("Home"), icon: Home, key: "home" },
    { href: "/network/tools", label: t("Tools"), icon: Wrench, key: "tools" },
    { href: "/network/tools/c/developer", label: t("Browse"), icon: LayoutGrid, key: "categories" },
    { href: "/network/resources", label: t("Learn"), icon: BookOpen, key: "resources" },
    { href: `${AI_URL}?mode=general`, label: "AI", icon: Sparkles, external: true, key: "ai" },
  ];
  const themeLabel = mode === "system" ? t("System") : mode === "dark" ? t("Dark") : t("Light");
  const switcher = (
    <LanguageSwitcher compact locales={NX_LOCALES} variant={theme === "light" ? "light" : "dark"} />
  );

  return (
    <div className="nx-root has-mobile-pad" data-theme={theme} lang={locale}>
      <EcosystemNav active="network" variant={theme === "light" ? "light" : "dark"} />
      <header className="nx-header">
        <div className="nx-page nx-header-inner">
          <ChannelLogo channel="network" href={href("/network")} variant={theme === "light" ? "light" : "dark"} />
          <nav className="nx-nav" aria-label={t("Primary")}>
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={href(item.href)}
                className={active === item.key ? "is-active" : undefined}
                aria-current={active === item.key ? "page" : undefined}
              >
                {t(item.label)}
              </Link>
            ))}
            <a
              href={`${AI_URL}?mode=general`}
              onClick={() => trackNetworkEvent("ai_click", { from: "header" })}
             {...outboundAnchorProps(`${AI_URL}?mode=general`, "network")}>
              AI
            </a>
            <Link
              href={href("/network/tools")}
              className="nx-btn nx-btn-ghost !py-2 !px-2"
              aria-label={t("Search tools")}
              title={t("Search tools")}
            >
              <Search className="h-4 w-4" />
            </Link>
            <Link href={href("/network/tools")} className="nx-btn nx-btn-primary !py-2 !px-3 !text-sm">
              {t("Explore Tools")}
            </Link>
            <button
              type="button"
              className="nx-btn nx-btn-ghost !py-2 !px-2"
              aria-label={t("Theme: {mode}. Click to change.", { mode: themeLabel })}
              title={t("Theme: {mode}. Click to change.", { mode: themeLabel })}
              onClick={cycleTheme}
            >
              <ThemeIcon className="h-4 w-4" />
            </button>
          </nav>
          <div className="nx-header-lang">{switcher}</div>
          <div className="nx-header-mobile">
            <Link href={href("/network/tools")} aria-label={t("Search tools")} className="nx-btn nx-btn-ghost !p-2">
              <Search className="h-4 w-4" />
            </Link>
            <button
              type="button"
              className="nx-btn nx-btn-ghost !p-2"
              aria-label={t("Theme: {mode}. Click to change.", { mode: themeLabel })}
              onClick={cycleTheme}
            >
              <ThemeIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="nx-footer">
        <div className="nx-page grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="font-bold">Ebenezer Digital Network</p>
            <p className="mt-2 text-sm text-[var(--nx-muted)] max-w-sm">
              {t("Free tools that just work — fast, private in your browser, and simple enough for anyone.")}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--nx-muted)]">{t("Tools")}</p>
            <div className="mt-3 flex flex-col gap-2">
              <Link href={href("/network/tools")}>{t("All tools")}</Link>
              {PUBLIC_CATEGORIES.slice(0, 4).map((c) => (
                <Link key={c} href={href(`/network/tools/c/${c}`)}>
                  {t(CATEGORY_LABELS[c])}
                </Link>
              ))}
              <Link href={href("/network/finder")}>{t("Tool finder")}</Link>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--nx-muted)]">{t("Learn")}</p>
            <div className="mt-3 flex flex-col gap-2">
              <Link href={href("/network/developers")}>{t("Developers")}</Link>
              <Link href={href("/network/resources")}>{t("Resources")}</Link>
              <Link href={href("/network/guides")}>{t("Guides")}</Link>
              <a href={JOURNAL_URL} {...outboundAnchorProps(JOURNAL_URL, "network")}>{t("Journal")}</a>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--nx-muted)]">{t("Company")}</p>
            <div className="mt-3 flex flex-col gap-2">
              <Link href={href("/network/about")}>{t("About")}</Link>
              <Link href={href("/network/contact")}>{t("Contact")}</Link>
              <Link href={href("/network/privacy")}>{t("Privacy")}</Link>
              <Link href={href("/network/terms")}>{t("Terms")}</Link>
              <Link href={href("/network/affiliate-disclosure")}>{t("Affiliate disclosure")}</Link>
            </div>
          </div>
        </div>
        <div className="nx-page mt-10 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--nx-line)] pt-6 text-sm text-[var(--nx-muted)]">
          <a href={SITE_URL} {...outboundAnchorProps(SITE_URL, "network")}>{t("Services")}</a>
          <a href={STORE_URL} {...outboundAnchorProps(STORE_URL, "network")}>{t("Store")}</a>
          <a href={TOOLS_URL} {...outboundAnchorProps(TOOLS_URL, "network")}>{t("Software tools")}</a>
          <a href={PRODUCTS_URL} {...outboundAnchorProps(PRODUCTS_URL, "network")}>{t("Hardware")}</a>
          <a href={AI_URL} onClick={() => trackNetworkEvent("ai_click", { from: "footer" })} {...outboundAnchorProps(AI_URL, "network")}>
            AI
          </a>
          <span className="ml-auto">© {new Date().getFullYear()} Ebenezer Digital</span>
        </div>
        <SiteLegalLinks className="nx-page mt-4 text-xs text-[var(--nx-muted)]" linkClassName="hover:text-[var(--nx-ink)]" />
      </footer>
      <EcosystemFooter variant={theme === "light" ? "light" : "dark"} />

      <nav className="nx-mobile-nav" aria-label={t("Mobile")}>
        {mobile.map((item) => {
          const Icon = item.icon;
          const isActive = !item.external && active === item.key;
          const className = isActive ? "is-active" : "";
          if (item.external) {
            return (
              <a
                key={item.key}
                href={item.href}
                className={className}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackNetworkEvent("ai_click", { from: "mobile_nav" })}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </a>
            );
          }
          return (
            <Link key={item.key} href={href(item.href)} className={className} aria-current={isActive ? "page" : undefined}>
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
