"use client";

import { LayoutGroup } from "framer-motion";
import type { NewsArticle } from "../data";
import { NewsProvider } from "./NewsProvider";
import { NewsCursor } from "./NewsCursor";
import { NewsProgress } from "./NewsProgress";
import { NewsTicker } from "./NewsTicker";
import { NewsNav } from "./NewsNav";
import { NewsSearch } from "./NewsSearch";
import { NewsMobileBar } from "./NewsMobileBar";
import { EcosystemNav } from "@/components/EcosystemNav";
import "../news.css";

export function NewsChrome({
  children,
  initialArticles = [],
  initialUpdatedAt = "",
}: {
  children: React.ReactNode;
  initialArticles?: NewsArticle[];
  initialUpdatedAt?: string;
}) {
  return (
    <NewsProvider initialArticles={initialArticles} initialUpdatedAt={initialUpdatedAt}>
      <LayoutGroup>
        <div className="news-root relative min-h-screen pb-16 md:pb-0">
          <EcosystemNav active="news" variant="light" />
          <div className="news-grain" />
          <NewsProgress />
          <NewsCursor />
          <NewsTicker />
          <NewsNav />
          <NewsSearch />
          <main id="main-content">{children}</main>
          <NewsMobileBar />
        </div>
      </LayoutGroup>
    </NewsProvider>
  );
}
