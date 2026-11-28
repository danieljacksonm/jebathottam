import type { Metadata } from "next";
import { getTechStories } from "@/lib/info-tech-news";
import { TechNewsGrid, TechNewsItemListJsonLd } from "@/components/info/TechNewsGrid";
import { pageMetadata } from "@/lib/site-url";
import { SITE_NAV } from "@/lib/site-nav";

export const revalidate = 900;

export const metadata: Metadata = pageMetadata({
  title: "Tech news | Ebenezer Digital Information",
  description:
    "Latest technology stories from Ebenezer News, covering AI, gadgets, cybersecurity, apps, telecom, startups and digital India.",
  path: "/info/tech-news",
  locale: "en",
});

export default async function TechNewsPage() {
  const stories = await getTechStories(18);
  return (
    <section className="info-section" aria-labelledby="tech-page-heading">
      <TechNewsItemListJsonLd stories={stories} name="Tech news" />
      <p className="info-kicker">Technology</p>
      <h1 className="info-h2" id="tech-page-heading">
        Tech news
      </h1>
      <p className="info-lead">
        AI, gadgets, cybersecurity, apps, telecom, startups and digital India. Each story opens on Ebenezer News or the
        Ebenezer Journal.
      </p>
      {stories.length ? (
        <TechNewsGrid stories={stories} lead />
      ) : (
        <p className="info-lead">No tech stories are available right now.</p>
      )}
      <div className="info-cta-row" style={{ marginTop: "1.5rem" }}>
        <a className="info-btn info-btn-outline" href={SITE_NAV.news} target="_blank" rel="noopener">
          All stories on Ebenezer News
        </a>
      </div>
    </section>
  );
}
