import type { CatalogProduct } from "@/app/catalog/types";

/** True only for images supplied by Amazon for this exact listing. */
export function hasAmazonImage(p: CatalogProduct) {
  return Boolean(p.image && /^https:\/\/m\.media-amazon\.com\/images\/I\//.test(p.image));
}

/** Amazon CDN serves sized variants via the ._SL<n>_ suffix (no re-hosting or editing of the image). */
export function amazonSized(url: string, px: number) {
  return url.replace(/\._[A-Z0-9_,]+_\.(jpg|png|webp)$/i, `._SL${px}_.$1`);
}

/** Product image with fixed 1:1 box (no layout shift). Falls back to a plain neutral tile — never a fake photo. */
export function ProductVisual({
  product,
  size = "card",
  priority = false,
}: {
  product: CatalogProduct;
  size?: "card" | "hero" | "thumb";
  priority?: boolean;
}) {
  const px = size === "hero" ? 600 : size === "thumb" ? 160 : 320;
  if (hasAmazonImage(product)) {
    const src = amazonSized(product.image, px);
    // Responsive Amazon CDN variants (w descriptors) so phones fetch ~the displayed size.
    const widths = (size === "hero" ? [320, 480, 600, 800, 1000] : size === "thumb" ? [120, 160, 240, 320] : [160, 240, 320, 480, 640]);
    const srcSet = widths.map((w) => `${amazonSized(product.image, w)} ${w}w`).join(", ");
    const sizes = size === "hero" ? "(min-width: 1024px) 480px, 80vw" : size === "thumb" ? "130px" : "(min-width: 1024px) 220px, (min-width: 640px) 28vw, 38vw";
    return (
      <div className={`pi pi-${size}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={product.name}
          width={px}
          height={px}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          {...(priority ? { fetchPriority: "high" as const } : {})}
        />
      </div>
    );
  }
  return (
    <div className={`pi pi-${size} pi-empty`}>
      <span className="pi-brand">{product.brand}</span>
      <span className="pi-model">{product.model}</span>
    </div>
  );
}

/** Short human spec chips for cards and hero. */
export function keySpecChips(product: CatalogProduct): string[] {
  const s = product.specs;
  const out: (string | null)[] = [];
  if (product.categoryId === "smartphones") {
    out.push(s.ram_gb && s.storage_gb ? `${s.ram_gb}GB + ${s.storage_gb}GB` : null);
    out.push(s.chipset ? String(s.chipset).replace(/^MediaTek /, "") : null);
    out.push(s.battery_mah ? `${s.battery_mah} mAh` : null);
    out.push(s.refresh_hz ? `${s.refresh_hz}Hz ${/AMOLED|OLED/i.test(String(s.display || "")) ? "AMOLED" : "display"}` : null);
    out.push(s.charging_w ? `${s.charging_w}W charging` : null);
    out.push(s.main_camera_mp ? `${s.main_camera_mp}MP camera` : null);
  } else {
    for (const k of ["chipset", "cpu", "ram_gb", "storage_gb", "display", "capacity_mah", "output_w", "playback_hours", "anc", "battery", "resolution"]) {
      const v = s[k];
      if (v === undefined || v === null || v === "") continue;
      const label =
        k === "capacity_mah" ? `${v} mAh` :
        k === "output_w" ? `${v}W output` :
        k === "playback_hours" ? `${v}h playback` :
        k === "anc" ? `ANC ${v}` :
        k === "storage_gb" ? `${v}GB storage` :
        k === "ram_gb" ? `${v}GB RAM` : String(v);
      out.push(label.length > 32 ? label.slice(0, 30) + "…" : label);
    }
  }
  return out.filter(Boolean).slice(0, 6) as string[];
}
