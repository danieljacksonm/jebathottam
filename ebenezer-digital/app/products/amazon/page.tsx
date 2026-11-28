import type { Metadata } from "next";
import Link from "next/link";
import { StoreNav } from "../components/StoreNav";
import { StoreFooter } from "../components/StoreFooter";
import { pageMetadata } from "@/lib/site-url";
import { AMAZON_GROUPS, AMAZON_PICKS, AMAZON_GUIDES } from "./data";
import { PickCard, Disclosure } from "./PickCard";

export const metadata: Metadata = pageMetadata({
  title: "Kindle books, software and gift cards on Amazon.in | Ebenezer Store",
  description:
    "Hand-picked Kindle eBooks, Audible audiobooks, genuine software licences and digital gift cards on Amazon.in, with plain-English buying guides.",
  path: "/products/amazon",
});

export default function AmazonShowcasePage() {
  return (
    <div className="store-root min-h-screen">
      <StoreNav />
      <main>
        <section className="s-page pb-12 pt-12 lg:pb-16 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
            <div>
              <p className="s-section-label">Digital picks on Amazon.in</p>
              <h1 className="font-display s-h1 max-w-[16ch] text-[var(--s-ink)]">
                Books, software and gift cards we would buy ourselves.
              </h1>
              <p className="s-lead mt-6 max-w-xl">
                A short list of digital products sold on Amazon.in: Kindle eBooks, Audible audiobooks, genuine
                software licences and e-gift cards. Each one has a reason to be here, and our buying guides explain
                how to choose.
              </p>
              <nav className="mt-8 flex flex-wrap gap-2" aria-label="Jump to a section">
                {AMAZON_GROUPS.map((g) => (
                  <a key={g.id} href={`#${g.id}`} className="s-chip">
                    {g.label}
                  </a>
                ))}
              </nav>
            </div>
            <figure className="s-frame overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/api/content-image/store-amazon-showcase-hero.webp"
                alt="Tall wooden bookshelves full of books"
                width={1600}
                height={900}
                className="block aspect-[16/10] w-full object-cover"
              />
              <figcaption className="px-4 py-2 text-xs text-[var(--s-muted)]">
                Photo:{" "}
                <a className="underline" href="https://pixabay.com/photos/bookcases-books-bookshelves-1869616/" target="_blank" rel="noopener noreferrer">
                  Pexels on Pixabay
                </a>
              </figcaption>
            </figure>
          </div>
          <div className="mt-10 max-w-3xl">
            <Disclosure />
          </div>
        </section>

        <section className="s-rule bg-[var(--s-surface)]">
          <div className="s-page s-sec">
            <p className="s-section-label">Buying guides</p>
            <h2 className="font-display s-h2 text-[var(--s-ink)]">Not sure which to pick? Start here.</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {AMAZON_GUIDES.map((g) => (
                <Link key={g.slug} href={`/amazon/guides/${g.slug}`} className="s-card group flex flex-col overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.image.src} alt={g.image.alt} width={1600} height={900} loading="lazy" className="aspect-[16/9] w-full object-cover" />
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-xl leading-snug text-[var(--s-ink)] group-hover:text-[var(--s-brand)]">{g.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--s-muted)]">{g.description}</p>
                    <p className="mt-4 text-xs text-[var(--s-muted)]">{g.readMinutes} min read</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {AMAZON_GROUPS.map((g, i) => {
          const items = AMAZON_PICKS.filter((p) => p.group === g.id);
          if (!items.length) return null;
          return (
            <section key={g.id} id={g.id} className={`s-rule scroll-mt-20 ${i % 2 ? "bg-[var(--s-surface)]" : ""}`}>
              <div className="s-page s-sec">
                <div className="max-w-2xl">
                  <h2 className="font-display s-h2 text-[var(--s-ink)]">{g.label}</h2>
                  <p className="mt-3 text-[var(--s-muted)]">{g.intro}</p>
                </div>
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p) => (
                    <PickCard key={p.asin} p={p} />
                  ))}
                </div>
              </div>
            </section>
          );
        })}

        <section className="s-rule">
          <div className="s-page s-sec max-w-3xl">
            <h2 className="font-display s-h2 text-[var(--s-ink)]">How we choose</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-[var(--s-ink-2)]">
              <li>Every product here was checked on Amazon.in before it was listed.</li>
              <li>We do not show prices or star ratings, because they change daily. Amazon.in always has the current price.</li>
              <li>Software is limited to genuine licences from the brand or its official listing. We skip cheap “lifetime” keys.</li>
            </ul>
            <div className="mt-8">
              <Disclosure compact />
            </div>
          </div>
        </section>
      </main>
      <StoreFooter />
    </div>
  );
}
