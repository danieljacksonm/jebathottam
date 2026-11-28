/**
 * Night-only local fallback: runs queued jobs (data/ai-night-queue/pending) with a small Ollama model
 * when every cloud provider was exhausted.
 *
 * Safety gates (all must hold, re-checked before every job):
 *   - 23:00-06:00 Asia/Kolkata only (AI_NIGHT_START_HOUR / AI_NIGHT_END_HOUR)
 *   - ~/.build.lock is free (never alongside a build)
 *   - one job at a time (cron wraps this in flock -n /tmp/ai-night-runner.lock)
 *   - MemAvailable >= AI_NIGHT_START_MIN_MB (default 4400 = 1.5 GB floor + ~2.8 GB phi4-mini) before loading
 *   - during generation, abort and unload the model if MemAvailable < AI_NIGHT_MIN_RAM_MB (default 1536)
 * Disable with AI_NIGHT_FALLBACK_DISABLED=1.
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { NIGHT_QUEUE_DIR, type NightJob } from "../lib/ai-chain";

const BASE = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
const MODEL = process.env.AI_NIGHT_MODEL || "phi4-mini";
const MIN_RAM = Number(process.env.AI_NIGHT_MIN_RAM_MB || 1536);
const START_MIN = Number(process.env.AI_NIGHT_START_MIN_MB || 4400);
const START_H = Number(process.env.AI_NIGHT_START_HOUR || 23);
const END_H = Number(process.env.AI_NIGHT_END_HOUR || 6);
const MAX_JOBS = Number(process.env.AI_NIGHT_MAX_JOBS || 4);
const BUILD_LOCK = process.env.BUILD_LOCK || `${process.env.HOME || "/home/dani"}/.build.lock`;
const log = (m: string) => console.log(`[ai-night ${new Date().toISOString()}] ${m}`);

function istHour(): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
}
const inWindow = () => {
  const h = istHour();
  return START_H > END_H ? h >= START_H || h < END_H : h >= START_H && h < END_H;
};
function availMb(): number {
  const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync("/proc/meminfo", "utf8"));
  return m ? Math.floor(Number(m[1]) / 1024) : 0;
}
function buildRunning(): boolean {
  try {
    execFileSync("flock", ["-n", BUILD_LOCK, "true"], { stdio: "ignore" });
    return false;
  } catch {
    return true;
  }
}
function gate(start: boolean): string | null {
  if (process.env.AI_NIGHT_FALLBACK_DISABLED === "1") return "disabled";
  if (!inWindow() && !process.argv.includes("--ignore-window")) return `outside 23:00-06:00 IST (hour ${istHour()})`;
  if (buildRunning()) return "build lock held";
  const a = availMb();
  if (a < (start ? START_MIN : MIN_RAM)) return `RAM ${a} MB < ${start ? START_MIN : MIN_RAM} MB`;
  return null;
}
async function unload() {
  await fetch(`${BASE}/api/generate`, { method: "POST", body: JSON.stringify({ model: MODEL, keep_alive: 0 }) }).catch(() => {});
}

async function runJob(job: NightJob): Promise<string> {
  const ctl = new AbortController();
  let reason = "";
  const watch = setInterval(() => {
    const g = gate(false);
    if (g && !g.startsWith("outside")) {
      reason = g;
      ctl.abort();
    }
  }, 2000);
  try {
    const res = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      signal: ctl.signal,
      body: JSON.stringify({
        model: MODEL,
        messages: job.messages,
        stream: false,
        keep_alive: "2m",
        format: job.json ? "json" : undefined,
        options: { num_ctx: 4096, num_thread: 2, num_predict: Math.min(job.maxTokens || 1200, 2000), temperature: 0.3 },
      }),
    });
    if (!res.ok) throw new Error(`ollama HTTP ${res.status}`);
    const d = (await res.json()) as { message?: { content?: string } };
    if (!d.message?.content?.trim()) throw new Error("empty");
    return d.message.content;
  } catch (e) {
    throw new Error(reason ? `aborted: ${reason}` : (e as Error).message);
  } finally {
    clearInterval(watch);
  }
}

async function main() {
  const pend = path.join(NIGHT_QUEUE_DIR, "pending");
  const done = path.join(NIGHT_QUEUE_DIR, "done");
  const failed = path.join(NIGHT_QUEUE_DIR, "failed");
  for (const d of [pend, done, failed]) fs.mkdirSync(d, { recursive: true });
  const files = fs.readdirSync(pend).filter((f) => f.endsWith(".json")).sort();
  if (!files.length) return;
  let ran = 0;
  try {
    for (const f of files) {
      if (ran >= MAX_JOBS) break;
      const g = gate(true);
      if (g) {
        log(`skip (${files.length - ran} pending): ${g}`);
        break;
      }
      const p = path.join(pend, f);
      const job = JSON.parse(fs.readFileSync(p, "utf8")) as NightJob;
      try {
        const text = await runJob(job);
        fs.writeFileSync(path.join(done, f), JSON.stringify({ ...job, result: { text, model: `ollama:${MODEL}` }, doneAt: new Date().toISOString() }));
        fs.unlinkSync(p);
        log(`done ${job.id} (${job.kind})`);
      } catch (e) {
        job.attempts = (job.attempts || 0) + 1;
        const msg = (e as Error).message;
        log(`job ${job.id} failed: ${msg}`);
        if (job.attempts >= 3) {
          fs.writeFileSync(path.join(failed, f), JSON.stringify({ ...job, error: msg }));
          fs.unlinkSync(p);
        } else fs.writeFileSync(p, JSON.stringify(job));
        if (msg.startsWith("aborted")) break;
      }
      ran++;
    }
  } finally {
    await unload(); // free the model's RAM immediately
  }
}
main().catch((e) => {
  log(`fatal: ${(e as Error).message}`);
  process.exit(1);
});
