import { amazonUrl, type AmazonPick } from "./data";

/** Text-only product card (no Amazon images or prices until the PA API is available). */
export function PickCard({ p }: { p: AmazonPick }) {
  return (
    <article className="s-card flex h-full flex-col p-5">
      <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--s-brand)]">{p.format}</p>
      <h3 className="font-display mt-2 text-xl leading-snug text-[var(--s-ink)]">{p.title}</h3>
      {p.by ? <p className="mt-1 text-sm text-[var(--s-muted)]">{p.by}</p> : null}
      <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--s-ink-2)]">{p.note}</p>
      <a
        href={amazonUrl(p.asin)}
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
        className="s-btn-outline mt-5 inline-flex items-center justify-center gap-2 text-sm"
        aria-label={`See ${p.title} on Amazon.in (affiliate link, opens in a new tab)`}
      >
        See price on Amazon.in <span aria-hidden>↗</span>
      </a>
    </article>
  );
}

export function Disclosure({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      className={`rounded-[var(--s-radius)] border border-[var(--s-line)] bg-[var(--s-paper)] ${compact ? "p-4" : "p-5"} text-sm leading-relaxed text-[var(--s-ink-2)]`}
      aria-label="Affiliate disclosure"
    >
      <strong className="text-[var(--s-ink)]">Affiliate disclosure.</strong>{" "}
      As an Amazon Associate, Ebenezer Digital earns from qualifying purchases. Links marked “Amazon.in” are
      affiliate links: the price you pay is the same, and Amazon pays us a small commission. No brand pays to be
      listed here, and prices and availability are shown only on Amazon.in.
    </aside>
  );
}
