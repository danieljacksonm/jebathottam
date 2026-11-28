/**
 * Lightweight bot protection for public form endpoints:
 *  - hidden honeypot field (HONEYPOT_FIELD) must stay empty
 *  - minimum fill time using the client-sent FORM_STARTED_FIELD timestamp
 *  - per-IP rate limit (in memory)
 * Blocked requests should receive a success-looking response so bots don't adapt.
 */

import { FORM_STARTED_FIELD, HONEYPOT_FIELD } from "./form-guard-fields";

export { FORM_STARTED_FIELD, HONEYPOT_FIELD };

const MIN_FILL_MS = 3_000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 4;

const hits = new Map<string, number[]>();

export function clientIp(request: Request): string {
  // nginx sets X-Real-IP to $remote_addr; prefer it over the client-controllable X-Forwarded-For head.
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = request.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return (fwd && fwd[fwd.length - 1]) || "unknown";
}

export type GuardResult = { ok: true } | { ok: false; reason: string };

export function checkFormSubmission(
  request: Request,
  body: Record<string, unknown> | null | undefined,
  bucket: string
): GuardResult {
  const data = body || {};

  const honeypot = data[HONEYPOT_FIELD];
  if (typeof honeypot === "string" ? honeypot.trim() !== "" : honeypot != null && honeypot !== "") {
    return { ok: false, reason: "honeypot" };
  }

  const started = Number(data[FORM_STARTED_FIELD]);
  const now = Date.now();
  if (!Number.isFinite(started) || started <= 0) {
    return { ok: false, reason: "no-timestamp" };
  }
  const elapsed = now - started;
  if (elapsed < MIN_FILL_MS) return { ok: false, reason: "too-fast" };

  const key = `${bucket}:${clientIp(request)}`;
  const recent = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (recent.length > RATE_MAX) return { ok: false, reason: "rate-limit" };

  // Occasionally prune old keys so the map cannot grow without bound.
  if (hits.size > 5_000) {
    hits.forEach((times, k) => {
      if (!times.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
    });
  }

  return { ok: true };
}

export function logBlocked(request: Request, bucket: string, reason: string) {
  console.warn(`[form-guard] blocked ${bucket} submission (${reason}) from ${clientIp(request)}`);
}
