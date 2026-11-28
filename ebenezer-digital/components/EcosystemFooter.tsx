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
} from "@/lib/site-url";
import { useShellMessages } from "@/lib/i18n/use-shell-messages";
import { useSiteKind } from "@/components/SiteKindProvider";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { SocialIconLinks } from "@/components/SocialIconLinks";

type Props = {
  variant?: "dark" | "light";
};

export function EcosystemFooter({ variant = "dark" }: Props) {
  const t = useShellMessages();
  const kind = useSiteKind();
  const groups = [
    {
      title: t.studio || "Studio",
      links: [
        { label: t.services, href: `${SITE_URL}/services` },
        { label: t.workNav || "Work", href: `${SITE_URL}/work` },
        { label: t.contact, href: `${SITE_URL}/contact` },
      ],
    },
    {
      title: t.productsGroup || "Products",
      links: [
        { label: t.store, href: STORE_URL },
        { label: t.hardware, href: PRODUCTS_URL },
        { label: t.saas, href: SAAS_URL },
      ],
    },
    {
      title: t.content || "Content",
      links: [
        { label: t.journal, href: JOURNAL_URL },
        { label: t.news, href: NEWS_URL },
        { label: t.info, href: INFO_URL },
        { label: t.aiBlog || "AI blog", href: `${AI_URL}/blog` },
        { label: t.insights || "Insights", href: `${SITE_URL}/insights` },
      ],
    },
    {
      title: t.tools,
      links: [
        { label: t.freeToolsLabel || t.network, href: NETWORK_URL },
        { label: t.softwarePicks || t.tools, href: TOOLS_URL },
        { label: t.discover, href: DISCOVER_URL },
        { label: t.ai, href: AI_URL },
      ],
    },
  ];

  return (
    <section
      className={`eco-footer ${variant === "light" ? "eco-footer-light" : ""}`}
      aria-label={t.ecoAria || "Ebenezer ecosystem"}
    >
      <div className="eco-footer-inner">
        <div className="eco-footer-brand">
          <p className="eco-footer-kicker">Ebenezer Digital</p>
          <p className="eco-footer-lead">
            {t.services}, {t.store}, {t.tools}, {t.journal}, {t.news}, {t.network}, {t.saas}, {t.ai} &amp; {t.discover} — {t.oneNetwork || "one network"}.
          </p>
          <SocialIconLinks
            className="mt-4 flex gap-3"
            linkClassName={variant === "light" ? "text-black/45 hover:text-black" : "text-white/45 hover:text-white"}
          />
        </div>
        <div className="eco-footer-grid">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="eco-footer-col-title">{group.title}</p>
              <ul className="eco-footer-links">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} {...outboundAnchorProps(link.href, kind)}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
