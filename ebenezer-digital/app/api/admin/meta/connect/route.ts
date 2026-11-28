import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/require-admin";
import { META_OAUTH_STATE_COOKIE, META_REDIRECT_PATH, META_SCOPES, metaAppConfig, publicBase } from "@/lib/social/meta-tokens";

export const dynamic = "force-dynamic";

/** Starts Facebook Login for Ebenezer Digital's own Meta app. ?dry=1 returns the dialog URL as JSON instead of redirecting. */
export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  const base = publicBase(request.headers);
  const cfg = metaAppConfig();
  const dry = request.nextUrl.searchParams.get("dry") === "1";
  if (!cfg.configured) {
    if (dry) return NextResponse.json({ configured: false, missing: ["EBEN_META_APP_ID", "EBEN_META_APP_SECRET"] });
    return NextResponse.redirect(new URL("/admin/social?meta=error&msg=" + encodeURIComponent("Ebenezer Meta app is not set up yet (EBEN_META_APP_ID / EBEN_META_APP_SECRET missing in .env)"), base));
  }
  const state = randomBytes(24).toString("hex");
  const u = new URL(`https://www.facebook.com/${cfg.version}/dialog/oauth`);
  u.searchParams.set("client_id", cfg.appId);
  u.searchParams.set("redirect_uri", `${base}${META_REDIRECT_PATH}`);
  u.searchParams.set("state", state);
  u.searchParams.set("response_type", "code");
  if (cfg.loginConfigId) {
    u.searchParams.set("config_id", cfg.loginConfigId);
    u.searchParams.set("override_default_response_type", "true");
  } else {
    u.searchParams.set("scope", META_SCOPES.join(","));
  }
  const res = dry ? NextResponse.json({ configured: true, url: u.toString() }) : NextResponse.redirect(u.toString());
  res.cookies.set(META_OAUTH_STATE_COOKIE, state, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 900 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
