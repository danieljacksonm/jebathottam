"use client";

import { RelTime } from "@/app/blog/news/components/RelTime";
import Link from "next/link";
import { useNews } from "./NewsProvider";
import { rotateList, useRotate } from "../../useRotate";
import { newsHref, NEWS_STORY_LINK_PROPS } from "@/lib/news-url";
import { useRequestLocale } from "@/lib/i18n/use-shell-messages";

export function NewsTicker() {
  const newsLocale = useRequestLocale();
  const { articles, updatedAt } = useNews();
  const rotate = useRotate(articles.length, 10000);
  const pool = rotateList(articles, rotate).slice(0, 14);
  const items = pool.length ? [...pool, ...pool] : [];

  if (!items.length) return null;

  return (
    <div className="news-ticker" role="marquee" aria-label="Breaking news">
      <span className="news-ticker-live">
        <span className="news-pulse" aria-hidden />
        LIVE
      </span>
      <div className="news-ticker-track">
        {items.map((a, i) => (
          <Link key={`${a.id}-${i}`} href={newsHref(a, newsLocale)} {...NEWS_STORY_LINK_PROPS} data-cursor="READ">
            {a.breaking ? "Breaking" : a.region} · {a.title}
          </Link>
        ))}
      </div>
      {updatedAt && (
        <span className="news-ticker-age"><RelTime value={updatedAt} from={/^Updated /} to="latest " /></span>
      )}
    </div>
  );
}
