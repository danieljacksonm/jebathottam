#!/usr/bin/env bash
# Journal article/sitemap assertions against a local port (Host header). Usage: smoke-journal.sh PORT
# Also runs scripts/smoke-old-urls.sh so safe-reload keeps the old-URL checks.
set -uo pipefail
PORT="${1:-3000}"; FAIL=0
J=journal.ebenezerdigital.info
DIR="$(cd "$(dirname "$0")" && pwd)"
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 60 -H "Host: $J" "http://127.0.0.1:$PORT$1"; }
want() { local c; c=$(code "$1"); printf '%-4s journal%s -> %s (want %s)\n' "$([[ $c == "$2" ]] && echo OK || echo FAIL)" "$1" "$c" "$2"; [[ $c == "$2" ]] || FAIL=1; }
want / 200
want /ta 200
want /why-small-business-needs-website 200
want /ta/why-small-business-needs-website 200
want /hi/why-small-business-needs-website 200
want /sitemap.xml 200
want /sitemaps/0 200
want /sitemaps/locale/ta 200
want /sitemaps/locale/hi 200
want /api/blog/why-small-business-needs-website 200
# article body must be in the server HTML now (not only after client fetch)
if curl -s --max-time 60 -H "Host: $J" "http://127.0.0.1:$PORT/why-small-business-needs-website" | grep -q 'Loading story'; then
  echo "FAIL article HTML still shows 'Loading story'"; FAIL=1
else echo "OK   article body server-rendered"; fi
# writer articles (if any) must render 200 and be in the sitemap
for s in $(curl -s --max-time 60 -H "Host: $J" "http://127.0.0.1:$PORT/sitemaps/0" | grep -oE '<loc>[^<]+' | sed "s#<loc>https://$J/##" | grep -vE '^(privacy|terms|sitemap|<loc>.*)$' | head -5); do
  want "/$s" 200
done
if [[ -x "$DIR/smoke-old-urls.sh" ]]; then "$DIR/smoke-old-urls.sh" "$PORT" || FAIL=1; fi
exit $FAIL
