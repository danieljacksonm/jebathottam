import type { Metadata } from "next";
import { ToolsHeader } from "../ToolsHeader";
import { FactoryHubPage } from "@/components/FactoryHubPage";
import { pageMetadata } from "@/lib/site-url";

export const metadata: Metadata = pageMetadata({
  title: "Tool guides library | Ebenezer Tools",
  description: "Plain-language guides to AI tools, SaaS and business software: what they do, pricing notes and alternatives.",
  path: "/tools/blog",
});

type Props = { searchParams: { page?: string } };

export default function ToolsBlogHub({ searchParams }: Props) {
  const page = Number.parseInt(searchParams.page || "1", 10) || 1;
  return (
    <>
      <ToolsHeader />
      <FactoryHubPage channel="tools" page={page} />
    </>
  );
}
