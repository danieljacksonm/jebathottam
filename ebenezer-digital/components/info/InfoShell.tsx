"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SITE_NAV } from "@/lib/site-nav";
import { EcosystemNav } from "@/components/EcosystemNav";
import { ChannelLogo } from "@/components/ChannelLogo";
import { useHostPages } from "@/lib/i18n/use-host-pages";
import { siteChrome } from "@/lib/i18n/site-chrome";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";
import { outboundAnchorProps } from "@/lib/outbound-link";

export function InfoShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const [menuOpen, setMenuOpen] = useState(false);
  const t = siteChrome(useRequestLocale());
  const copy = useHostPages().info;
  const links = [
    { href: SITE_NAV.info, label: t.home, match: (p: string) => p === "/info" || p === "/" },
    { href: "https://journal.ebenezerdigital.info/", label: t.blog, sameTab: true },
    { href: SITE_NAV.news, label: t.news, external: true },
    { href: "/guides", label: t.guides, match: (p: string) => p.includes("/guides") },
    { href: "/about", label: t.about, match: (p: string) => p.includes("/about") },
    { href: "/search", label: t.search, match: (p: string) => p.includes("/search") },
  ];

  function renderLink(l: (typeof links)[number], onNavigate?: () => void) {
    const active = l.match ? l.match(pathname) : false;
    const className = `info-nav-link${active ? " is-active" : ""}`;
    if ("sameTab" in l && l.sameTab) {
      return (
        <a key={l.label} href={l.href} className={className} onClick={onNavigate}>
          {l.label}
        </a>
      );
    }
    if (l.external) {
      return (
        <a key={l.label} href={l.href} className={className} onClick={onNavigate} target="_blank" rel="noopener noreferrer">
          {l.label}
        </a>
      );
    }
    return (
      <Link key={l.label} href={l.href} className={className} onClick={onNavigate}>
        {l.label}
      </Link>
    );
  }

  return (
    <div className="info-root">
      <a className="info-skip" href="#main">
        Skip to content
      </a>
      <EcosystemNav active="info" variant="light" />
      <header className="info-header">
        <div className="info-header-inner">
          <ChannelLogo channel="info" href="/" variant="light" />
          <nav className="info-nav info-nav-desktop" aria-label="Main">
            {links.map((l) => renderLink(l))}
            <LanguageSwitcher compact />
          </nav>
          <button
            type="button"
            className="info-menu-btn"
            aria-label={menuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <nav className="info-nav-mobile" aria-label="Mobile">
            {links.map((l) => renderLink(l, () => setMenuOpen(false)))}
            <LanguageSwitcher compact />
          </nav>
        )}
      </header>
      <main id="main">{children}</main>
      <footer className="info-footer">
        <div className="info-footer-inner">
          <div>
            <p className="info-footer-brand">{copy.brand}</p>
            <p className="info-footer-note">{copy.footerNote}</p>
          </div>
          <div className="info-footer-cols">
            <div>
              <p className="info-footer-label">{copy.here}</p>
              <a href="https://journal.ebenezerdigital.info/">{t.blog}</a>
              <a href={SITE_NAV.news} {...outboundAnchorProps(SITE_NAV.news, "info")}>{t.news}</a>
              <Link href="/guides">{t.guides}</Link>
              <Link href="/about">{t.about}</Link>
              <Link href="/contact">{copy.contact}</Link>
              <Link href="/search">{t.search}</Link>
            </div>
            <div>
              <p className="info-footer-label">{copy.more}</p>
              <a href={SITE_NAV.home} {...outboundAnchorProps(SITE_NAV.home, "info")}>{copy.digitalServices}</a>
              <a href={SITE_NAV.ai} {...outboundAnchorProps(SITE_NAV.ai, "info")}>AI</a>
              <a href={SITE_NAV.network} {...outboundAnchorProps(SITE_NAV.network, "info")}>{copy.freeTools}</a>
              <a href={SITE_NAV.store} {...outboundAnchorProps(SITE_NAV.store, "info")}>{copy.digitalProducts}</a>
            </div>
            <div>
              <p className="info-footer-label">{copy.legal}</p>
              <Link href="/privacy">{copy.privacy}</Link>
              <Link href="/terms">{copy.terms}</Link>
              <Link href="/sitemap">{copy.sitemap}</Link>
              <a href={`${SITE_NAV.network}/affiliate-disclosure`} {...outboundAnchorProps(`${SITE_NAV.network}/affiliate-disclosure`, "info")}>{copy.affiliate}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
