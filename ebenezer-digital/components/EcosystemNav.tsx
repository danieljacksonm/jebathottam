"use client";

import {
  AI_URL,
  DISCOVER_URL,
  INFO_URL,
  JOURNAL_URL,
  NETWORK_URL,
  NEWS_URL,
  PRODUCTS_URL,
  SAAS_URL,
  SITE_URL,
  STORE_URL,
  TOOLS_URL,
  type SiteKind,
} from "@/lib/site-url";
import { useShellMessages } from "@/lib/i18n/use-shell-messages";
import { useSiteKind } from "@/components/SiteKindProvider";

type ActiveId =
  | "services"
  | "store"
  | "tools"
  | "products"
  | "info"
  | "ai"
  | "discover"
  | "journal"
  | "news"
  | "network"
  | "saas";

const ACTIVE_KIND: Record<ActiveId, SiteKind> = {
  services: "studio",
  store: "store",
  tools: "tools",
  products: "products",
  journal: "journal",
  news: "news",
  network: "network",
  ai: "ai",
  saas: "saas",
  discover: "discover",
  info: "info",
};

const KIND_ACTIVE: Record<SiteKind, ActiveId> = {
  studio: "services",
  store: "store",
  tools: "tools",
  products: "products",
  info: "info",
  ai: "ai",
  discover: "discover",
  journal: "journal",
  news: "news",
  network: "network",
  saas: "saas",
};

type Props = {
  variant?: "dark" | "light";
  active?: ActiveId;
  className?: string;
};

const LINKS = [
  { id: "services" as const, labelKey: "services" as const, href: SITE_URL },
  { id: "store" as const, labelKey: "store" as const, href: STORE_URL },
  { id: "tools" as const, labelKey: "tools" as const, href: TOOLS_URL },
  { id: "products" as const, labelKey: "hardware" as const, href: PRODUCTS_URL },
  { id: "journal" as const, labelKey: "journal" as const, href: JOURNAL_URL },
  { id: "news" as const, labelKey: "news" as const, href: NEWS_URL },
  { id: "network" as const, labelKey: "network" as const, href: NETWORK_URL },
  { id: "ai" as const, labelKey: "ai" as const, href: AI_URL },
  { id: "saas" as const, labelKey: "saas" as const, href: SAAS_URL },
  { id: "discover" as const, labelKey: "discover" as const, href: DISCOVER_URL },
  { id: "info" as const, labelKey: "info" as const, href: INFO_URL },
] as const;

export function EcosystemNav({ variant = "light", active, className }: Props) {
  const t = useShellMessages();
  const kind = useSiteKind();
  const current = active ?? KIND_ACTIVE[kind];
  const here = ACTIVE_KIND[current];

  return (
    <nav
      className={["eco-nav", variant === "dark" ? "eco-nav-light" : "eco-nav-light", className].filter(Boolean).join(" ")}
      aria-label="Ebenezer ecosystem"
    >
      <span className="font-semibold tracking-[0.08em] text-[0.68rem] mr-1">Ebenezer</span>
      {LINKS.map((l) => {
        const leaves = ACTIVE_KIND[l.id] !== here;
        return (
          <a
            key={l.id}
            href={l.href}
            className={current === l.id ? "is-active" : undefined}
            rel="noopener noreferrer"
            {...(leaves ? { target: "_blank" as const } : {})}
          >
            {t[l.labelKey]}
          </a>
        );
      })}
    </nav>
  );
}
