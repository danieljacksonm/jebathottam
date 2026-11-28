import { redirect } from "next/navigation";
import { searchSlug } from "@/lib/catalog/world-search";

export const dynamic = "force-dynamic";

export default function QueryEntry({ searchParams }: { searchParams: { q?: string } }) {
  const slug = searchSlug(searchParams.q || "");
  redirect(slug ? `/q/${slug}` : "/");
}
