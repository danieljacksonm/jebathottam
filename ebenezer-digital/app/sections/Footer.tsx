"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { SITE_EMAIL, SITE_PHONE_DISPLAY, SITE_PHONE_TEL, SITE_WHATSAPP_URL } from "@/lib/site-contact";
import { useHostPages } from "@/lib/i18n/use-host-pages";
import { SITE_NAV } from "@/lib/site-nav";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { useSiteKind } from "@/components/SiteKindProvider";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { SocialIconLinks } from "@/components/SocialIconLinks";
import { defaultFooterSocialHrefs } from "@/lib/social-profiles";
import { useLocalePath, useShellMessages, useStudioSiteCopy } from "@/lib/i18n/use-shell-messages";

const TwitterXIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);
const LinkedinIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);
const GithubIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

const _defaults = defaultFooterSocialHrefs();
const socialLinks = [
  { icon: TwitterXIcon, href: _defaults.x, label: "Twitter" },
  { icon: LinkedinIcon, href: "", label: "LinkedIn" },
  { icon: GithubIcon, href: "", label: "GitHub" },
  { icon: InstagramIcon, href: _defaults.instagram, label: "Instagram" },
];

function isRealUrl(href?: string) {
  return Boolean(href && href !== "#" && /^https?:\/\//i.test(href));
}

export type FooterSettings = {
  siteName?: string;
  siteDescription?: string;
  socialLinks?: { twitter?: string; linkedin?: string; github?: string; instagram?: string };
};

function socialFrom(s: FooterSettings["socialLinks"] = {}) {
  const d = defaultFooterSocialHrefs();
  return [
    { icon: TwitterXIcon, href: s.twitter || d.x, label: "Twitter" },
    { icon: LinkedinIcon, href: s.linkedin || "", label: "LinkedIn" },
    { icon: GithubIcon, href: s.github || "", label: "GitHub" },
    { icon: InstagramIcon, href: s.instagram || d.instagram, label: "Instagram" },
  ];
}

export default function Footer({ settings }: { settings?: FooterSettings } = {}) {
  const copy = useStudioSiteCopy();
  const host = useHostPages();
  const f = copy.footer;
  const t = useShellMessages();
  const common = copy.common;
  const lp = useLocalePath();
  const siteKind = useSiteKind();

  const footerLinks = {
    services: [
      { label: f.linkWebDev, href: lp("/services#web") },
      { label: f.linkDataEntry, href: lp("/services#digital") },
      { label: f.linkTravel, href: lp("/services#travel") },
      { label: f.linkVirtualAssist, href: lp("/services#digital") },
    ],
    company: [
      { label: f.linkAbout, href: lp("/why") },
      { label: f.linkWork, href: lp("/work") },
      { label: "Pricing", href: lp("/pricing") },
      { label: f.linkCaseStudies, href: lp("/case-studies") },
      { label: f.linkProducts, href: lp("/products-overview") },
      { label: f.linkMedia, href: lp("/media") },
      { label: f.linkFaq, href: lp("/faq") },
      { label: copy.studio.process, href: lp("/process") },
      { label: f.linkCareers, href: lp("/careers") },
    ],
    ecosystem: [
      { label: t.journal, href: SITE_NAV.journal },
      { label: t.news, href: SITE_NAV.news },
      { label: t.tools, href: SITE_NAV.tools },
      { label: t.hardware, href: SITE_NAV.products },
      { label: t.store, href: SITE_NAV.store },
      { label: t.network, href: SITE_NAV.network },
      { label: t.ai, href: SITE_NAV.ai },
    ],
    support: [
      { label: f.linkContact, href: lp("/contact") },
      { label: f.linkCareers, href: lp("/careers") },
      { label: f.linkPrivacy, href: lp("/privacy") },
      { label: f.linkTerms, href: lp("/terms") },
    ],
  };

  const [siteName, setSiteName] = useState(settings?.siteName || "Ebenezer");
  const [siteDescription, setSiteDescription] = useState(settings?.siteDescription || f.defaultDescription);
  const [dynamicSocial, setDynamicSocial] = useState(settings ? socialFrom(settings.socialLinks) : socialLinks);

  useEffect(() => {
    // Server-rendered settings (studio pages) make the client fetch unnecessary.
    if (settings) return;
    fetch("/api/content")
      .then((r) => r.json())
      .then((data) => {
        if (data.settings?.siteName) setSiteName(data.settings.siteName);
        if (data.settings?.siteDescription) setSiteDescription(data.settings.siteDescription);
        const s = data.settings?.socialLinks || {};
        const d = defaultFooterSocialHrefs();
        setDynamicSocial([
          { icon: TwitterXIcon, href: s.twitter || d.x, label: "Twitter" },
          { icon: LinkedinIcon, href: s.linkedin || "", label: "LinkedIn" },
          { icon: GithubIcon, href: s.github || "", label: "GitHub" },
          { icon: InstagramIcon, href: s.instagram || d.instagram, label: "Instagram" },
        ]);
      })
      .catch(() => {});
  }, [settings]);

  return (
    <footer className="relative overflow-hidden border-t border-[var(--st-line,#1f1f20)] bg-[#050505]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 lg:px-10">
        <p className="studio-display text-[16vw] leading-[0.86] sm:text-[9rem]">
          {f.titleLine1}
          <br />
          {f.titleLine2}
          <br />
          {f.titleLine3}
          <br />
          <span className="text-emerald-400">{f.titleAccent}</span>
        </p>

        <NewsletterSignup
          variant="studio"
          source="studio-footer"
          className="mt-12"
          placeholder={f.newsletterPlaceholder}
        />

        <div className="mt-16 grid grid-cols-2 gap-10 md:grid-cols-5">
          <div>
            <Link href={lp("/")} className="inline-flex items-center gap-2 font-display text-lg text-white">
              <Image src="/brand/eben-mark.svg" alt="" width={28} height={28} className="h-7 w-7 rounded-md" />
              {siteName.replace(/\s*Digital.*$/i, "") || "Ebenezer"}
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[var(--st-muted,#8d887e)]">{siteDescription}</p>
            <div className="mt-5">
              <SocialIconLinks
                overrides={{
                  twitter: dynamicSocial.find((s) => s.label === "Twitter")?.href,
                  linkedin: dynamicSocial.find((s) => s.label === "LinkedIn")?.href,
                  github: dynamicSocial.find((s) => s.label === "GitHub")?.href,
                  instagram: dynamicSocial.find((s) => s.label === "Instagram")?.href || defaultFooterSocialHrefs().instagram,
                  youtube: defaultFooterSocialHrefs().youtube,
                  x: defaultFooterSocialHrefs().x,
                }}
              />
            </div>
          </div>
          <div>
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/40">{f.servicesHeading}</h4>
            <ul className="mt-4 space-y-2">
              {footerLinks.services.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} {...outboundAnchorProps(link.href, siteKind)} className="text-sm text-white/60 hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/40">{f.ecosystemHeading}</h4>
            <ul className="mt-4 space-y-2">
              {footerLinks.ecosystem.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} {...outboundAnchorProps(link.href, siteKind)} className="text-sm text-white/60 hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/40">{f.companyHeading}</h4>
            <ul className="mt-4 space-y-2">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} {...outboundAnchorProps(link.href, siteKind)} className="text-sm text-white/60 hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/40">{f.supportHeading}</h4>
            <ul className="mt-4 space-y-2">
              {footerLinks.support.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} {...outboundAnchorProps(link.href, siteKind)} className="text-sm text-white/60 hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-white/50">
              <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>
            </p>
            <p className="mt-1 text-sm text-white/40">
              <a href={SITE_PHONE_TEL}>{SITE_PHONE_DISPLAY}</a>
              {" · "}Madurai, Tamil Nadu
            </p>
            <nav aria-label={host.channels.heading} className="mt-5 space-y-1.5 text-sm">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">{host.channels.heading}</p>
              <a
                href={SITE_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-white/70 hover:text-white"
              >
                {host.channels.whatsapp}
                <span className="mt-0.5 block text-xs text-white/40">{SITE_WHATSAPP_URL}</span>
              </a>
            </nav>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--st-line,#1f1f20)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <p className="text-sm text-white/35">
            © {new Date().getFullYear()} Ebenezer Digital Services. {common.rights}
          </p>
          <div className="flex gap-6">
            <Link href={lp("/privacy")} className="text-sm text-white/35 hover:text-white">
              {common.privacy}
            </Link>
            <Link href={lp("/terms")} className="text-sm text-white/35 hover:text-white">
              {common.terms}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
