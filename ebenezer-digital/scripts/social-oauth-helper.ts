/**
 * One-time OAuth helper for Ebenezer social autopost.
 *
 *   npx tsx scripts/social-oauth-helper.ts
 *
 * Opens a tiny local server on http://127.0.0.1:8787
 *   GET /                 — instructions
 *   GET /youtube/start    — start Google OAuth (YouTube Data API v3 upload)
 *   GET /youtube/callback — exchange code → refresh_token (printed once, saved to .env)
 *   GET /meta/start       — start Meta OAuth (Instagram + Page)
 *   GET /meta/callback    — exchange code → long-lived page token + IG user id
 *
 * Redirect URIs you must register exactly:
 *   http://127.0.0.1:8787/youtube/callback
 *   http://127.0.0.1:8787/meta/callback
 *
 * Never logs token values. Requires META_APP_ID/META_APP_SECRET and/or
 * YOUTUBE_CLIENT_ID/YOUTUBE_CLIENT_SECRET already in .env (from the developer consoles).
 */
import http from "http";
import fs from "fs";
import path from "path";
import { URL } from "url";
import { loadProjectEnv } from "./load-project-env";
loadProjectEnv();

const PORT = Number(process.env.SOCIAL_OAUTH_PORT || 8787);
const HOST = "127.0.0.1";
const REDIRECT_YT = `http://${HOST}:${PORT}/youtube/callback`;
const REDIRECT_META = `http://${HOST}:${PORT}/meta/callback`;
const ENV_FILE = path.join(process.cwd(), ".env");
const GV = process.env.META_GRAPH_VERSION || "v21.0";

function env(k: string) {
  return (process.env[k] || "").trim();
}
function html(body: string) {
  return `<!doctype html><meta charset="utf-8"><title>Ebenezer Social OAuth</title>
  <style>body{font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 16px;line-height:1.5;color:#0A0A0B;background:#F3EFE6}
  a{color:#059669}code{background:#fff;padding:2px 6px;border-radius:4px}.ok{color:#059669}.err{color:#b91c1c}
  .card{background:#fff;border:1px solid #ddd;border-radius:12px;padding:20px;margin:16px 0}</style>
  <h1>Ebenezer Social OAuth</h1>${body}`;
}
function setEnvVar(name: string, value: string) {
  if (!fs.existsSync(ENV_FILE)) throw new Error(".env missing");
  const src = fs.readFileSync(ENV_FILE, "utf8");
  fs.copyFileSync(ENV_FILE, `${ENV_FILE}.bak-social-oauth-${Date.now()}`);
  const re = new RegExp(`^${name}=.*$`, "m");
  const next = re.test(src) ? src.replace(re, `${name}=${value}`) : src.replace(/\n?$/, `\n${name}=${value}\n`);
  fs.writeFileSync(ENV_FILE, next, { mode: 0o600 });
  process.env[name] = value;
}
async function jfetch(url: string, init?: RequestInit) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
  const text = await r.text();
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    j = { raw: text.slice(0, 400) };
  }
  if (!r.ok || j.error) throw new Error(`${r.status} ${JSON.stringify(j.error || j).slice(0, 400)}`);
  return j;
}

async function handleYoutubeCallback(code: string): Promise<string> {
  const id = env("YOUTUBE_CLIENT_ID") || env("YT_CLIENT_ID");
  const secret = env("YOUTUBE_CLIENT_SECRET") || env("YT_CLIENT_SECRET");
  if (!id || !secret) throw new Error("Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in .env first");
  const tok = await jfetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: id,
      client_secret: secret,
      redirect_uri: REDIRECT_YT,
      grant_type: "authorization_code",
    }),
  });
  if (!tok.refresh_token) {
    throw new Error(
      "Google did not return a refresh_token. Revoke prior access at https://myaccount.google.com/permissions then retry with prompt=consent.",
    );
  }
  setEnvVar("YOUTUBE_REFRESH_TOKEN", tok.refresh_token);
  setEnvVar("YT_REFRESH_TOKEN", tok.refresh_token);
  return "YouTube refresh token saved to .env (value not shown). You can close this tab.";
}

async function handleMetaCallback(code: string): Promise<string> {
  const appId = env("META_APP_ID");
  const appSecret = env("META_APP_SECRET");
  if (!appId || !appSecret) throw new Error("Set META_APP_ID and META_APP_SECRET in .env first");
  const short = await jfetch(
    `https://graph.facebook.com/${GV}/oauth/access_token?` +
      new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: REDIRECT_META,
        code,
      }),
  );
  const ll = await jfetch(
    `https://graph.facebook.com/${GV}/oauth/access_token?` +
      new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: appId,
        client_secret: appSecret,
        fb_exchange_token: short.access_token,
      }),
  );
  setEnvVar("META_USER_ACCESS_TOKEN", ll.access_token);

  const me = await jfetch(
    `https://graph.facebook.com/${GV}/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${ll.access_token}`,
  );
  const pages = me.data || [];
  if (!pages.length) throw new Error("No Facebook Pages found for this user. Create a Page and link Instagram first.");
  // Prefer page that already has IG linked
  const page = pages.find((p: any) => p.instagram_business_account?.id) || pages[0];
  setEnvVar("META_PAGE_ID", page.id);
  setEnvVar("META_PAGE_ACCESS_TOKEN", page.access_token);
  setEnvVar("IG_ACCESS_TOKEN", page.access_token);
  if (page.instagram_business_account?.id) {
    setEnvVar("META_IG_USER_ID", page.instagram_business_account.id);
    setEnvVar("IG_USER_ID", page.instagram_business_account.id);
  }
  const igNote = page.instagram_business_account?.id
    ? `Instagram professional account linked (META_IG_USER_ID saved).`
    : `No Instagram business account on Page "${page.name}". Link @ebenezerdigital_official to this Page in Meta Business Suite, then re-run.`;
  return `Meta tokens saved for Page "${page.name}" (id stored). ${igNote} Values are not shown here.`;
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    if (u.pathname === "/") {
      const ytReady = !!(env("YOUTUBE_CLIENT_ID") || env("YT_CLIENT_ID"));
      const metaReady = !!(env("META_APP_ID") && env("META_APP_SECRET"));
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(
        html(`
        <div class="card">
          <h2>YouTube</h2>
          <p>Redirect URI to paste in Google Cloud OAuth client:</p>
          <p><code>${REDIRECT_YT}</code></p>
          <p>Status: ${ytReady ? '<span class="ok">client id/secret present in .env</span>' : '<span class="err">add YOUTUBE_CLIENT_ID + YOUTUBE_CLIENT_SECRET to .env first</span>'}</p>
          <p>${ytReady ? `<a href="/youtube/start">Connect YouTube →</a>` : "—"}</p>
        </div>
        <div class="card">
          <h2>Instagram / Facebook Page</h2>
          <p>Redirect URI to paste in Meta app → Facebook Login → Settings:</p>
          <p><code>${REDIRECT_META}</code></p>
          <p>Status: ${metaReady ? '<span class="ok">app id/secret present in .env</span>' : '<span class="err">add META_APP_ID + META_APP_SECRET to .env first</span>'}</p>
          <p>${metaReady ? `<a href="/meta/start">Connect Instagram + Page →</a>` : "—"}</p>
        </div>
        <p>When both are done, leave this page. Autopost stays off until those env vars exist, then cron posts 1–2 times/day.</p>`),
      );
      return;
    }
    if (u.pathname === "/youtube/start") {
      const id = env("YOUTUBE_CLIENT_ID") || env("YT_CLIENT_ID");
      if (!id) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(html('<p class="err">Missing YOUTUBE_CLIENT_ID</p>'));
        return;
      }
      const q = new URLSearchParams({
        client_id: id,
        redirect_uri: REDIRECT_YT,
        response_type: "code",
        access_type: "offline",
        prompt: "consent",
        scope: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
      });
      res.writeHead(302, { Location: `https://accounts.google.com/o/oauth2/v2/auth?${q}` });
      res.end();
      return;
    }
    if (u.pathname === "/youtube/callback") {
      const err = u.searchParams.get("error");
      if (err) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(html(`<p class="err">Google error: ${err}</p>`));
        return;
      }
      const code = u.searchParams.get("code");
      if (!code) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(html('<p class="err">No code</p>'));
        return;
      }
      const msg = await handleYoutubeCallback(code);
      console.log("[social-oauth] YouTube refresh token saved (value not printed)");
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(html(`<p class="ok">${msg}</p><p><a href="/">Back</a></p>`));
      return;
    }
    if (u.pathname === "/meta/start") {
      const appId = env("META_APP_ID");
      if (!appId) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(html('<p class="err">Missing META_APP_ID</p>'));
        return;
      }
      const q = new URLSearchParams({
        client_id: appId,
        redirect_uri: REDIRECT_META,
        state: "eben-meta",
        scope: [
          "pages_show_list",
          "pages_read_engagement",
          "pages_manage_posts",
          "pages_manage_metadata",
          "instagram_basic",
          "instagram_content_publish",
          "business_management",
        ].join(","),
      });
      res.writeHead(302, { Location: `https://www.facebook.com/${GV}/dialog/oauth?${q}` });
      res.end();
      return;
    }
    if (u.pathname === "/meta/callback") {
      const err = u.searchParams.get("error");
      if (err) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(html(`<p class="err">Meta error: ${err} ${u.searchParams.get("error_description") || ""}</p>`));
        return;
      }
      const code = u.searchParams.get("code");
      if (!code) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(html('<p class="err">No code</p>'));
        return;
      }
      const msg = await handleMetaCallback(code);
      console.log("[social-oauth] Meta page + IG tokens saved (values not printed)");
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(html(`<p class="ok">${msg}</p><p><a href="/">Back</a></p>`));
      return;
    }
    res.writeHead(404);
    res.end("not found");
  } catch (e) {
    console.error("[social-oauth] error:", (e as Error).message);
    res.writeHead(500, { "Content-Type": "text/html" });
    res.end(html(`<p class="err">${String((e as Error).message).replace(/</g, "")}</p>`));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[social-oauth] listening on http://${HOST}:${PORT}`);
  console.log(`[social-oauth] YouTube redirect: ${REDIRECT_YT}`);
  console.log(`[social-oauth] Meta redirect:    ${REDIRECT_META}`);
  console.log(`[social-oauth] Open that URL in a browser on this machine (or SSH tunnel: ssh -L ${PORT}:127.0.0.1:${PORT} dani@SERVER)`);
});
