import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/require-admin";
import {
  YOUTUBE_OAUTH_STATE_COOKIE,
  YOUTUBE_REDIRECT_PATH,
  YOUTUBE_SCOPES,
} from "@/lib/social/youtube-tokens";

export const dynamic = "force-dynamic";

function clientId() {
  return (process.env.YOUTUBE_CLIENT_ID || process.env.YT_CLIENT_ID || "").trim();
}

function publicBase(request: NextRequest) {
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "ebenezerdigital.com";
  const proto = request.headers.get("x-forwarded-proto") || "https";
  return `${proto}://${host.split(",")[0].trim()}`;
}

export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;

  const id = clientId();
  if (!id) {
    return NextResponse.redirect(
      new URL(
        "/admin/settings?yt=error&msg=" +
          encodeURIComponent("YOUTUBE_CLIENT_ID is not set on the server"),
        publicBase(request),
      ),
    );
  }

  const redirectUri = `${publicBase(request)}${YOUTUBE_REDIRECT_PATH}`;
  const state = randomBytes(24).toString("hex");
  const q = new URLSearchParams({
    client_id: id,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    scope: YOUTUBE_SCOPES,
    state,
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
  res.cookies.set(YOUTUBE_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 600,
  });
  return res;
}
