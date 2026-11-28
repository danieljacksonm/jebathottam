"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { NETWORK_URL } from "@/lib/site-url";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ChannelLogo } from "@/components/ChannelLogo";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";
import { toolsShellCopy } from "@/lib/i18n/tools-shell";

const NAV = [
  { href: "/category/ai", key: "AI" },
  { href: "/category/business", key: "Business" },
  { href: "/category/development", key: "Hosting & dev" },
  { href: "/category/design", key: "Design" },
  { href: "/category/marketing", key: "Marketing" },
  { href: "/compare", key: "Compare" },
  { href: NETWORK_URL, key: "Free tools", external: true },
] as const;

export function ToolsHeader() {
  const locale = useRequestLocale();
  const copy = toolsShellCopy(locale);
  const prefix = locale && locale !== "en" ? `/${locale}` : "";
  const L = (path: string) => (path.startsWith("http") ? path : `${prefix}${path}`);
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--aff-line)] bg-white/95 backdrop-blur" lang={locale}>
        <div className="aff-page flex h-14 items-center justify-between gap-3">
          <ChannelLogo channel="tools" href={prefix || "/"} variant="light" />
          <nav className="tools-nav-desktop hidden items-center gap-3 text-sm text-[var(--aff-muted)] md:flex">
            {NAV.map((item) =>
              "external" in item && item.external ? (
                <a key={item.key} href={item.href} className="hover:text-[var(--aff-brand)]">
                  {copy.nav[item.key] || item.key}
                </a>
              ) : (
                <Link key={item.key} href={L(item.href)} className="hover:text-[var(--aff-brand)]">
                  {copy.nav[item.key] || item.key}
                </Link>
              ),
            )}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact variant="light" />
            <button
              type="button"
              className="tools-menu-btn md:hidden"
              aria-label={open ? copy.closeMenu : copy.openMenu}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="tools-nav-mobile border-t border-[var(--aff-line)] bg-white px-4 py-3 md:hidden" aria-label="Tools menu">
            {NAV.map((item) =>
              "external" in item && item.external ? (
                <a key={item.key} href={item.href} className="block py-2 text-sm" onClick={() => setOpen(false)}>
                  {copy.nav[item.key] || item.key}
                </a>
              ) : (
                <Link key={item.key} href={L(item.href)} className="block py-2 text-sm" onClick={() => setOpen(false)}>
                  {copy.nav[item.key] || item.key}
                </Link>
              ),
            )}
          </nav>
        )}
      </header>
    </>
  );
}
