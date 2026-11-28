import Link from "next/link";
import { getNx } from "@/lib/network/i18n-server";

export default function NetworkNotFound() {
  const { t, href } = getNx();
  return (
    <div className="nx-page py-20 text-center max-w-xl mx-auto">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--nx-brand)]">404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">
        {t("That page doesn't exist — but we probably have a tool for that.")}
      </h1>
      <p className="mt-3 text-[var(--nx-muted)]">{t("Search the catalog, browse tools, or head home.")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={href("/network/tools")} className="nx-btn nx-btn-primary">
          {t("Browse Tools")}
        </Link>
        <Link href={href("/network/finder")} className="nx-btn nx-btn-ghost">
          {t("Tool finder")}
        </Link>
        <Link href={href("/network")} className="nx-btn nx-btn-ghost">
          {t("Home")}
        </Link>
      </div>
    </div>
  );
}
