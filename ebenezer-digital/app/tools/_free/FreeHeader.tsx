"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { TOOLS_URL } from "@/lib/site-url";
import { ChannelLogo } from "@/components/ChannelLogo";
import { useNx } from "@/components/network/NxI18n";

const NAV_PATHS = [
  { href: "/calculators", key: "Calculators" },
  { href: "/image-tools", key: "Image" },
  { href: "/pdf-tools", key: "PDF" },
  { href: "/generators", key: "Generators" },
  { href: "/developer-tools", key: "Developer" },
  { href: "/tools", key: "All tools" },
] as const;

/** Header for ebenezerdigital.net free tools. */
export function FreeHeader() {
  const { t, locale } = useNx();
  const [open, setOpen] = useState(false);
  const prefix = locale && locale !== "en" ? `/${locale}` : "";
  const L = (path: string) => (path === "/" ? prefix || "/" : `${prefix}${path}`);
  return (
    <header className="fh">
      <div className="fh-in">
        <ChannelLogo channel="network" href={L("/")} variant="light" className="fh-logo" />
        <nav className="fh-nav" aria-label="Free tools">
          {NAV_PATHS.map((n) => (
            <Link key={n.href} href={L(n.href)}>
              {t(n.key)}
            </Link>
          ))}
        </nav>
        <a className="fh-out" href={TOOLS_URL}>
          {t("Software picks")} <ArrowUpRight width={14} height={14} aria-hidden="true" />
        </a>
        <button
          type="button"
          className="fh-menu"
          aria-label={open ? t("Close menu") : t("Open menu")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X width={20} height={20} /> : <Menu width={20} height={20} />}
        </button>
      </div>
      {open && (
        <nav className="fh-mobile" aria-label="Free tools menu">
          {NAV_PATHS.map((n) => (
            <Link key={n.href} href={L(n.href)} onClick={() => setOpen(false)}>
              {t(n.key)}
            </Link>
          ))}
          <a href={TOOLS_URL}>{t("Software picks and deals ↗")}</a>
        </nav>
      )}
    </header>
  );
}
