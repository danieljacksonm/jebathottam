#!/usr/bin/env bash
# .net (Ebenezer Digital Network) smoke: every tool page, locale pages, switcher, SEO headers.
# Usage: scripts/smoke-net.sh PORT   (Host-header requests against a local port)
set -uo pipefail
PORT="${1:-3000}"; FAIL=0; H=ebenezerdigital.net
cd "$(dirname "$0")/.."
get() { curl -s --max-time 60 -H "Host: $H" "http://127.0.0.1:$PORT$1"; }
code() { curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 60 -H "Host: ${2:-$H}" "http://127.0.0.1:$PORT$1"; }
ok() { echo "OK   $*"; }
bad() { echo "FAIL $*"; FAIL=1; }
want() { local c; c=$(code "$1" "${3:-}"); [[ "${c%% *}" == "$2" ]] && ok "$1 $c" || bad "$1 -> $c (want $2)"; }
SLUGS=$(node -e 'const s=require("fs").readFileSync("lib/network/registry.ts","utf8");const m=[...s.matchAll(/^\s+slug: "([a-z0-9-]+)",/gm)].map(x=>x[1]);console.log(m.join(" "))')
n=0; for s in $SLUGS; do c=$(code "/tools/$s"); [[ "${c%% *}" == 200 ]] || bad "/tools/$s -> $c"; n=$((n+1)); done; echo "tool pages checked: $n"
for p in / /tools /guides /finder /developers /resources /about /contact /privacy /terms /affiliate-disclosure /tools/seo /tools/developer; do want "$p" 200; done
for l in ta hi mr ja ar; do want "/$l" 200; want "/$l/tools" 200; want "/$l/tools/json-formatter" 200; done
want /tools/c/seo 301
want /network 301 ebenezerdigital.com
html=$(get /ta/tools/qr-code-generator)
grep -q 'lang="ta"' <<<"$html" && ok "ta lang attr" || bad "ta page missing lang=ta"
grep -q 'href="/ta/tools' <<<"$html" && ok "ta links keep locale" || bad "ta links missing /ta prefix"
grep -qi 'language' <<<"$html" && ok "switcher present" || bad "switcher missing"
grep -q 'noindex' <<<"$(get /ja/tools)" && ok "ja noindex" || bad "ja missing noindex"
grep -q 'noindex' <<<"$(get /ta/tools)" && bad "ta should be indexable" || ok "ta indexable"
grep -q 'rel="canonical" href="https://ebenezerdigital.net/hi/tools"' <<<"$(get /hi/tools)" && ok "hi canonical" || bad "hi canonical"
exit $FAIL
