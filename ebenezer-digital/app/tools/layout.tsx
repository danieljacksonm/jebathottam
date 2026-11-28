import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site-url";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { toolsShellHas } from "@/lib/i18n/tools-shell";
import { EcosystemFooter } from "@/components/EcosystemFooter";
import { EcosystemNav } from "@/components/EcosystemNav";
import "../affiliate/premium.css";

export async function generateMetadata(): Promise<Metadata> {
  const requested = resolveRequestLocale();
  const ok = requested === "en" || toolsShellHas(requested);
  const base = pageMetadata({
    title: "Ebenezer Software Picks — Honest reviews of AI, business & hosting software",
    description:
      "Short, honest reviews and comparisons of AI tools, CRM, GST billing, hosting, design and marketing software, with who each suits and who should skip it.",
    path: "/tools",
    locale: ok ? requested : "en",
    index: ok,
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
