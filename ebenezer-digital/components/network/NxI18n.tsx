"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeT, nxHref, type NxDict, type NxT } from "@/lib/network/i18n";

type Ctx = { locale: string; t: NxT; href: (internal: string) => string };

const NxContext = createContext<Ctx>({
  locale: "en",
  t: makeT(null),
  href: (p) => nxHref(p, "en"),
});

export function NxI18nProvider({
  locale,
  dict,
  children,
}: {
  locale: string;
  dict: NxDict;
  children: ReactNode;
}) {
  const value = useMemo<Ctx>(
    () => ({ locale, t: makeT(dict), href: (p: string) => nxHref(p, locale) }),
    [locale, dict]
  );
  return <NxContext.Provider value={value}>{children}</NxContext.Provider>;
}

export function useNx(): Ctx {
  return useContext(NxContext);
}

export function useNxT(): NxT {
  return useContext(NxContext).t;
}
