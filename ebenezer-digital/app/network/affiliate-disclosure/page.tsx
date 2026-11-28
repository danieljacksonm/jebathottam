import type { Metadata } from "next";
import { TOOLS_URL, PRODUCTS_URL } from "@/lib/site-url";
import { outboundAnchorProps } from "@/lib/outbound-link";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/affiliate-disclosure",
    title: t("Affiliate disclosure"),
    description: t("Affiliate disclosure for Ebenezer Digital Network."),
  });
}

export default function AffiliateDisclosurePage() {
  const { t } = getNx();
  return (
    <div className="nx-page py-10 max-w-2xl space-y-4 text-[var(--nx-ink-2)] leading-relaxed">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--nx-ink)]">{t("Affiliate disclosure")}</h1>
      <p>
        {t("Ebenezer Digital Network itself focuses on free tools. Some contextual links may lead to other Ebenezer properties that participate in affiliate programs, such as these:")}
      </p>
      <ul className="list-disc pl-6">
        <li>
          <a className="text-[var(--nx-brand)] underline" href={TOOLS_URL} {...outboundAnchorProps(TOOLS_URL, "network")}>
            tools.ebenezerdigital.com
          </a>
        </li>
        <li>
          <a className="text-[var(--nx-brand)] underline" href={PRODUCTS_URL} {...outboundAnchorProps(PRODUCTS_URL, "network")}>
            products.ebenezerdigital.com
          </a>
        </li>
      </ul>
      <p>
        {t("If you purchase through those links, we may earn a commission at no extra cost to you. Recommendations on this network prioritize usefulness first.")}
      </p>
    </div>
  );
}
