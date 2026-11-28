import type { Metadata } from "next";

import { SiteBlogIndex } from "@/components/site-blog/SiteBlogViews";
import { hlOf, siteBlogIndexMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: network/.net host /blog and /{ta|hi}/blog (middleware rewrite, ?hl=). */
export const dynamic = "force-dynamic";

type Props = { searchParams: { hl?: string } };

export function generateMetadata({ searchParams }: Props): Metadata {
  return siteBlogIndexMetadata("network", hlOf(searchParams.hl));
}

export default function SiteBlogIndexPage({ searchParams }: Props) {
  return <SiteBlogIndex kind="network" locale={hlOf(searchParams.hl)} />;
}
