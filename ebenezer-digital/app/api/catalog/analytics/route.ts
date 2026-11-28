import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { trackEvent } from "@/lib/catalog/repository";

const CLICK_LOG = path.join(process.cwd(), "data", "interest-clicks.jsonl");

function noteSiteClick(meta: { href?: unknown; path?: unknown }) {
  const href = String(meta?.href || "").slice(0, 180);
  const from = String(meta?.path || "").slice(0, 120);
  if (!href) return;
  fs.mkdirSync(path.dirname(CLICK_LOG), { recursive: true });
  fs.appendFileSync(CLICK_LOG, `${JSON.stringify({ ts: new Date().toISOString(), path: from, href })}\n`);
  try {
    if (fs.statSync(CLICK_LOG).size > 1_500_000) {
      const lines = fs.readFileSync(CLICK_LOG, "utf8").trim().split("\n").slice(-4000);
      fs.writeFileSync(CLICK_LOG, `${lines.join("\n")}\n`);
    }
  } catch {
    /* the click is already appended */
  }
}

export const dynamic = "force-dynamic";

/** Public analytics beacon — no secrets, rate-limit lightly via small payload only */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const type = body.type as string | undefined;
    if (!type) return NextResponse.json({ error: "type required" }, { status: 400 });
    if (type === "site_click") {
      noteSiteClick(body.meta || {});
      return NextResponse.json({ ok: true });
    }
    trackEvent({
      type: type as "product_view" | "search" | "compare" | "affiliate_click" | "recommend",
      productId: body.productId,
      offerId: body.offerId,
      query: body.query,
      meta: body.meta,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}
