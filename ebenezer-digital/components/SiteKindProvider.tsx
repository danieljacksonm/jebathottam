"use client";

import { createContext, useContext } from "react";
import type { SiteKind } from "@/lib/site-url";

const SiteKindContext = createContext<SiteKind>("studio");

export function SiteKindProvider({
  kind,
  children,
}: {
  kind: SiteKind;
  children: React.ReactNode;
}) {
  return <SiteKindContext.Provider value={kind}>{children}</SiteKindContext.Provider>;
}

export function useSiteKind(): SiteKind {
  return useContext(SiteKindContext);
}
