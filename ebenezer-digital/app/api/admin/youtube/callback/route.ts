import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import {
  YOUTUBE_OAUTH_STATE_COOKIE,
  YOUTUBE_REDIRECT_PATH,
  writeYoutubeTokens,
} from "@/lib/social/youtube-tokens";

export const dynamic = "force-dynamic";

function settingsRedirect(request: NextRequest, params: Record<string, string>) {
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "ebenezerdigital.com";
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const base = `${proto}://${host.split(",")[0].trim()}`;
  const u = new URL("/admin/settings", base);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const res = NextResponse.redirect(u.toString());
  res.cookies.set(YOUTUBE_OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}

function clientId() {
  return (process.env.YOUTUBE_CLIENT_ID || process.env.YT_CLIENT_ID || "").trim();
}
function clientSecret() {
  return (process.env.YOUTUBE_CLIENT_SECRET || process.env.YT_CLIENT_SECRET || "").trim();
}

export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) {
    // Prefer redirect to login so Daniel lands somewhere useful
    const host =
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      "ebenezerdigital.com";
    const proto = request.headers.get("x-forwarded-proto") || "https";
    const base = `${proto}://${host.split(",")[0].trim()}`;
    return NextResponse.redirect(`${base}/admin/login`);
  }

  const url = request.nextUrl;
  const err = url.searchParams.get("error");
  if (err) {
    return settingsRedirect(request, {
      yt: "error",
      msg: err.slice(0, 120),
    });
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = request.cookies.get(YOUTUBE_OAUTH_STATE_COOKIE)?.value;
  if (!code || !state || !cookieState || state !== cookieState) {
    return settingsRedirect(request, {
      yt: "error",
      msg: "Invalid or expired OAuth state. Try Connect YouTube again.",
    });
  }

  const id = clientId();
  const secret = clientSecret();
  if (!id || !secret) {
    return settingsRedirect(request, {
      yt: "error",
      msg: "YouTube client id/secret missing on server",
    });
  }

  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "ebenezerdigital.com";
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const base = `${proto}://${host.split(",")[0].trim()}`;
  const redirectUri = `${base}${YOUTUBE_REDIRECT_PATH}`;

  try {
    const tokRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: id,
        client_secret: secret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(30000),
    });
    const tok = await tokRes.json();
    if (!tokRes.ok || tok.error) {
      console.error("[youtube-oauth] token exchange failed:", tok.error || tokRes.status);
      return settingsRedirect(request, {
        yt: "error",
        msg: "Google token exchange failed. Check redirect URI matches exactly.",
      });
    }
    if (!tok.refresh_token) {
      return settingsRedirect(request, {
        yt: "error",
        msg: "No refresh token returned. Revoke prior access at myaccount.google.com/permissions then retry.",
      });
    }

    let channelId = "";
    let channelTitle = "";
    try {
      const chRes = await fetch(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
        {
          headers: { Authorization: `Bearer ${tok.access_token}` },
          signal: AbortSignal.timeout(20000),
        },
      );
      const ch = await chRes.json();
      const item = ch.items?.[0];
      if (item) {
        channelId = item.id || "";
        channelTitle = item.snippet?.title || "";
      }
    } catch (e) {
      console.error("[youtube-oauth] channel lookup failed:", (e as Error).message);
    }

    writeYoutubeTokens({
      refreshToken: tok.refresh_token,
      channelId: channelId || undefined,
      channelTitle: channelTitle || undefined,
      connectedAt: new Date().toISOString(),
    });
    console.info("[youtube-oauth] refresh token saved to data/social/youtube.json (value not logged)");

    return settingsRedirect(request, { yt: "connected" });
  } catch (e) {
    console.error("[youtube-oauth] error:", (e as Error).message);
    return settingsRedirect(request, {
      yt: "error",
      msg: "Connection failed. Try again.",
    });
  }
}
