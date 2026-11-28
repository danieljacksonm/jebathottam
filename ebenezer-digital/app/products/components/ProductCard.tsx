"use client";

import Image from "next/image";
import Link from "next/link";
import { useStoreI18n } from "../i18n";
import { localizeProduct } from "../product-i18n";
import { formatINR, type StoreProduct } from "../data";
import { productCardImage, productFormatLabel, productPageCount } from "../previews";
import { productTypeLabel } from "../taxonomy";
import { ProductCover } from "./ProductCover";

/** Catalog card: real screenshot, name, one honest line, price + format + pages. */
export function ProductCard({
  product,
  className = "",
  priority = false,
}: {
  product: StoreProduct;
  className?: string;
  priority?: boolean;
}) {
  const { locale, lp } = useStoreI18n();
  const p = localizeProduct(product, locale);
  const img = productCardImage(product);
  const pages = productPageCount(product);
  const meta = [productFormatLabel(product), pages ? `${pages} pages` : null].filter(Boolean).join(" · ");

  return (
    <Link href={lp(`/products/${p.slug}`)} className={`s-card s-pcard group ${className}`}>
      <div className="s-pcard-media">
        {img ? (
          <Image
            src={img.src}
            alt={img.alt}
            width={800}
            height={500}
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw"
            priority={priority}
            loading={priority ? undefined : "lazy"}
            className="h-full w-full object-cover"
          />
        ) : (
          <ProductCover product={p} />
        )}
      </div>
      <div className="s-pcard-body">
        <p className="s-pcard-kicker">
          {productTypeLabel(p.productType)}
          {p.category && p.category !== "Website Templates" && p.category !== "Software & Tools" ? ` · ${p.category}` : ""}
        </p>
        <h3 className="s-pcard-title">{p.name}</h3>
        <p className="s-pcard-desc line-clamp-2">{p.tagline}</p>
        <div className="s-pcard-meta">
          <span className="truncate">{meta}</span>
          <span className="s-price shrink-0">{formatINR(p.price)}</span>
        </div>
      </div>
    </Link>
  );
}
