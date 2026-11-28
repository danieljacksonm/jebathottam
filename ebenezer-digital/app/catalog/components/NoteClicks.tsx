"use client";

import { useEffect } from "react";

/** Notes each link click on the products site so high-interest items can rise. */
export function NoteClicks() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const node = event.target;
      if (!(node instanceof Element)) return;
      const link = node.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const body = JSON.stringify({
        type: "site_click",
        meta: {
          href: href.slice(0, 180),
          path: window.location.pathname.slice(0, 120),
        },
      });
      fetch("/api/catalog/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
