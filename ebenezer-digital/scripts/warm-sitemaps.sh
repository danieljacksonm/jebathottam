#!/usr/bin/env bash
# Keep every sitemap's disk cache fresh (lib/sitemap-disk-cache.ts) so Googlebot always gets a
# cached copy in milliseconds. Requests go to the local app only; cheap when nothing is stale.
# Cron: */10 * * * *  scripts/warm-sitemaps.sh >> /tmp/warm-sitemaps.log 2>&1
set -u
PORT="${PORT:-3000}"
HOSTS=(ebenezerdigital.com ebenezerdigital.info news.ebenezerdigital.info journal.ebenezerdigital.info
  tools.ebenezerdigital.com discover.ebenezerdigital.com ai.ebenezerdigital.com products.ebenezerdigital.com
  ebenezerdigital.store ebenezerdigital.net)
exec 9>/tmp/warm-sitemaps.lock
flock -n 9 || exit 0
slow=0; n=0
for h in "${HOSTS[@]}"; do
  idx=$(curl -s --max-time 120 -H "Host: $h" -H "X-Forwarded-Proto: https" "http://127.0.0.1:$PORT/sitemap.xml") || continue
  paths=$(printf '%s' "$idx" | grep -oE '<loc>[^<]+</loc>' | sed -E 's#</?loc>##g; s#^https?://[^/]+##')
  queue=($paths)
  i=0
  while (( i < ${#queue[@]} )); do
    p=${queue[$i]}; i=$((i+1))
    out=$(curl -s -o /tmp/warm-sitemap.body --max-time 120 -w '%{http_code} %{time_total}' -H "Host: $h" -H "X-Forwarded-Proto: https" "http://127.0.0.1:$PORT$p")
    # Nested index (e.g. /api/news/sitemap with >1000 stories): warm its children too.
    if grep -q '<sitemapindex' /tmp/warm-sitemap.body 2>/dev/null; then
      queue+=($(grep -oE '<loc>[^<]+</loc>' /tmp/warm-sitemap.body | sed -E 's#</?loc>##g; s#^https?://[^/]+##'))
    fi
    n=$((n+1))
    t=${out#* }; code=${out%% *}
    if [[ "$code" != 200 ]] || awk "BEGIN{exit !($t > 2)}"; then slow=$((slow+1)); echo "$(date -u +%FT%TZ) $h$p -> $out"; fi
    sleep 0.3
  done
done
echo "$(date -u +%FT%TZ) warmed $n child sitemaps, $slow slow/non-200"
