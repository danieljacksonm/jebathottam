import Link from "next/link";
import type { Metadata } from "next";
import { ThemeShell } from "./ThemeShell";
import { getNx } from "@/lib/network/i18n-server";
import { Directory } from "./Directory";
import { ALL_FREE_TOOLS } from "./registry-net";
import { netMetadata, netUrl } from "./net-meta";
import { CATEGORY_META } from "./categories";
import { CategoryIcon } from "./icons";
import "./free-tools.css";

const ALL = ALL_FREE_TOOLS;

export function categoryMetadata(slug: string): Metadata {
  const m = CATEGORY_META.find((x) => x.slug === slug)!;
  const n = ALL.filter((t) => t.category === m.category).length;
  const description = `${n} free ${m.label.toLowerCase()}: ${m.blurb} No sign-up, nothing uploaded.`;
  return netMetadata({ title: m.title, description, path: `/${slug}` });
}

export function CategoryPage({ slug }: { slug: string }) {
  const { t, locale } = getNx();
  const prefix = locale && locale !== "en" ? `/${locale}` : "";
  const m = CATEGORY_META.find((x) => x.slug === slug)!;
  const items = ALL.filter((t) => t.category === m.category);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: t(m.title),
      url: netUrl(`${prefix}/${slug}`),
      mainEntity: { "@type": "ItemList", itemListElement: items.map((tool, i) => ({ "@type": "ListItem", position: i + 1, url: netUrl(`${prefix}/tools/${tool.slug}`), name: t(tool.name) })) },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t("Free tools"), item: netUrl(prefix || "/") },
        { "@type": "ListItem", position: 2, name: t("All tools"), item: netUrl(`${prefix}/tools`) },
        { "@type": "ListItem", position: 3, name: t(m.label), item: netUrl(`${prefix}/${slug}`) },
      ],
    },
  ];
  return (
    <ThemeShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="ft-wrap">
        <nav className="ft-crumbs" aria-label={t("Breadcrumb")}><span><Link href={prefix || "/"}>{t("Free tools")}</Link> / <Link href={`${prefix}/tools`}>{t("All tools")}</Link> / {t(m.label)}</span></nav>
        <header className="ft-hero ft-hero-cat">
          <span className="ft-hero-ic"><CategoryIcon category={m.category} size={22} /></span>
          <div>
            <h1>{m.label === "SEO & web" ? t("SEO & web tools") : m.label === "Language" ? t("Language tools") : t(m.label)}</h1>
            <p>{t(m.blurb)} {t("{n} tools, all free, all running in your browser.", { n: items.length })}</p>
          </div>
        </header>
        <Directory only={m.category} />
        <nav className="ft-sec ft-othercats" aria-label={t("Other categories")}>
          <h2>{t("Other categories")}</h2>
          <ul>
            {CATEGORY_META.filter((x) => x.slug !== slug).map((x) => (
              <li key={x.slug}><Link href={`${prefix}/${x.slug}`}><CategoryIcon category={x.category} size={16} />{t(x.label)}</Link></li>
            ))}
          </ul>
        </nav>
      </main>
    </ThemeShell>
  );
}
