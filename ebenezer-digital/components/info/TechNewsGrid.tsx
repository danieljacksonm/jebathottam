import { SafeImage } from "@/components/info/SafeImage";
import { DESK_PHOTOS } from "@/lib/news-photos";
import type { TechStory } from "@/lib/info-tech-news";
import "./tech-news.css";

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Editorial tech cards. Each card opens the original story on Ebenezer News or the Journal. */
export function TechNewsGrid({ stories, lead = false }: { stories: TechStory[]; lead?: boolean }) {
  return (
    <ul className={`tn-grid${lead ? " tn-grid-lead" : ""}`}>
      {stories.map((s, i) => (
        <li key={s.id} className={lead && i === 0 ? "tn-item tn-item-lead" : "tn-item"}>
          <a className="tn-card" href={s.href} target="_blank" rel="noopener">
            <div className="tn-media">
              <SafeImage
                src={s.image}
                alt=""
                fill
                fallback={DESK_PHOTOS.tech}
                sizes={lead && i === 0 ? "(max-width: 980px) 100vw, 66vw" : "(max-width: 700px) 100vw, (max-width: 980px) 50vw, 33vw"}
              />
            </div>
            <div className="tn-body">
              <p className="tn-meta">
                <span className="tn-tag">{s.tag}</span>
                <time dateTime={s.publishedAt}>{fmt(s.publishedAt)}</time>
              </p>
              <h3 className="tn-title">{s.title}</h3>
              <span className="tn-src">{s.source === "news" ? "Ebenezer News" : "Ebenezer Journal"}</span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function TechNewsItemListJsonLd({ stories, name }: { stories: TechStory[]; name: string }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    numberOfItems: stories.length,
    itemListElement: stories.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: s.href, name: s.title })),
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
