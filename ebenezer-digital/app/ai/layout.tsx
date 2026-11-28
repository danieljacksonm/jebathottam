import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-url";
import { EcosystemNav } from "@/components/EcosystemNav";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { HostWebSiteJsonLd } from "@/components/HostWebSiteJsonLd";
import "./ai.css";


export async function generateMetadata(): Promise<Metadata> {
  // /ta and /hi bodies are still English here: canonicalise to English and do not
  // advertise ta/hi hreflang (GSC: duplicate / crawled-not-indexed on the host home).
  return pageMetadata({
    title: "Eben AI — Free AI chat in English, Tamil & Hindi",
    description:
      "Eben AI by Ebenezer Digital, Madurai: write, plan and research in English, Tamil or Hindi. Free to use, no sign-up needed to start.",
    path: "/ai",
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
