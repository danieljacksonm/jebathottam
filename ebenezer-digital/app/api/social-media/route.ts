import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Public read-only image host for social posts (Instagram needs a public image_url).
 * Serves only generated JPEGs from data/social/media with a strict file-name pattern.
 */
export function GET(req: NextRequest) {
  const f = req.nextUrl.searchParams.get("f") || "";
  if (!/^[a-z0-9-]{6,120}\.jpg$/i.test(f)) return new NextResponse("bad name", { status: 400 });
  const file = path.join(process.cwd(), "data", "social", "media", f);
  if (!fs.existsSync(file)) return new NextResponse("not found", { status: 404 });
  return new NextResponse(fs.readFileSync(file), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
}
