"use client";

import Link from "next/link";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { SITE_EMAIL, SITE_PHONE_DISPLAY, SITE_PHONE_TEL, SITE_WHATSAPP_URL } from "@/lib/site-contact";
import { SITE_NAV } from "@/lib/site-nav";
import { useStoreI18n } from "../i18n";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { SocialIconLinks } from "@/components/SocialIconLinks";

/** Single store footer. Do not pair with EcosystemFooter. */
export function StoreFooter() {
  const { lp } = useStoreI18n();
  const col = "space-y-2.5 text-sm";
  const head = "mb-4 text-sm font-semibold text-[var(--s-ink)]";
  const link = "block text-[var(--s-muted)] hover:text-[var(--s-ink)]";
  return (
    <footer className="border-t border-[var(--s-line)] bg-[var(--s-surface)]">
      <div className="s-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <div className="flex items-center gap-3">
              <img src="/brand/eben-mark.svg" alt="" width={32} height={32} className="rounded-md" />
              <p className="font-display text-lg text-[var(--s-ink)]">Ebenezer Store</p>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[var(--s-muted)]">
              Website templates and business tools made by Ebenezer Digital. Every listing shows real screenshots and the
              exact files you get. Products stay unlisted until they are finished.
            </p>
            <SocialIconLinks className="mt-4 flex gap-3" linkClassName="text-[var(--s-muted)] hover:text-[var(--s-ink)]" />
          </div>
          <div className={col}>
            <p className={head}>Shop</p>
            <Link href={lp("/products#all-products")} className={link}>All products</Link>
            <Link href={lp("/products/category/website-templates")} className={link}>Website templates</Link>
            <Link href={lp("/products/category/software")} className={link}>Tools &amp; software</Link>
            <Link href={lp("/products/roadmap")} className={link}>Coming soon</Link>
          </div>
          <div className={col}>
            <p className={head}>Support</p>
            <a href="https://ebenezerdigital.com/contact" className={link} {...outboundAnchorProps("https://ebenezerdigital.com/contact", "store")}>Contact</a>
            <a href={`mailto:${SITE_EMAIL}`} className={`${link} break-all`}>{SITE_EMAIL}</a>
            <a href={SITE_PHONE_TEL} className={link}>{SITE_PHONE_DISPLAY}</a>
            <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp</a>
          </div>
          <div className={col}>
            <p className={head}>Ebenezer</p>
            <a href={SITE_NAV.journal} className={link} {...outboundAnchorProps(SITE_NAV.journal, "store")}>Journal</a>
            <a href={SITE_NAV.news} className={link} {...outboundAnchorProps(SITE_NAV.news, "store")}>News</a>
            <a href={`${SITE_NAV.ai}?mode=product`} className={link} {...outboundAnchorProps(`${SITE_NAV.ai}?mode=product`, "store")}>Eben AI</a>
            <a href="https://ebenezerdigital.com" className={link} {...outboundAnchorProps("https://ebenezerdigital.com", "store")}>Ebenezer Digital</a>
          </div>
        </div>
        <SiteLegalLinks
          className="mt-12 border-t border-[var(--s-line)] pt-6 text-xs text-[var(--s-muted)]"
          linkClassName="hover:text-[var(--s-ink)]"
        />
      </div>
    </footer>
  );
}
