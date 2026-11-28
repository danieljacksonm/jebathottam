"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { EbenDock } from "@/components/EbenDock";

/**
 * Journal shell. News host and /blog/news paths bring their own chrome.
 * EcosystemNav lives inside JournalNav (fixed header). Do not stack a second one here.
 */
export function BlogShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const path = pathname.replace(/^\/[a-z]{2}(?=\/)/, "") || "/";
  const isNews = path === "/blog/news" || path.startsWith("/blog/news/");
  const isNewsroom = path === "/blog/newsroom" || path.startsWith("/blog/newsroom/");

  if (isNews || isNewsroom) return <>{children}</>;

  return (
    <>
      {children}
      <EbenDock />
    </>
  );
}
