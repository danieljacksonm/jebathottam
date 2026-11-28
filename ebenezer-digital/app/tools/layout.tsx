import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-url";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { EcosystemNav } from "@/components/EcosystemNav";
import "../affiliate/premium.css";

export async function generateMetadata(): Promise<Metadata> {
  // /ta and /hi bodies are still English here: canonicalise to English and do not
  // advertise ta/hi hreflang (GSC: duplicate / crawled-not-indexed on the host home).
  const base = pageMetadata({
    title: "Ebenezer Software Picks — Honest reviews of AI, business & hosting software",
    description:
      "Short, honest reviews and comparisons of AI tools, CRM, GST billing, hosting, design and marketing software, with who each suits and who should skip it.",
    path: "/tools",
  });
  return {
    ...base,
    title: {
      default: "Ebenezer Software Picks — Honest reviews of AI, business & hosting software",
      template: "%s | Ebenezer Software Picks",
    },
  };
}

export default function ToolsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="aff-root tools-pro">
      <EcosystemNav active="tools" variant="light" />
      {children}
      <EcosystemFooter variant="light" />
    </div>
  );
}
