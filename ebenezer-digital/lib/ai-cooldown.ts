/**
 * Shared provider cooldowns for every free-tier caller (aiComplete, writers, quality judge).
 * A provider/model/key that hit a daily quota, 402, or repeated 5xx is skipped instantly until the cooldown ends,
 * so cron runs don't burn minutes retrying an exhausted model. State lives in /tmp (survives across processes).
 * Keys are fingerprinted (sha1, 8 chars), never stored or logged.
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";

const COOL_DIR = "/tmp/ai-chain-cooldown";
const file = (name: string) => path.join(COOL_DIR, name.replace(/[^a-z0-9._#-]+/gi, "_"));

/** Stable cooldown key for one endpoint + model + API key. */
export function coolKey(url: string, model: string, key = ""): string {
  let host = url;
  try {
    host = new URL(url).hostname.split(".").slice(-2, -1)[0] || host;
  } catch {
    /* keep raw */
  }
  return `${host}:${model}:${key ? crypto.createHash("sha1").update(key).digest("hex").slice(0, 8) : "-"}`;
}
export function cooling(name: string): boolean {
  try {
    return Date.now() < Number(fs.readFileSync(file(name), "utf8"));
  } catch {
    return false;
  }
}
export function cool(name: string, ms: number) {
  try {
    fs.mkdirSync(COOL_DIR, { recursive: true });
    fs.writeFileSync(file(name), String(Date.now() + ms));
  } catch {
    /* best effort */
  }
}
/** How long to cool after an error response; 0 = retry is reasonable. */
export function cooldownFor(status: number, body: string): number {
  const daily = status === 402 || /quota|per day|daily|RESOURCE_EXHAUSTED|insufficient|credit|Trial key|TPD|RPD/i.test(body);
  if (daily) return 3 * 3600_000;
  if (status === 401 || status === 403 || status === 404 || status === 410) return 6 * 3600_000;
  if (status === 429) return 2 * 60_000;
  if (status >= 500) return 10 * 60_000;
  return 0;
}
