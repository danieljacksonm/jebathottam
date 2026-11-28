import Link from "next/link";
import { listBestPages } from "@/lib/catalog/autopilot";
import { COMPARE_PAGES } from "@/lib/catalog/editorial";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { bestTa, catalogHomeUi, compareTa } from "@/lib/catalog/buyer-i18n";

/** Small "Top picks" strip: our buying guides and head-to-head comparisons. */
export function TopPicks({ categoryId, className = "", limit = 5 }: { categoryId?: string; className?: string; limit?: number }) {
  const locale = resolveRequestLocale();
  const h = catalogHomeUi(locale);
  const prefix = locale === "en" ? "" : `/${locale}`;
  const best = listBestPages().filter((b) => !categoryId || b.categoryId === categoryId).slice(0, limit);
  const cmp = COMPARE_PAGES.filter((c) => !categoryId || c.categoryId === categoryId).slice(0, limit);
  if (!best.length && !cmp.length) return null;
  return (
    <section className={`tp-strip ${className}`} aria-labelledby="tp-h" lang={locale}>
      <p id="tp-h" className="tp-k">{h.topPicks}</p>
      <ul className="tp-list">
        {best.map((b) => {
          const title = (locale !== "en" ? bestTa(b, locale)?.title : null) || b.title;
          const href = locale !== "en" && bestTa(b, locale) ? `${prefix}/best/${b.slug}` : `/best/${b.slug}`;
          return (
            <li key={b.slug}><Link href={href} className="tp-item"><span className="tp-tag">{h.guide}</span>{title}</Link></li>
          );
        })}
        {cmp.map((c) => {
          const short = (locale !== "en" ? compareTa(c, locale)?.short : null) || c.title.split(":")[0];
          const href = locale !== "en" && compareTa(c, locale) ? `${prefix}/compare/${c.slug}` : `/compare/${c.slug}`;
          return (
            <li key={c.slug}><Link href={href} className="tp-item"><span className="tp-tag tp-tag-vs">{h.vs}</span>{short}</Link></li>
          );
        })}
      </ul>
    </section>
  );
}
