import Link from "next/link";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { buyerUi } from "@/lib/catalog/buyer-i18n";
import { getBestOffer } from "@/lib/catalog/query";
import type { CatalogProduct } from "@/app/catalog/types";
import { bandLabel } from "@/lib/catalog/bands";
import { buildAffiliateRedirectPath } from "@/lib/catalog/affiliate";
import { ProductVisual, keySpecChips, hasAmazonImage } from "./ProductVisual";
import { BuyButton } from "./BuyButton";

export function ProductCard({ product, priority = false }: { product: CatalogProduct; priority?: boolean }) {
  const u = buyerUi(resolveRequestLocale());

  const offer = getBestOffer(product.id);
  const band = bandLabel(product.budgetBand);
  const chips = keySpecChips(product).slice(0, 3);
  const amazonImg = hasAmazonImage(product) && offer;

  return (
    <article className="pc">
      {amazonImg ? (
        <a href={buildAffiliateRedirectPath(offer!.id)} rel="sponsored nofollow noopener" target="_blank" className="pc-media" aria-label={`${product.name} on Amazon`}>
          <ProductVisual product={product} priority={priority} />
        </a>
      ) : (
        <Link href={`/p/${product.slug}`} className="pc-media">
          <ProductVisual product={product} priority={priority} />
        </Link>
      )}
      <div className="pc-body">
        <p className="pc-brand">{product.brand}{product.specs.network === "5G" ? " · 5G" : ""}</p>
        <h3 className="pc-title">
          <Link href={`/p/${product.slug}`}>{product.name}</Link>
        </h3>
        {chips.length ? <p className="pc-specs">{chips.join(" · ")}</p> : null}
        {band ? <p className="pc-band">{band}</p> : null}
        <div className="pc-foot">
          {offer ? <BuyButton offerId={offer.id} size="sm" label={u.checkPrice} className="pc-buy" /> : null}
          <Link href={`/p/${product.slug}`} className="pc-more">{(u.details || "Details →").replace(" →", "").replace("→", "").trim() || "Details"}</Link>
        </div>
      </div>
    </article>
  );
}
