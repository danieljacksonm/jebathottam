import type { ReactNode } from "react";
import CuelinksWidget from "@/components/affiliate/CuelinksWidget";

/** Main .com blogs (studio insights): lazy Cuelinks widget, Amazon links guarded. */
export default function InsightsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <CuelinksWidget />
    </>
  );
}
