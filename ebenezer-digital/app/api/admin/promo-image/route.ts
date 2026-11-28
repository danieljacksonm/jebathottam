import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { PROMO_DIR } from "@/lib/catalog/autopilot";

export const dynamic = "force-dynamic";

/** Serves promo-queue PNGs to the admin review page (middleware requires the admin token on /api/admin). */
export function GET(req: NextRequest) {
  if (!req.cookies.get("auth-token")?.value) return new NextResponse("unauthorized", { status: 401 });
  const f = req.nextUrl.searchParams.get("f") || "";
  if (!/^[a-z0-9-]+\.png$/i.test(f)) return new NextResponse("bad name", { status: 400 });
  const file = path.join(PROMO_DIR, f);
  if (!fs.existsSync(file)) return new NextResponse("not found", { status: 404 });
  return new NextResponse(fs.readFileSync(file), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=300" } });
}
