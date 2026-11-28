import type { Metadata } from "next";
import { getNx, nxMetadata } from "@/lib/network/i18n-server";
import ToolFinderClient from "./ToolFinderClient";

export function generateMetadata(): Metadata {
  const { t } = getNx();
  return nxMetadata({
    internalPath: "/network/finder",
    title: t("Tool Finder — Describe What You Need"),
    description: t("Describe a task in plain language and get a matching free tool from Ebenezer Digital Network."),
  });
}

export default function ToolFinderPage() {
  return <ToolFinderClient />;
}
