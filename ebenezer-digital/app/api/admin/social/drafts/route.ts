import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { DRAFT_PLATFORMS, isIstDate, readDrafts, writeDrafts } from "@/lib/social/launch-drafts";
import type { Platform } from "@/lib/social/config";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  return NextResponse.json({ drafts: readDrafts() }, { headers: { "Cache-Control": "no-store" } });
}

/** Edit caption/platforms or approve/unapprove a draft. Approving only queues it for the next IST slot; nothing posts here. */
export async function PATCH(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const all = readDrafts();
  const d = all.find((x) => x.id === String(body.id || ""));
  if (!d) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  if (typeof body.caption === "string") {
    const c = body.caption.trim();
    if (!c || c.length > 2200) return NextResponse.json({ error: "Caption must be 1–2200 characters" }, { status: 400 });
    d.caption = c;
  }
  if (Array.isArray(body.platforms)) d.platforms = body.platforms.filter((p: string) => DRAFT_PLATFORMS.includes(p as Platform));
  if (body.scheduledFor === null || body.scheduledFor === "") d.scheduledFor = undefined;
  else if (body.scheduledFor !== undefined) {
    if (!isIstDate(body.scheduledFor)) return NextResponse.json({ error: "scheduledFor must be YYYY-MM-DD (IST)" }, { status: 400 });
    d.scheduledFor = body.scheduledFor;
  }
  if (typeof body.approved === "boolean") {
    d.approved = body.approved;
    d.approvedAt = body.approved ? new Date().toISOString() : undefined;
  }
  d.updatedAt = new Date().toISOString();
  writeDrafts(all);
  return NextResponse.json({ draft: d });
}
