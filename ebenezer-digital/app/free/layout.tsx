import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { EcosystemNav } from "@/components/EcosystemNav";
import { gscVerificationForKind, NETWORK_URL } from "@/lib/site-url";
import { getNx, getNxClientDict } from "@/lib/network/i18n-server";
import { NxI18nProvider } from "@/components/network/NxI18n";
import "../affiliate/premium.css";

/**
 * ebenezerdigital.net free tools (home, /tools, /tools/{slug}, /{category}).
 * Internal route space: middleware rewrites the .net pretty URLs to /free/*; /free/* itself 301s.
 */
const google = gscVerificationForKind("network");

export const metadata: Metadata = {
  metadataBase: new URL(NETWORK_URL),
  title: { default: "Ebenezer Free Tools", template: "%s | Ebenezer Free Tools" },
  ...(google ? { verification: { google } } : {}),
};

export default function FreeLayout({ children }: { children: ReactNode }) {
  const { locale } = getNx();
  return (
    <NxI18nProvider locale={locale} dict={getNxClientDict(locale)}>
      <div className="aff-root tools-pro" lang={locale}>
        <EcosystemNav active="network" variant="light" />
        {children}
        <EcosystemFooter variant="light" />
      </div>
    </NxI18nProvider>
  );
}
