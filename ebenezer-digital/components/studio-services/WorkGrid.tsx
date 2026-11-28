"use client";
import Image from "next/image";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";
import { localizeWork } from "@/lib/i18n/studio-packages";
import Link from "next/link";
import type { WorkItem } from "@/lib/services-pro";

/** Real client and product screenshots (public/work/hero, 1280×800). */
export function WorkGrid({ items: _items, eager = false }: { items: WorkItem[]; eager?: boolean }) {
  const locale = useRequestLocale();
  const items = localizeWork(_items, locale);
  const ourProduct = locale === "ta" ? "எங்கள் தயாரிப்பு" : locale === "hi" ? "हमारा प्रोडक्ट" : "Our product";
  return (
    <ul className={`grid gap-6 ${items.length >= 3 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2"}`}>
      {items.map((w, i) => (
        <li key={w.key} className="group flex flex-col">
          <Link
            href={w.caseStudy || w.live}
            {...(w.caseStudy ? {} : { target: "_blank", rel: "noopener" })}
            className="block overflow-hidden rounded-xl border border-[var(--st-line)] bg-[#0d0d0f]"
            data-cursor="VIEW"
          >
            <div className="flex items-center gap-1.5 border-b border-[var(--st-line)] px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-white/15" />
              <span className="h-2 w-2 rounded-full bg-white/15" />
              <span className="h-2 w-2 rounded-full bg-white/15" />
              <span className="ml-2 truncate text-[10px] tracking-wide text-white/40">{w.live.replace(/^https?:\/\//, "")}</span>
            </div>
            <Image
              src={w.image}
              alt={`${w.name} — ${w.what} built by Ebenezer Digital`}
              width={1280}
              height={800}
              sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="aspect-[16/10] w-full object-cover object-top transition duration-500 group-hover:scale-[1.02]"
              loading={eager && i < 2 ? "eager" : "lazy"}
            />
          </Link>
          <div className="mt-4 flex items-baseline justify-between gap-3">
            <h3 className="text-lg text-white">{w.name}</h3>
            <span className="shrink-0 text-[10px] uppercase tracking-[0.18em] text-emerald-400">{w.kind === "Client" ? w.what : ourProduct}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{w.summary}</p>
          <div className="mt-3 flex gap-5 text-xs uppercase tracking-[0.14em]">
            {w.caseStudy && (
              <Link href={w.caseStudy} className="text-white/80 hover:text-white">
                Case study →
              </Link>
            )}
            <a href={w.live} target="_blank" rel="noopener" className="text-white/50 hover:text-white">
              Live site ↗
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
