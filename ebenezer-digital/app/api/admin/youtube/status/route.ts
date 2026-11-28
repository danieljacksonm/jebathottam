import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { youtubePublicStatus } from "@/lib/social/youtube-tokens";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  return NextResponse.json(youtubePublicStatus());
}
