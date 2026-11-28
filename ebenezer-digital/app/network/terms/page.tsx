import type { Metadata } from "next";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/terms",
    title: t("Terms"),
    description: t("Terms of use for Ebenezer Digital Network."),
  });
}

export default function TermsPage() {
  const { t } = getNx();
  return (
    <div className="nx-page py-10 max-w-2xl space-y-4 text-[var(--nx-ink-2)] leading-relaxed">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--nx-ink)]">{t("Terms")}</h1>
      <p>{t("Tools are provided free of charge, as-is, without warranty. Always verify critical results independently.")}</p>
      <p>
        {t("Calculators (including tax and loan helpers) are mathematical aids — not professional advice. Do not paste secrets or production credentials into any online tool.")}
      </p>
      <p>{t("We may update tools, content, and these terms as the platform grows.")}</p>
    </div>
  );
}
