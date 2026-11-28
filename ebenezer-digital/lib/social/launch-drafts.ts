/**
 * Hand-written post drafts (e.g. launch posts). Stored in data/social/drafts.json (gitignored).
 * A draft is NEVER posted until an admin approves it at /admin/social. Approved drafts are used by
 * scripts/social-autopost.ts at the next scheduled IST slot for each ticked platform (daily caps still apply).
 */
import fs from "fs";
import path from "path";
import { SOCIAL_DIR, MEDIA_DIR, type Platform } from "./config";

export const DRAFTS_FILE = process.env.SOCIAL_DRAFTS_FILE || path.join(SOCIAL_DIR, "drafts.json"); // override only for tests
export const DRAFT_PLATFORMS: Platform[] = ["facebook", "instagram", "linkedin"];

export type SocialDraft = {
  id: string;
  title: string;
  caption: string;
  url: string;
  image: string; // file name inside data/social/media
  platforms: Platform[];
  approved: boolean;
  approvedAt?: string;
  /** IST date YYYY-MM-DD: an approved draft is not posted before this day. */
  scheduledFor?: string;
  posted: Partial<Record<Platform, { id: string; at: string }>>;
  createdAt: string;
  updatedAt?: string;
};

export function readDrafts(): SocialDraft[] {
  try { return JSON.parse(fs.readFileSync(DRAFTS_FILE, "utf8")); } catch { return []; }
}

export function writeDrafts(d: SocialDraft[]) {
  fs.mkdirSync(SOCIAL_DIR, { recursive: true });
  fs.writeFileSync(DRAFTS_FILE + ".tmp", JSON.stringify(d, null, 2));
  fs.renameSync(DRAFTS_FILE + ".tmp", DRAFTS_FILE);
}

export const draftImagePath = (d: SocialDraft) => path.join(MEDIA_DIR, path.basename(d.image));

export const isIstDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v);

/** First approved draft due on/before todayIst and not yet posted to this platform (earliest scheduledFor first).
 *  includeUnapproved is for --dry-run previews only. */
export function nextDraftFor(p: Platform, includeUnapproved = false, todayIst?: string): SocialDraft | undefined {
  return readDrafts()
    .filter((d) => (d.approved || includeUnapproved) && d.platforms.includes(p) && !d.posted?.[p] && fs.existsSync(draftImagePath(d)))
    .filter((d) => !d.scheduledFor || !todayIst || d.scheduledFor <= todayIst)
    .sort((a, b) => (a.scheduledFor || "").localeCompare(b.scheduledFor || "") || (a.approvedAt || a.createdAt).localeCompare(b.approvedAt || b.createdAt))[0];
}

export function markDraftPosted(id: string, p: Platform, remoteId: string) {
  const all = readDrafts();
  const d = all.find((x) => x.id === id);
  if (!d) return;
  d.posted = { ...(d.posted || {}), [p]: { id: remoteId, at: new Date().toISOString() } };
  d.updatedAt = new Date().toISOString();
  writeDrafts(all);
}

export const LAUNCH_ITEM_PREFIX = "draft-";
export const draftQueueId = (d: SocialDraft, p: Platform) => `${LAUNCH_ITEM_PREFIX}${d.id}--${p}`;
export function draftIdFromQueueId(qid: string): string | null {
  if (!qid.startsWith(LAUNCH_ITEM_PREFIX)) return null;
  return qid.slice(LAUNCH_ITEM_PREFIX.length).split("--")[0] || null;
}
