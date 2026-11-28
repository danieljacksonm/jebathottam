#!/usr/bin/env bash
# User cron: fill missing news overlays every 15 minutes (serialized via flock).
set -euo pipefail
APP_DIR="${APP_DIR:-/home/dani/ebenezer-digital}"
LOG=/tmp/news-translate-cron.log
LOCK=/tmp/news-translate.lock
LINE="*/15 * * * * cd ${APP_DIR} && /usr/bin/flock -n ${LOCK} -c \"NEWS_AUTO_GAP_MS=1500 /usr/bin/npm run translate:news-missing -- --limit=15\" >> ${LOG} 2>&1"
TMP=$(mktemp)
crontab -l 2>/dev/null | grep -v "translate:news-missing" | grep -v "news-translate" > "$TMP" || true
echo "# ebenezer news auto-translate (chrome locales, cache→IndicTrans2→Groq, flock)" >> "$TMP"
echo "$LINE" >> "$TMP"
crontab "$TMP"
rm -f "$TMP"
echo "Installed:"
crontab -l | grep -A1 news-translate || crontab -l | grep translate
