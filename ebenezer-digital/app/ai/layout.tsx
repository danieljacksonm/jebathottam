import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { aiShellHas } from "@/lib/i18n/ai-shell";
import { EcosystemNav } from "@/components/EcosystemNav";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { HostWebSiteJsonLd } from "@/components/HostWebSiteJsonLd";
import "./ai.css";


export async function generateMetadata(): Promise<Metadata> {
  const requested = resolveRequestLocale();
  const ok = requested === "en" || aiShellHas(requested);
  return pageMetadata({
    title: "Eben AI — Free AI chat in English, Tamil & Hindi",
    description:
      "Eben AI by Ebenezer Digital, Madurai: write, plan and research in English, Tamil or Hindi. Free to use, no sign-up needed to start.",
    path: "/ai",
    locale: ok ? requested : "en",
    index: ok,
  });
}

export default function AiLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-ai-root
      style={{
        ["--font-ai-display" as string]: 'Georgia, "Times New Roman", serif',
        ["--font-ai-ui" as string]: '"Segoe UI", system-ui, -apple-system, sans-serif',
      }}
    >
      <HostWebSiteJsonLd kind="ai" />
      <EcosystemNav active="ai" variant="light" />
      <main>{children}</main>
      <EcosystemFooter />
    </div>
  );
}
