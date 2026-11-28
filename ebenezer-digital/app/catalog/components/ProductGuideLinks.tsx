import Link from "next/link";
import { bandsAtOrBelow, listBestPages } from "@/lib/catalog/autopilot";
import { COMPARE_PAGES } from "@/lib/catalog/editorial";

/** Product page → the best-of guide(s) that cover its budget band and the compare pages it appears in. */
export function ProductGuideLinks({ product }: { product: { id: string; categoryId: string; budgetBand?: string } }) {
  const inCat = listBestPages().filter((b) => b.categoryId === product.categoryId);
  const fits = product.budgetBand ? inCat.filter((b) => bandsAtOrBelow(b.band).includes(product.budgetBand!)) : [];
  const guides = (fits.length ? fits.sort((a, b) => bandsAtOrBelow(a.band).length - bandsAtOrBelow(b.band).length) : inCat).slice(0, 3);
  const compares = COMPARE_PAGES.filter((c) => c.a === product.id || c.b === product.id);
  if (!guides.length && !compares.length) return null;
  return (
    <section className="pd-section" aria-labelledby="guides-h">
      <h2 id="guides-h" className="pd-h2">Buying guides &amp; comparisons</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {guides.map((b) => (
          <li key={b.slug}><Link href={`/best/${b.slug}`} className="tp-item"><span className="tp-tag">Guide</span>{b.title}</Link></li>
        ))}
        {compares.map((c) => (
          <li key={c.slug}><Link href={`/compare/${c.slug}`} className="tp-item"><span className="tp-tag tp-tag-vs">VS</span>{c.title.split(":")[0]}</Link></li>
        ))}
      </ul>
    </section>
  );
}
