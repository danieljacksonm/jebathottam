import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { requireAdmin } from "@/lib/require-admin";
import {
  META_OAUTH_STATE_COOKIE, META_REDIRECT_PATH, exchangeCodeForPages, metaAppConfig, pickEbenezerPage, publicBase, writeMetaTokens,
} from "@/lib/social/meta-tokens";

export const dynamic = "force-dynamic";

function back(request: NextRequest, params: Record<string, string>) {
  const u = new URL("/admin/social", publicBase(request.headers));
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v.slice(0, 300));
  const res = NextResponse.redirect(u.toString(), 303);
  res.cookies.set(META_OAUTH_STATE_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 0 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Redirect URI to register in the Ebenezer Meta app: https://ebenezerdigital.com/api/admin/meta/callback */
export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return NextResponse.redirect(new URL("/admin/login", publicBase(request.headers)).toString());
  const sp = request.nextUrl.searchParams;
  if (sp.get("error")) return back(request, { meta: "error", msg: `Facebook login cancelled: ${sp.get("error_description") || sp.get("error")}` });
  const code = sp.get("code") || "";
  const state = sp.get("state") || "";
  const cookieState = request.cookies.get(META_OAUTH_STATE_COOKIE)?.value || "";
  if (!code || !state || !cookieState || !same(state, cookieState)) return back(request, { meta: "error", msg: "Login session expired. Click Connect Facebook again." });
  if (!metaAppConfig().configured) return back(request, { meta: "error", msg: "Ebenezer Meta app id/secret missing on server" });
  try {
    const { pages, expiresAt } = await exchangeCodeForPages(code, `${publicBase(request.headers)}${META_REDIRECT_PATH}`);
    if (!pages.length) return back(request, { meta: "error", msg: "No Facebook Pages were shared. Reconnect and tick the Ebenezer Digital Services Page." });
    const page = pickEbenezerPage(pages);
    const now = new Date().toISOString();
    writeMetaTokens(page
      ? { pageId: page.id, pageName: page.name, pageToken: page.accessToken, igId: page.igId, igUsername: page.igUsername, userTokenExpiresAt: expiresAt, connectedAt: now, connectedBy: auth.payload.email }
      : { pageId: "", pageName: "", pageToken: "", userTokenExpiresAt: expiresAt, connectedAt: now, connectedBy: auth.payload.email, pendingPages: pages });
    console.info(`[meta-oauth] ${page ? `connected page ${page.id} ig=${page.igUsername || "-"}` : `${pages.length} pages pending selection`} (tokens not logged)`);
    return back(request, { meta: page ? "connected" : "choose_page" });
  } catch (e) {
    console.error("[meta-oauth] failed:", (e as Error).message.replace(/access_token=[^&\s"]+/g, "access_token=***"));
    return back(request, { meta: "error", msg: `Could not finish the Facebook connection: ${(e as Error).message}` });
  }
}
