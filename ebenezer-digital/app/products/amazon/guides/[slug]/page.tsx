import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoreNav } from "../../../components/StoreNav";
import { StoreFooter } from "../../../components/StoreFooter";
import { pageMetadata } from "@/lib/site-url";
import { AMAZON_GUIDES, pick, type GuideBlock } from "../../data";
import { PickCard, Disclosure } from "../../PickCard";

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return AMAZON_GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const g = AMAZON_GUIDES.find((x) => x.slug === params.slug);
  if (!g) return {};
  return pageMetadata({ title: `${g.title} | Ebenezer Store`, description: g.description, path: `/products/amazon/guides/${g.slug}` });
}

function Block({ b }: { b: GuideBlock }) {
  switch (b.type) {
    case "h2":
      return <h2 className="font-display mt-12 text-2xl leading-snug text-[var(--s-ink)] sm:text-3xl">{b.text}</h2>;
    case "p":
      return <p className="mt-4 text-[1.0625rem] leading-[1.75] text-[var(--s-ink-2)]">{b.text}</p>;
    case "ul":
      return (
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[1.0625rem] leading-[1.7] text-[var(--s-ink-2)]">
          {b.items.map((t) => <li key={t}>{t}</li>)}
        </ul>
      );
    case "ol":
      return (
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-[1.0625rem] leading-[1.7] text-[var(--s-ink-2)]">
          {b.items.map((t) => <li key={t}>{t}</li>)}
        </ol>
      );
    case "tip":
      return (
        <p className="mt-8 rounded-[var(--s-radius)] border-l-4 border-[var(--s-brand)] bg-[var(--s-brand-bg)] p-5 text-[var(--s-ink)]">
          <strong>Tip: </strong>
          {b.text}
        </p>
      );
    case "picks":
      return (
        <div className="not-prose mt-6 grid gap-4 sm:grid-cols-2">
          {b.asins.map((a) => <PickCard key={a} p={pick(a)} />)}
        </div>
      );
  }
}

export default function AmazonGuidePage({ params }: Props) {
  const g = AMAZON_GUIDES.find((x) => x.slug === params.slug);
  if (!g) notFound();
  const others = AMAZON_GUIDES.filter((x) => x.slug !== g.slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    datePublished: g.updated,
    dateModified: g.updated,
    image: `https://ebenezerdigital.store${g.image.src}`,
    author: { "@type": "Organization", name: "Ebenezer Digital" },
    publisher: { "@type": "Organization", name: "Ebenezer Digital" },
    mainEntityOfPage: `https://ebenezerdigital.store/amazon/guides/${g.slug}`,
  };
  const updated = new Date(`${g.updated}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="store-root min-h-screen">
      <StoreNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="s-page pb-20 pt-10 lg:pt-16">
        <nav className="text-sm text-[var(--s-muted)]" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[var(--s-ink)]">Store</Link>
          <span className="mx-2">/</span>
          <Link href="/amazon" className="hover:text-[var(--s-ink)]">Amazon picks</Link>
        </nav>
        <article className="mx-auto mt-6 max-w-3xl">
          <p className="s-section-label">Buying guide</p>
          <h1 className="font-display s-h1 text-[var(--s-ink)]">{g.title}</h1>
          <p className="mt-4 text-sm text-[var(--s-muted)]">
            Updated {updated} · {g.readMinutes} min read · By the Ebenezer Digital team
          </p>
          <figure className="mt-8 overflow-hidden rounded-[var(--s-radius)] border border-[var(--s-line)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.image.src} alt={g.image.alt} width={1600} height={900} className="block aspect-[16/9] w-full object-cover" />
            <figcaption className="px-4 py-2 text-xs text-[var(--s-muted)]">
              Photo:{" "}
              <a className="underline" href={g.image.creditUrl} target="_blank" rel="noopener noreferrer">{g.image.credit}</a>
            </figcaption>
          </figure>
          <div className="mt-8">
            <Disclosure compact />
          </div>
          <section className="mt-10 rounded-[var(--s-radius)] border border-[var(--s-line)] bg-[var(--s-surface)] p-6" aria-label="Short answer">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--s-brand)]">The short answer</p>
            <p className="mt-2 text-lg leading-relaxed text-[var(--s-ink)]">{g.answer}</p>
          </section>
          {g.blocks.map((b, i) => <Block key={i} b={b} />)}
          <div className="mt-14 border-t border-[var(--s-line)] pt-8">
            <p className="text-sm font-semibold text-[var(--s-ink)]">More buying guides</p>
            <ul className="mt-3 space-y-2">
              {others.map((o) => (
                <li key={o.slug}><Link className="s-link" href={`/amazon/guides/${o.slug}`}>{o.title}</Link></li>
              ))}
              <li><Link className="s-link" href="/amazon">All Amazon.in picks</Link></li>
            </ul>
          </div>
        </article>
      </main>
      <StoreFooter />
    </div>
  );
}
