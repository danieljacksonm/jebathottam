import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { clearYoutubeTokens, youtubePublicStatus } from "@/lib/social/youtube-tokens";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  clearYoutubeTokens();
  // Env-based token (if any) is left alone — disconnect only clears the file store.
  return NextResponse.json({ ok: true, ...youtubePublicStatus() });
}
