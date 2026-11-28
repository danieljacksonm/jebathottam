import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { readMetaTokens, writeMetaTokens } from "@/lib/social/meta-tokens";

export const dynamic = "force-dynamic";

/** When the Facebook account manages several Pages, pick which one Ebenezer posts to. */
export async function POST(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  const { pageId } = await request.json().catch(() => ({}));
  const s = readMetaTokens();
  const page = s?.pendingPages?.find((p) => p.id === String(pageId || ""));
  if (!s || !page) return NextResponse.json({ error: "Page not found. Click Connect Facebook again." }, { status: 400 });
  writeMetaTokens({ pageId: page.id, pageName: page.name, pageToken: page.accessToken, igId: page.igId, igUsername: page.igUsername, userTokenExpiresAt: s.userTokenExpiresAt, connectedAt: new Date().toISOString(), connectedBy: auth.payload.email });
  return NextResponse.json({ ok: true, pageName: page.name, instagramLinked: Boolean(page.igId) });
}
