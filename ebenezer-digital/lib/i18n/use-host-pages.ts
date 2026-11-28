"use client";

import { useMemo } from "react";
import { getHostPages } from "./host-pages";
import { useRequestLocale } from "./use-shell-messages";

export function useHostPages() {
  const locale = useRequestLocale();
  return useMemo(() => getHostPages(locale), [locale]);
}
