#!/usr/bin/env bash
# Safe build + reload for ebenezer-digital (PM2, port 3000).
#
#  1. quick syntax check (TS transpile of middleware + any files passed as args)
#  2. `next build` into a SEPARATE dist dir (live .next untouched), while holding the
#     translate/Ollama cron locks so no heavy job competes for RAM
#  3. smoke-test the new build on a side port (Host-header requests, must not 5xx)
#  4. back up live .next, swap the new build in, pm2 reload
#  5. re-check live; any 5xx → automatic rollback to the backed-up .next
#
# Usage: scripts/safe-reload.sh [extra-file-to-syntax-check ...]
#   BACKUP_DIR=/home/dani/backups/xyz  (default: /home/dani/backups/safe-reload-<stamp>)
#   NO_RELOAD=1  → stop after build + smoke test (nothing live changes)
#   REUSE_BUILD=.next-build-safe-XXXX → skip the build, smoke-test + deploy that dir
#   EXTRA_SMOKE=/path/script → extra assertions, called with the test port (non-zero = abort)
set -euo pipefail

APP=/home/dani/ebenezer-digital
PM2_NAME=ebenezer-digital
LIVE_PORT=3000
TEST_PORT="${TEST_PORT:-3091}"   # must be a FREE port (3001-3004/3010 are other apps)
STAMP="$(date +%Y%m%d-%H%M%S)"
BUILD_DIR="${REUSE_BUILD:-.next-build-safe-$STAMP}"
BACKUP_DIR="${BACKUP_DIR:-/home/dani/backups/safe-reload-$STAMP}"
HOSTS=(
  ebenezerdigital.com ebenezerdigital.info news.ebenezerdigital.info journal.ebenezerdigital.info
  tools.ebenezerdigital.com products.ebenezerdigital.com ai.ebenezerdigital.com ebenezerdigital.store
)

cd "$APP"
mkdir -p "$BACKUP_DIR"
log() { echo "[safe-reload $(date +%H:%M:%S)] $*"; }

smoke() { # $1 = port; fails if any host homepage / news /ta is 5xx or unreachable
  local port="$1" bad=0 code
  for h in "${HOSTS[@]}"; do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 -H "Host: $h" "http://127.0.0.1:$port/") || code=000
    log "  $h / -> $code"
    if [[ "$code" == 5* || "$code" == 000 ]]; then bad=1; fi
  done
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 -H "Host: news.ebenezerdigital.info" "http://127.0.0.1:$port/ta") || code=000
  log "  news /ta -> $code"; if [[ "$code" == 5* || "$code" == 000 ]]; then bad=1; fi
  return $bad
}

# --- 1. syntax check -------------------------------------------------------
log "syntax check"
node -e '
const ts = require("typescript"); const fs = require("fs"); let bad = 0;
for (const f of process.argv.slice(1)) {
  const out = ts.transpileModule(fs.readFileSync(f, "utf8"), {
    fileName: f, reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
  });
  for (const d of out.diagnostics || []) { bad = 1; console.error(f + ": " + ts.flattenDiagnosticMessageText(d.messageText, "\n")); }
}
process.exit(bad);
' middleware.ts "$@"

# --- 2. build in a separate dist dir, holding the heavy-job cron locks -------
if [[ -n "${REUSE_BUILD:-}" ]]; then
  [[ -f "$BUILD_DIR/BUILD_ID" ]] || { log "REUSE_BUILD $BUILD_DIR has no BUILD_ID"; exit 1; }
  log "reusing existing build $BUILD_DIR"
else
exec 7>/tmp/news-translate.lock 8>/tmp/catalog-guide-translate.lock 9>/tmp/amazon-digital-guide.lock
log "waiting for translate/Ollama cron locks (max 15 min)"
flock -w 900 7 && flock -w 900 8 && flock -w 900 9 || { log "could not get cron locks"; exit 1; }
log "locks held; free RAM: $(free -m | awk '/Mem:/{print $7}') MB available"
log "next build -> $BUILD_DIR"
if ! NEXT_DIST_DIR="$BUILD_DIR" NODE_OPTIONS="--max-old-space-size=${BUILD_HEAP_MB:-3072}" \
    npx next build > "$BACKUP_DIR/build.log" 2>&1; then
  tail -40 "$BACKUP_DIR/build.log"; log "BUILD FAILED — live site untouched"; rm -rf "$BUILD_DIR"; exit 1
fi
tail -5 "$BACKUP_DIR/build.log"
[[ -f "$BUILD_DIR/BUILD_ID" ]] || { log "no BUILD_ID — abort"; exit 1; }
flock -u 9; flock -u 8; flock -u 7
fi

# --- 3. smoke-test the new build on a side port -----------------------------
log "smoke test new build on :$TEST_PORT"
if ss -ltn | awk '{print $4}' | grep -qE "[:.]$TEST_PORT\$"; then
  log "port $TEST_PORT already in use — refusing to smoke-test against another app"; exit 1
fi
NEXT_DIST_DIR="$BUILD_DIR" NODE_ENV=production setsid npx next start -p "$TEST_PORT" > "$BACKUP_DIR/test-server.log" 2>&1 &
TEST_PID=$!   # session leader → its own process group
stop_test() { kill -- "-$TEST_PID" 2>/dev/null || true; }
trap stop_test EXIT
UP=0
for _ in $(seq 1 90); do
  kill -0 "$TEST_PID" 2>/dev/null || break
  curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$TEST_PORT/" && { UP=1; break; }
  sleep 1
done
[[ "$UP" == 1 ]] || { tail -20 "$BACKUP_DIR/test-server.log"; log "test server did not start — live site untouched"; exit 1; }
SMOKE_OK=1; smoke "$TEST_PORT" || SMOKE_OK=0
if [[ -n "${EXTRA_SMOKE:-}" ]]; then "$EXTRA_SMOKE" "$TEST_PORT" || SMOKE_OK=0; fi
stop_test; trap - EXIT; sleep 1
if [[ "$SMOKE_OK" != 1 ]]; then log "SMOKE TEST FAILED — live site untouched (build kept at $BUILD_DIR)"; exit 1; fi
if [[ "${NO_RELOAD:-0}" == 1 ]]; then log "NO_RELOAD=1 — build ready at $BUILD_DIR"; exit 0; fi

# --- 4. swap + reload --------------------------------------------------------
log "backing up live .next -> $BACKUP_DIR/next-live"
[[ -d "$BACKUP_DIR/next-live" ]] || cp -a .next "$BACKUP_DIR/next-live"
mv .next ".next-prev-safe-$STAMP" && mv "$BUILD_DIR" .next
pm2 reload "$PM2_NAME" --update-env >/dev/null
for _ in $(seq 1 60); do curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$LIVE_PORT/" && break; sleep 1; done

# --- 5. verify live, roll back on any 5xx -----------------------------------
if smoke "$LIVE_PORT"; then
  rm -rf ".next-prev-safe-$STAMP"   # identical copy kept in $BACKUP_DIR/next-live
  log "LIVE OK. Rollback: cd $APP && mv .next .next-failed-\$(date +%s) && cp -a $BACKUP_DIR/next-live .next && pm2 reload $PM2_NAME"
else
  log "LIVE 5xx — rolling back"
  mv .next ".next-failed-$STAMP" && mv ".next-prev-safe-$STAMP" .next
  pm2 reload "$PM2_NAME" --update-env >/dev/null
  sleep 8; smoke "$LIVE_PORT" || true
  exit 1
fi
