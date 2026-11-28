import { NextRequest, NextResponse } from "next/server";
import { getPublicNewsBySlug } from "@/lib/news-service";
import { applyNewsLocale } from "@/lib/news-localize";

export const dynamic = "force-dynamic";

type Ctx = { params: { slug: string } };

function resolveLocale(request: NextRequest): string {
  const q = request.nextUrl.searchParams.get("locale")?.toLowerCase();
  if (q && /^[a-z]{2,3}$/.test(q)) return q;
  return (request.headers.get("x-eben-locale") || "en").toLowerCase();
}

export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const raw = await getPublicNewsBySlug(params.slug);
    if (!raw) {
      return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
    }
    const locale = resolveLocale(request);
    const item = applyNewsLocale(raw, locale);
    return NextResponse.json(
      { ok: true, locale, item },
      { headers: { "Content-Language": locale } }
    );
  } catch (error) {
    console.error("News slug error:", error);
    return NextResponse.json({ ok: false, error: "Failed" }, { status: 500 });
  }
}
