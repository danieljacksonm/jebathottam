"use client";

import { formatINR, type StoreProduct } from "../data";
import { productTypeShort } from "../taxonomy";

/** Fallback cover for products without a real screenshot: mark, name, type, price. No stock photos. */
export function ProductCover({
  product,
  className = "",
}: {
  product: Pick<StoreProduct, "name" | "productType" | "price" | "isFree" | "badge">;
  className?: string;
}) {
  return (
    <div className={`s-cover ${className}`}>
      <div className="s-cover-top">
        <img src="/brand/eben-mark.svg" alt="" width={28} height={28} className="rounded-md" />
        <span className="s-type-chip">{productTypeShort(product.productType)}</span>
      </div>
      <p className="s-cover-name">{product.name}</p>
      <p className="s-cover-price">
        <span className="s-cover-price-label">Price</span>
        <span>{formatINR(product.price)}</span>
      </p>
    </div>
  );
}
