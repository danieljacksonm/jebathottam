#!/usr/bin/env bash
# Run the .net UI translation in budgeted slices under the shared AI locks, so only one AI job
# runs at a time and the news/catalog/amazon crons get a turn between slices.
#   scripts/run-network-ui-translate.sh [locales…]     (default: ta hi, then the other 19)
set -u
cd "$(dirname "$0")/.."
LOG=/tmp/network-ui-translate.log
SLICE_MIN=${SLICE_MIN:-20}
PAUSE_S=${PAUSE_S:-240}
MAX_SLICES=${MAX_SLICES:-40}
LOCALES=("$@")
[ ${#LOCALES[@]} -eq 0 ] && LOCALES=(ta hi te ml kn bn mr gu pa ur es fr ar de pt ru ja ko zh tr id)
exec 6>/tmp/network-ui-translate.lock
flock -n 6 || { echo "$(date -Is) another network-ui translate is running" >> "$LOG"; exit 0; }
remaining() {
  node -e '
    const fs=require("fs");const d="data/i18n/network-ui/";
    const en=JSON.parse(fs.readFileSync(d+"en.json","utf8"));const keys=new Set([...en.client,...en.server]);
    let n=0;for(const l of process.argv.slice(1)){let t={};try{t=JSON.parse(fs.readFileSync(d+l+".json","utf8"))}catch{}
      for(const k of keys) if(!t[k]) n++;}
    console.log(n);' "${LOCALES[@]}"
}
for ((s = 1; s <= MAX_SLICES; s++)); do
  before=$(remaining)
  [ "$before" = "0" ] && { echo "$(date -Is) all done" >> "$LOG"; break; }
  echo "$(date -Is) slice $s: waiting for AI locks (remaining=$before)" >> "$LOG"
  # Same order as the other AI crons: news → catalog → amazon.
  /usr/bin/flock -w 3000 /tmp/news-translate.lock \
    /usr/bin/flock -w 900 /tmp/catalog-guide-translate.lock \
    /usr/bin/flock -w 900 /tmp/amazon-digital-guide.lock \
    nice -n 10 npx tsx scripts/translate-network-ui.ts --budget-min="$SLICE_MIN" "${LOCALES[@]}" >> "$LOG" 2>&1
  after=$(remaining)
  echo "$(date -Is) slice $s finished (remaining=$after)" >> "$LOG"
  # Stop if a slice made no progress at all (providers down) — no point hammering them.
  [ "$after" = "$before" ] && { echo "$(date -Is) no progress; stopping" >> "$LOG"; break; }
  [ "$after" = "0" ] && break
  sleep "$PAUSE_S"
done
