/**
 * Social autopost config. Only env var NAMES are ever read for display — values are never logged or rendered.
 * Kill switch: SOCIAL_AUTOPOST_DISABLED=1. Per-platform off: SOCIAL_<PLATFORM>_DISABLED=1.
 *
 * Canonical env names (preferred):
 *   Instagram: META_IG_USER_ID, META_PAGE_ACCESS_TOKEN (+ META_APP_ID, META_APP_SECRET, META_PAGE_ID, META_USER_ACCESS_TOKEN)
 *   YouTube:   YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN
 *
 * Friendly aliases also accepted (mapped once at load):
 *   IG_USER_ID → META_IG_USER_ID
 *   IG_ACCESS_TOKEN → META_PAGE_ACCESS_TOKEN
 *   YT_CLIENT_ID / YT_CLIENT_SECRET / YT_REFRESH_TOKEN → YOUTUBE_*
 */
import fs from "fs";
import path from "path";

export const PLATFORMS = ["facebook", "instagram", "x", "linkedin", "telegram", "youtube"] as const;
export type Platform = (typeof PLATFORMS)[number];

/** Map friendly aliases onto canonical names (only fills empty slots). Call once after loadProjectEnv. */
export function applyEnvAliases() {
  const pairs: [string, string][] = [
    ["IG_USER_ID", "META_IG_USER_ID"],
    ["IG_ACCESS_TOKEN", "META_PAGE_ACCESS_TOKEN"],
    ["YT_CLIENT_ID", "YOUTUBE_CLIENT_ID"],
    ["YT_CLIENT_SECRET", "YOUTUBE_CLIENT_SECRET"],
    ["YT_REFRESH_TOKEN", "YOUTUBE_REFRESH_TOKEN"],
  ];
  for (const [from, to] of pairs) {
    const v = process.env[from];
    if (v && v.trim() && !(process.env[to] && process.env[to]!.trim())) process.env[to] = v;
  }
}

/** Required env vars per platform. A platform is active only when all of these exist and are non-empty. */
export const PLATFORM_ENV: Record<Platform, string[]> = {
  facebook: ["META_PAGE_ID", "META_PAGE_ACCESS_TOKEN"],
  instagram: ["META_IG_USER_ID", "META_PAGE_ACCESS_TOKEN"],
  // X has no free posting tier for new developers in 2026 (pay-per-use); X_PAID_OK=1 confirms you accept the per-post charge.
  x: ["X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET", "X_PAID_OK"],
  linkedin: ["LINKEDIN_ACCESS_TOKEN", "LINKEDIN_AUTHOR_URN"],
  telegram: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHANNEL_ID"],
  youtube: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"],
};

/** Optional helpers (token extension / expiry checks). */
export const OPTIONAL_ENV: Partial<Record<Platform, string[]>> = {
  facebook: ["META_APP_ID", "META_APP_SECRET", "META_USER_ACCESS_TOKEN", "META_GRAPH_VERSION"],
  instagram: ["META_APP_ID", "META_APP_SECRET", "META_PAGE_ID"],
  linkedin: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_TOKEN_EXPIRES_AT", "LINKEDIN_API_VERSION"],
  x: ["X_MAX_PER_DAY"],
  youtube: ["YOUTUBE_CHANNEL_ID"],
};

export const PUBLIC_BASE_ENV = "SOCIAL_PUBLIC_BASE_URL"; // default https://ebenezerdigital.com

/**
 * Posting slots in IST (HH:MM). Cap 1–2 posts/day per platform (well inside API limits).
 * Instagram 2, YouTube 1, Facebook 2, Telegram 2 (trimmed from 3), LinkedIn 1, X 1.
 */
export const SCHEDULE_IST: Record<Platform, string[]> = {
  telegram: ["08:30", "19:00"],
  facebook: ["09:30", "19:30"],
  instagram: ["12:30", "20:30"],
  linkedin: ["10:00"],
  x: ["11:00"],
  youtube: ["17:00"],
};

/** Hard daily cap even if schedule somehow expands. */
export const MAX_POSTS_PER_DAY: Record<Platform, number> = {
  telegram: 2,
  facebook: 2,
  instagram: 2,
  linkedin: 1,
  x: 1,
  youtube: 1,
};

export const SOCIAL_DIR = path.join(process.cwd(), "data", "social");
export const LOG_FILE = path.join(SOCIAL_DIR, "log.jsonl");
export const QUEUE_FILE = path.join(SOCIAL_DIR, "queue.json");
export const MEDIA_DIR = path.join(SOCIAL_DIR, "media");
export const VIDEO_DIR = path.join(SOCIAL_DIR, "videos");
export const PREVIEW_DIR_DEFAULT = path.join(SOCIAL_DIR, "preview");

/** Brand colours for social cards (match public/brand/eben-mark.svg). */
export const SOCIAL_BRAND = {
  black: "#0A0A0B",
  cream: "#F3EFE6",
  green: "#10B981",
  greenSoft: "rgba(16,185,129,0.35)",
  markSvg: path.join(process.cwd(), "public", "brand", "eben-mark.svg"),
} as const;

const has = (k: string) => !!(process.env[k] && process.env[k]!.trim());
export const killSwitch = () => process.env.SOCIAL_AUTOPOST_DISABLED === "1";

export function platformState(p: Platform): { active: boolean; missing: string[]; disabled: boolean } {
  const missing = PLATFORM_ENV[p].filter((k) => !has(k));
  const disabled = process.env[`SOCIAL_${p.toUpperCase()}_DISABLED`] === "1";
  return { active: !missing.length && !disabled, missing, disabled };
}

export type QueueItem = {
  id: string;
  platform: Platform;
  sourceKind: string;
  url: string;
  title: string;
  caption: string;
  image?: string;
  video?: string;
  affiliate: boolean;
  status: "queued" | "posted" | "failed" | "dry-run" | "skipped";
  attempts: number;
  createdAt: string;
  postedAt?: string;
  remoteId?: string;
  error?: string;
};

export type LogLine = {
  ts: string;
  level: "info" | "warn" | "error";
  event: string;
  platform?: string;
  id?: string;
  msg?: string;
};

export function readQueue(): QueueItem[] {
  try {
    return JSON.parse(fs.readFileSync(QUEUE_FILE, "utf8"));
  } catch {
    return [];
  }
}

export function readLog(limit = 200): LogLine[] {
  try {
    const lines = fs.readFileSync(LOG_FILE, "utf8").trim().split("\n");
    return lines
      .slice(-limit)
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      })
      .filter(Boolean) as LogLine[];
  } catch {
    return [];
  }
}

export function postsToday(platform: Platform, queue: QueueItem[], istDate: string): number {
  return queue.filter(
    (q) =>
      q.platform === platform &&
      q.status === "posted" &&
      q.postedAt &&
      // postedAt is UTC ISO; convert roughly to IST date
      new Date(new Date(q.postedAt).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10) === istDate,
  ).length;
}
