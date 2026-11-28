import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { clearMetaTokens } from "@/lib/social/meta-tokens";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  clearMetaTokens();
  return NextResponse.json({ ok: true });
}
