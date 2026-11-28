import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NetworkShell } from "@/components/network/NetworkShell";
import { gscVerificationForKind, NETWORK_URL } from "@/lib/site-url";
import { NxI18nProvider } from "@/components/network/NxI18n";
import { getNx, getNxClientDict } from "@/lib/network/i18n-server";
import "./network.css";
import { X_HANDLE } from "@/lib/social-profiles";

const google = gscVerificationForKind("network");

export const metadata: Metadata = {
  title: {
    default: "Free tools that just work | Ebenezer Digital Network",
    template: "%s | Ebenezer Digital Network",
  },
  description:
    "Fast, simple and powerful online tools for developers, creators, businesses and everyday digital work.",
  metadataBase: new URL(NETWORK_URL),
  ...(google ? { verification: { google } } : {}),
  openGraph: {
    title: "Free tools that just work | Ebenezer Digital Network",
    description: "Fast, simple and powerful online tools — no account required.",
    url: NETWORK_URL,
    siteName: "Ebenezer Digital Network",
    type: "website",
    images: [{ url: `${NETWORK_URL}/og-image.jpg`, width: 1200, height: 630, alt: "Ebenezer Digital Network" }],
  },
  twitter: {
    card: "summary_large_image",
    site: X_HANDLE,
    title: "Free tools that just work | Ebenezer Digital Network",
    description: "Fast, simple and powerful online tools — no account required.",
    images: [`${NETWORK_URL}/og-image.jpg`],
  },
  alternates: { canonical: NETWORK_URL },
};

export default function NetworkLayout({ children }: { children: ReactNode }) {
  const { locale } = getNx();
  return (
    <NxI18nProvider locale={locale} dict={getNxClientDict(locale)}>
      <div
        style={{
          display: "contents",
          // Local stacks — avoids next/font Google fetch failures during low-memory builds.
          ["--nx-outfit" as string]: '"Segoe UI", system-ui, -apple-system, sans-serif',
          ["--nx-serif4" as string]: 'Georgia, "Times New Roman", serif',
        }}
      >
        <NetworkShell>{children}</NetworkShell>
      </div>
    </NxI18nProvider>
  );
}
