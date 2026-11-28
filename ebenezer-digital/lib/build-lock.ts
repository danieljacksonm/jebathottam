import { execFileSync } from "child_process";
import os from "os";
import path from "path";

/** Shared lock every `next build` on this VPS holds (flock ~/.build.lock). Heavy background jobs pause while it is held. */
export const BUILD_LOCK = process.env.BUILD_LOCK_FILE || path.join(os.homedir(), ".build.lock");

/** True while another process holds ~/.build.lock. Probes with a non-blocking shared lock that is released immediately. */
export function buildLockHeld(): boolean {
  try {
    execFileSync("flock", ["-n", "-s", BUILD_LOCK, "true"], { stdio: "ignore", timeout: 5000 });
    return false;
  } catch {
    return true;
  }
}
