import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site-url";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/contact",
    title: t("Contact"),
    description: t("Contact Ebenezer Digital Network."),
  });
}

export default function ContactPage() {
  const { t } = getNx();
  return (
    <div className="nx-page py-10 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight">{t("Contact")}</h1>
      <p className="mt-4 text-[var(--nx-ink-2)]">
        {t("For network / tools feedback, reach the Ebenezer Digital team through the main site contact page.")}
      </p>
      <a
        href={`${SITE_URL}/contact`}
        className="nx-btn nx-btn-primary mt-6 inline-flex"
        {...outboundAnchorProps(`${SITE_URL}/contact`, "network")}
      >
        {t("Contact Ebenezer Digital")}
      </a>
    </div>
  );
}
