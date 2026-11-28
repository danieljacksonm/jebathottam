import type { Metadata } from "next";

import { SiteBlogIndex } from "@/components/site-blog/SiteBlogViews";
import { hlOf, siteBlogIndexMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: info host /blog and /{ta|hi}/blog (middleware rewrite, ?hl=). */
export const dynamic = "force-dynamic";

type Props = { searchParams: { hl?: string } };

export function generateMetadata({ searchParams }: Props): Metadata {
  return siteBlogIndexMetadata("info", hlOf(searchParams.hl));
}

export default function SiteBlogIndexPage({ searchParams }: Props) {
  return <SiteBlogIndex kind="info" locale={hlOf(searchParams.hl)} />;
}
