import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getGuide, NETWORK_GUIDES } from "@/lib/network/guides";
import { getToolBySlug } from "@/lib/network/registry";
import { translateMarkdown } from "@/lib/network/i18n";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return NETWORK_GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const guide = getGuide(params.slug);
  if (!guide) return { title: "Guide" };
  const { t } = getNx();
  return nxMetadata({
    internalPath: `/network/guides/${guide.slug}`,
    title: t(guide.seoTitle),
    description: t(guide.seoDescription),
  });
}

export default function GuidePage({ params }: Props) {
  const guide = getGuide(params.slug);
  if (!guide) notFound();
  const related = guide.relatedToolSlugs.map((s) => getToolBySlug(s)).filter(Boolean);
  const { t, href, locale } = getNx();
  const updated = new Date(`${guide.updatedAt}T00:00:00Z`).toLocaleDateString(locale === "en" ? "en-IN" : locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <article className="nx-page py-10 max-w-3xl">
      <p className="text-sm text-[var(--nx-muted)]">
        <Link href={href("/network/guides")} className="hover:text-[var(--nx-brand)]">
          {t("Guides")}
        </Link>{" "}
        / {t(guide.category)}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{t(guide.title)}</h1>
      <p className="mt-2 text-[var(--nx-muted)]">{t(guide.excerpt)}</p>
      <p className="mt-2 text-xs text-[var(--nx-muted)]">{t("Updated {date}", { date: updated })}</p>
      <div className="nx-prose mt-8">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{translateMarkdown(guide.content, t)}</ReactMarkdown>
      </div>
      {related.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-bold">{t("Related tools")}</h2>
          <ul className="mt-3 space-y-2">
            {related.map((tool) =>
              tool ? (
                <li key={tool.slug}>
                  <Link href={href(`/network/tools/${tool.slug}`)} className="font-semibold text-[var(--nx-brand)] hover:underline">
                    {t(tool.name)}
                  </Link>
                  <span className="text-sm text-[var(--nx-muted)]"> — {t(tool.description)}</span>
                </li>
              ) : null
            )}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
