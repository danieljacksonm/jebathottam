/**
 * Server-side YouTube OAuth token store.
 * File lives under data/social (gitignored) with mode 0600.
 * Never log or return the refresh token to clients.
 */
import fs from "fs";
import path from "path";
import { SOCIAL_DIR } from "./config";

export const YOUTUBE_TOKEN_FILE = path.join(SOCIAL_DIR, "youtube.json");

export type YoutubeTokenStore = {
  refreshToken: string;
  channelId?: string;
  channelTitle?: string;
  connectedAt?: string;
  updatedAt?: string;
};

export type YoutubePublicStatus = {
  connected: boolean;
  channelId: string | null;
  channelTitle: string | null;
  connectedAt: string | null;
  clientConfigured: boolean;
};

function ensureDir() {
  fs.mkdirSync(SOCIAL_DIR, { recursive: true, mode: 0o700 });
}

export function readYoutubeTokens(): YoutubeTokenStore | null {
  try {
    const raw = fs.readFileSync(YOUTUBE_TOKEN_FILE, "utf8");
    const j = JSON.parse(raw) as YoutubeTokenStore;
    if (!j || typeof j.refreshToken !== "string" || !j.refreshToken.trim()) return null;
    return j;
  } catch {
    return null;
  }
}

export function writeYoutubeTokens(data: YoutubeTokenStore): void {
  ensureDir();
  const payload: YoutubeTokenStore = {
    ...data,
    refreshToken: data.refreshToken.trim(),
    updatedAt: new Date().toISOString(),
  };
  const tmp = YOUTUBE_TOKEN_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, YOUTUBE_TOKEN_FILE);
  try {
    fs.chmodSync(YOUTUBE_TOKEN_FILE, 0o600);
  } catch {
    /* ignore */
  }
}

export function clearYoutubeTokens(): void {
  try {
    fs.unlinkSync(YOUTUBE_TOKEN_FILE);
  } catch {
    /* missing is fine */
  }
}

/** Fill process.env.YOUTUBE_REFRESH_TOKEN from the store when the env var is empty. */
export function hydrateYoutubeRefreshTokenFromStore(): boolean {
  if (process.env.YOUTUBE_REFRESH_TOKEN && process.env.YOUTUBE_REFRESH_TOKEN.trim()) return false;
  const stored = readYoutubeTokens();
  if (!stored?.refreshToken) return false;
  process.env.YOUTUBE_REFRESH_TOKEN = stored.refreshToken;
  if (stored.channelId && !(process.env.YOUTUBE_CHANNEL_ID || "").trim()) {
    process.env.YOUTUBE_CHANNEL_ID = stored.channelId;
  }
  return true;
}

export function youtubePublicStatus(): YoutubePublicStatus {
  const stored = readYoutubeTokens();
  const envTok = !!(process.env.YOUTUBE_REFRESH_TOKEN && process.env.YOUTUBE_REFRESH_TOKEN.trim());
  const connected = !!(stored?.refreshToken || envTok);
  const clientConfigured = !!(
    (process.env.YOUTUBE_CLIENT_ID || process.env.YT_CLIENT_ID || "").trim() &&
    (process.env.YOUTUBE_CLIENT_SECRET || process.env.YT_CLIENT_SECRET || "").trim()
  );
  return {
    connected,
    channelId: stored?.channelId || process.env.YOUTUBE_CHANNEL_ID || null,
    channelTitle: stored?.channelTitle || null,
    connectedAt: stored?.connectedAt || null,
    clientConfigured,
  };
}

export const YOUTUBE_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
].join(" ");

export const YOUTUBE_REDIRECT_PATH = "/api/admin/youtube/callback";
export const YOUTUBE_OAUTH_STATE_COOKIE = "yt_oauth_state";
