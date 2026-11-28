/**
 * POST /api/ai/translate — server-to-server only (requires AI_API_KEY; no browser bypass).
 * Body: { text?: string, texts?: string[], src?: "en", tgt: "ta", format?: "text" | "html", noCache?: boolean }
 * GET  /api/ai/translate — provider status (same auth).
 */
import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { providerStatus, translateTexts } from "@/lib/translate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_TEXTS = 200;
const MAX_CHARS_EACH = 20_000;
const MAX_CHARS_TOTAL = 150_000;

function authorized(request: Request): boolean | null {
  const required = process.env.AI_API_KEY?.trim();
  if (!required) return null;
  const auth = request.headers.get("authorization");
  const given = request.headers.get("x-ai-api-key") || (auth?.startsWith("Bearer ") ? auth.slice(7) : "");
  const a = Buffer.from(given || "");
  const b = Buffer.from(required);
  return a.length === b.length && timingSafeEqual(a, b);
}

function deny(state: boolean | null) {
  return state === null
    ? NextResponse.json({ error: "Translation API not configured" }, { status: 503 })
    : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET(request: Request) {
  const ok = authorized(request);
  if (!ok) return deny(ok);
  return NextResponse.json(await providerStatus());
}

export async function POST(request: Request) {
  const ok = authorized(request);
  if (!ok) return deny(ok);
  const limited = rateLimit(request, "ai-translate", 120, 60_000);
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const single = typeof body.text === "string";
  const texts = single ? [body.text as string] : body.texts;
  if (!Array.isArray(texts) || !texts.length || texts.length > MAX_TEXTS || texts.some((t) => typeof t !== "string")) {
    return NextResponse.json({ error: `Provide text or 1..${MAX_TEXTS} texts` }, { status: 400 });
  }
  const total = (texts as string[]).reduce((n, t) => n + t.length, 0);
  if ((texts as string[]).some((t) => t.length > MAX_CHARS_EACH) || total > MAX_CHARS_TOTAL) {
    return NextResponse.json({ error: "Text too long" }, { status: 413 });
  }
  if (typeof body.tgt !== "string") return NextResponse.json({ error: "tgt required" }, { status: 400 });

  try {
    const result = await translateTexts({
      texts: texts as string[],
      src: typeof body.src === "string" ? body.src : "en",
      tgt: body.tgt,
      format: body.format === "html" ? "html" : "text",
      noCache: body.noCache === true,
    });
    return NextResponse.json({
      ...result,
      translations: result.items.map((i) => i.text),
      ...(single ? { translation: result.items[0].text } : {}),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
