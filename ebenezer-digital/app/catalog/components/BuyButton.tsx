import { buildAffiliateRedirectPath } from "@/lib/catalog/affiliate";

/** Primary Amazon CTA → /go/<offerId> (302 to amazon.in/dp/<ASIN>?tag=…). */
export function BuyButton({
  offerId,
  label = "Buy on Amazon",
  size = "md",
  className = "",
}: {
  offerId: string;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <a
      href={buildAffiliateRedirectPath(offerId)}
      className={`pd-buy pd-buy-${size} ${className}`}
      rel="sponsored nofollow noopener"
      target="_blank"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M6 6h15l-1.5 9h-12z M6 6 5 3H2 M9 20a1 1 0 1 0 0-.01 M18 20a1 1 0 1 0 0-.01" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </a>
  );
}
