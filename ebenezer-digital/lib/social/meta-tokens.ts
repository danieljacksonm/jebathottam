/**
 * Ebenezer Digital's own Meta (Facebook Page + Instagram) connection store.
 * Separate from every other site on this server: own Meta app (EBEN_META_APP_ID/EBEN_META_APP_SECRET,
 * or META_APP_ID/META_APP_SECRET in THIS app's .env), own file data/social/meta.json (gitignored, mode 0600).
 * Tokens never leave the server and are never logged or returned to the browser.
 */
import fs from "fs";
import path from "path";
import { SOCIAL_DIR } from "./config";

export const META_TOKEN_FILE = path.join(SOCIAL_DIR, "meta.json");
export const META_OAUTH_STATE_COOKIE = "eben_meta_oauth_state";
export const META_REDIRECT_PATH = "/api/admin/meta/callback";
export const META_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
  "business_management",
];

export type MetaPage = { id: string; name: string; accessToken: string; igId?: string; igUsername?: string };
export type MetaTokenStore = {
  pageId: string;
  pageName: string;
  pageToken: string;
  igId?: string;
  igUsername?: string;
  userTokenExpiresAt?: string | null;
  connectedAt: string;
  connectedBy?: string;
  pendingPages?: MetaPage[];
  updatedAt?: string;
};

const clean = (v?: string) => (v || "").trim();

export function metaAppConfig() {
  const appId = clean(process.env.EBEN_META_APP_ID) || clean(process.env.META_APP_ID);
  const appSecret = clean(process.env.EBEN_META_APP_SECRET) || clean(process.env.META_APP_SECRET);
  const version = clean(process.env.META_GRAPH_VERSION) || "v26.0";
  const loginConfigId = clean(process.env.EBEN_META_LOGIN_CONFIG_ID);
  return { appId, appSecret, version, loginConfigId, configured: Boolean(appId && appSecret) };
}

export function readMetaTokens(): MetaTokenStore | null {
  try {
    const j = JSON.parse(fs.readFileSync(META_TOKEN_FILE, "utf8")) as MetaTokenStore;
    if (!j || (!j.pageId && !j.pendingPages?.length)) return null;
    return j;
  } catch {
    return null;
  }
}

export function writeMetaTokens(data: MetaTokenStore): void {
  fs.mkdirSync(SOCIAL_DIR, { recursive: true, mode: 0o700 });
  const tmp = META_TOKEN_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify({ ...data, updatedAt: new Date().toISOString() }, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, META_TOKEN_FILE);
  try { fs.chmodSync(META_TOKEN_FILE, 0o600); } catch { /* ignore */ }
}

export function clearMetaTokens(): void {
  try { fs.unlinkSync(META_TOKEN_FILE); } catch { /* ignore */ }
}

/** Fill META_* env slots from the admin-connected store (env values, if set, win). Also maps EBEN_META_APP_* → META_APP_*. */
export function hydrateMetaFromStore(): boolean {
  const set = (k: string, v?: string) => { if (v && !clean(process.env[k])) process.env[k] = v; };
  set("META_APP_ID", clean(process.env.EBEN_META_APP_ID));
  set("META_APP_SECRET", clean(process.env.EBEN_META_APP_SECRET));
  const s = readMetaTokens();
  if (!s?.pageId || !s.pageToken) return false;
  set("META_PAGE_ID", s.pageId);
  set("META_PAGE_ACCESS_TOKEN", s.pageToken);
  set("META_IG_USER_ID", s.igId);
  return true;
}

/** Browser-safe view: no tokens. */
export function metaPublicStatus() {
  const s = readMetaTokens();
  const cfg = metaAppConfig();
  return {
    appConfigured: cfg.configured,
    connected: Boolean(s?.pageId),
    pageId: s?.pageId || null,
    pageName: s?.pageName || null,
    igUsername: s?.igUsername || null,
    instagramLinked: Boolean(s?.igId),
    connectedAt: s?.connectedAt || null,
    userTokenExpiresAt: s?.userTokenExpiresAt || null,
    pendingPages: (s?.pendingPages || []).map((p) => ({ id: p.id, name: p.name, igUsername: p.igUsername || null })),
  };
}

export function pickEbenezerPage(pages: MetaPage[]): MetaPage | null {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    pages.find((p) => norm(p.name) === "ebenezerdigitalservices") ||
    pages.find((p) => norm(p.name).includes("ebenezerdigital")) ||
    (pages.length === 1 ? pages[0] : null)
  );
}

export async function graphGet(pathOrUrl: string, params: Record<string, string>): Promise<any> {
  const { version } = metaAppConfig();
  const u = new URL(pathOrUrl.startsWith("http") ? pathOrUrl : `https://graph.facebook.com/${version}/${pathOrUrl.replace(/^\//, "")}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(30000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.error_user_msg || j.error?.message || `Graph HTTP ${r.status}`);
  return j;
}

/** OAuth code → long-lived user token → Pages (page tokens from a long-lived user token do not expire). */
export async function exchangeCodeForPages(code: string, redirectUri: string) {
  const { appId, appSecret } = metaAppConfig();
  const short = await graphGet("oauth/access_token", { client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code });
  const long = await graphGet("oauth/access_token", { grant_type: "fb_exchange_token", client_id: appId, client_secret: appSecret, fb_exchange_token: short.access_token });
  const expiresAt = long.expires_in ? new Date(Date.now() + Number(long.expires_in) * 1000).toISOString() : null;
  const acc = await graphGet("me/accounts", { fields: "id,name,access_token,instagram_business_account{id,username}", limit: "100", access_token: long.access_token });
  const pages: MetaPage[] = (acc.data || [])
    .map((p: any) => ({
      id: String(p.id), name: String(p.name || ""), accessToken: String(p.access_token || ""),
      igId: p.instagram_business_account?.id ? String(p.instagram_business_account.id) : undefined,
      igUsername: p.instagram_business_account?.username ? String(p.instagram_business_account.username) : undefined,
    }))
    .filter((p: MetaPage) => p.id && p.accessToken);
  return { pages, expiresAt };
}

export function publicBase(headers: Headers): string {
  const host = (headers.get("x-forwarded-host") || headers.get("host") || "ebenezerdigital.com").split(",")[0].trim();
  const proto = headers.get("x-forwarded-proto") || "https";
  return `${proto}://${host}`;
}
