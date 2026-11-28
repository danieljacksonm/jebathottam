#!/usr/bin/env bash
# Old-URL / news-ownership assertions against a local port (Host headers). Usage: smoke-old-urls.sh PORT
set -uo pipefail
PORT="${1:-3000}"; FAIL=0
UA="Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
N=https://news.ebenezerdigital.info
check() { # host path expected_code [expected_location]
  local out code loc
  out=$(curl -s -o /dev/null -A "$UA" -w '%{http_code} %{redirect_url}' --max-time 60 -H "Host: $1" "http://127.0.0.1:$PORT$2")
  code=${out%% *}; loc=${out#* }
  local ok=1
  [[ "$code" == "$3" ]] || ok=0
  if [[ -n "${4:-}" && "$loc" != "$4" ]]; then
    # relative Location (e.g. permanentRedirect) → compare path only
    if [[ "${4:0:1}" == "/" && "$loc" == *://* ]]; then [[ "/${loc#*://*/}" == "$4" ]] || ok=0; else ok=0; fi
  fi
  printf '%-4s %s%s -> %s %s (want %s %s)\n' "$([[ $ok == 1 ]] && echo OK || echo FAIL)" "$1" "$2" "$code" "$loc" "$3" "${4:-}"
  [[ $ok == 1 ]] || FAIL=1
}
REAL=$(curl -s --max-time 30 "$N/api/news/sitemap/0" | grep -oE '<loc>[^<]+' | sed 's/<loc>//' | head -1)
REAL_PATH=${REAL#$N}; REAL_SLUG=${REAL_PATH##*/}
echo "real story: $REAL_PATH"
check ebenezerdigital.com /blog/news/www-bbc-co-uk-news-articles-cx2zyerv2lmo-at-medium-rss-at-campaign-rss 410
check ebenezerdigital.com /blog/news/games-2026-aug-27-resonance-a-plague-tale-legacy-review 410
check tools.ebenezerdigital.com /blog/news/www-nytimes-com-2026-08-23-climate-wheat-harvests-bread-prices-war-heat-html 410
check ebenezerdigital.com "/blog/news/$REAL_SLUG" 301 "$N$REAL_PATH"
check ebenezerdigital.store "/news/$REAL_SLUG" 301 "$N$REAL_PATH"
# archive legacySlug: one 301 to /{category}/{slug}, and that target must render 200
LEG_LOC=$(curl -s -o /dev/null -w '%{redirect_url}' --max-time 60 -H "Host: ebenezerdigital.com" "http://127.0.0.1:$PORT/blog/news/kenya-confirms-first-ebola-case-as-virus-surges-in-dr-congo-province")
LEG_PATH=${LEG_LOC#$N}
if [[ "$LEG_LOC" == "$N"/world/* ]]; then check news.ebenezerdigital.info "$LEG_PATH" 200; else echo "FAIL legacy slug -> '$LEG_LOC'"; FAIL=1; fi
check ebenezerdigital.com /ta/blog/news 301 "$N/ta"
check ebenezerdigital.com /news 301 "$N/"
check ebenezerdigital.info /blog/news 301 "$N/"
check products.ebenezerdigital.com /news/some-gone-story-2026-aug-01-x 410
check journal.ebenezerdigital.info /hi/news/some-gone-story-2026-aug-01-x 410
check ebenezerdigital.com /id/ai 301 https://ai.ebenezerdigital.com/id
check tools.ebenezerdigital.com /products/task-tracker 301 https://ebenezerdigital.store/task-tracker
check ebenezerdigital.com /work/p-done-jebathottam-site 308 /work/jebathottam-keelamudiman-jebathottam-ministry-website-carmel-too
check ebenezerdigital.com /work/jebathottam-keelamudiman-jebathottam-ministry-website-carmel-too 200
check news.ebenezerdigital.info /games-2026-aug-27-resonance-a-plague-tale-legacy-review 410
check news.ebenezerdigital.info /www-bbc-co-uk-news-articles-cx2zyerv2lmo-at-medium-rss-at-campaign-rss 410
check news.ebenezerdigital.info "/$REAL_SLUG" 301 "$N$REAL_PATH"
check news.ebenezerdigital.info "/blog/news/$REAL_SLUG" 301 "$N$REAL_PATH"
check news.ebenezerdigital.info "$REAL_PATH" 200
# slug containing "-in-" must not self-redirect (old loop bug). This story was later retitled, so it
# now makes ONE 308 hop to its new slug, which must render 200.
check news.ebenezerdigital.info /world/kenya-confirms-first-ebola-case-as-virus-surges-in-dr-congo-province 308 /world/kenya-confirms-first-ebola-case-and-says-patient-has-died
check news.ebenezerdigital.info /world/kenya-confirms-first-ebola-case-and-says-patient-has-died 200
check news.ebenezerdigital.info / 200
check news.ebenezerdigital.info /ta 200
check news.ebenezerdigital.info /hi 200
check news.ebenezerdigital.info /icon 200
check news.ebenezerdigital.info /blog/newsroom/about 301
check ebenezerdigital.info / 200
CATS='world|asia|europe|americas|africa|middle-east|india|technology|business|science|climate|sports'
for h in ebenezerdigital.info ebenezerdigital.com journal.ebenezerdigital.info tools.ebenezerdigital.com products.ebenezerdigital.com ebenezerdigital.store ai.ebenezerdigital.com; do
  c=$(curl -s --max-time 60 -H "Host: $h" "http://127.0.0.1:$PORT/" | grep -oE "news\.ebenezerdigital\.info/($CATS)/[a-z0-9-]+" | sort -u | wc -l)
  if [[ "$c" != 0 ]]; then echo "FAIL $h home lists $c news stories"; FAIL=1; else echo "OK   $h home lists 0 news stories (links to News home only)"; fi
done
# ~15 current stories from the News sitemap must render 200 on their canonical path (no self-redirect)
STORIES=$(curl -s --max-time 30 "$N/api/news/sitemap/0" | grep -oE '<loc>[^<]+' | sed 's/<loc>//' | awk 'NR%7==1' | head -15)
for u in $STORIES; do check news.ebenezerdigital.info "${u#$N}" 200; done
# non-news hosts: sitemap.xml (+ child sitemaps) must contain 0 news URLs
for h in ebenezerdigital.info ebenezerdigital.com journal.ebenezerdigital.info tools.ebenezerdigital.com products.ebenezerdigital.com ebenezerdigital.store ai.ebenezerdigital.com; do
  sm=$(curl -s --max-time 60 -H "Host: $h" "http://127.0.0.1:$PORT/sitemap.xml"); all="$sm"
  for c in $(echo "$sm" | tr -d '\n' | grep -oE '<sitemap>[[:space:]]*<loc>[^<]+' | sed 's/.*<loc>//'); do
    all="$all$(curl -s --max-time 60 -H "Host: $h" "http://127.0.0.1:$PORT/${c#*://*/}")"
  done
  n=$(echo "$all" | grep -oE '<loc>[^<]+' | grep -Eic 'news\.ebenezerdigital|/blog/news|/news/')
  t=$(echo "$all" | grep -oE '<loc>[^<]+' | wc -l)
  if [[ "$n" != 0 ]]; then echo "FAIL $h sitemap has $n news URLs"; FAIL=1; else echo "OK   $h sitemap: 0 news URLs ($t locs)"; fi
done

# ---- GSC fix (Oct 2026): .com hosts ------------------------------------------------------
canon() { # host path expected_canonical  (200 + <link rel=canonical>)
  local html c code
  code=$(curl -s -o /tmp/smoke-canon.html -A "$UA" -w '%{http_code}' --max-time 60 -H "Host: $1" "http://127.0.0.1:$PORT$2")
  c=$(grep -oE '<link rel="canonical" href="[^"]+' /tmp/smoke-canon.html | head -1 | sed 's/.*href="//')
  if [[ "$code" == 200 && "$c" == "$3" ]]; then echo "OK   canon $1$2 -> $c"; else echo "FAIL canon $1$2 -> $code '$c' (want 200 $3)"; FAIL=1; fi
}
noindex() { # host path : 200 + noindex (meta or X-Robots-Tag)
  local hdr code
  hdr=$(curl -s -D - -o /tmp/smoke-ni.html -A "$UA" --max-time 60 -H "Host: $1" "http://127.0.0.1:$PORT$2")
  code=$(echo "$hdr" | head -1 | awk '{print $2}')
  if [[ "$code" == 200 ]] && { echo "$hdr" | grep -qi '^x-robots-tag:.*noindex' || grep -q 'name="robots" content="noindex' /tmp/smoke-ni.html; }; then
    echo "OK   noindex $1$2"; else echo "FAIL noindex $1$2 -> $code"; FAIL=1; fi
}
P=https://products.ebenezerdigital.com
check products.ebenezerdigital.com /laptops/under-50000 200
check products.ebenezerdigital.com /laptops/under-100000 200
check products.ebenezerdigital.com /laptops/under-12345 404
canon products.ebenezerdigital.com /laptops "$P/laptops"
canon products.ebenezerdigital.com /ssd "$P/ssd"
canon products.ebenezerdigital.com /ta/laptops "$P/laptops"
canon products.ebenezerdigital.com /laptops/under-50000 "$P/laptops/under-50000"
canon products.ebenezerdigital.com /recommend "$P/recommend"
canon products.ebenezerdigital.com /guides "$P/guides"
noindex products.ebenezerdigital.com /compare
canon ai.ebenezerdigital.com / https://ai.ebenezerdigital.com
canon ai.ebenezerdigital.com /ta https://ai.ebenezerdigital.com
canon tools.ebenezerdigital.com / https://tools.ebenezerdigital.com
canon tools.ebenezerdigital.com /hi https://tools.ebenezerdigital.com
canon ebenezerdigital.com /ta/services https://ebenezerdigital.com/ta/services
check ebenezerdigital.com "/products/success?session_id=x" 301 "https://ebenezerdigital.store/success?session_id=x"
noindex ebenezerdigital.com /id/services
noindex ebenezerdigital.com /ml/contact
if curl -s --max-time 30 -H "Host: ebenezerdigital.com" "http://127.0.0.1:$PORT/robots.txt" | grep -q 'Disallow: /products/success'; then echo "FAIL robots still blocks /products/success"; FAIL=1; else echo "OK   robots does not block /products/success"; fi
# ---- GSC fix (Oct 2026): ebenezerdigital.net ---------------------------------------------
NET=https://ebenezerdigital.net
check ebenezerdigital.net / 200
check ebenezerdigital.net /tools/c/developer 301 "$NET/tools/developer"
check ebenezerdigital.net /tools/c/calculators 301 "$NET/tools/calculators"
canon ebenezerdigital.net /tools/developer "$NET/tools/developer"
canon ebenezerdigital.net /tools/regex-tester "$NET/tools/regex-tester"
canon ebenezerdigital.net /tools/text-cleaner "$NET/tools/text-cleaner"
noindex ebenezerdigital.net /te/tools/regex-tester
noindex ebenezerdigital.net /es/tools/text-cleaner
check ebenezerdigital.net /network/tools/regex-tester 200
check ebenezerdigital.com /network/tools/regex-tester 301 "$NET/tools/regex-tester"
check ebenezerdigital.info /network/tools/c/developer 301 "$NET/tools/developer"
check ebenezerdigital.com /network 301 "$NET/"
# ---- GSC fix (Oct 2026): ebenezerdigital.store ------------------------------------------
ST=https://ebenezerdigital.store
canon ebenezerdigital.store / "$ST"
canon ebenezerdigital.store /ta "$ST"
canon ebenezerdigital.store /category/website-templates "$ST/category/website-templates"
canon ebenezerdigital.store /category/software "$ST/category/software"
check ebenezerdigital.store /products/category/website-templates 301 "$ST/category/website-templates"
check ebenezerdigital.store /products/portfolio-website-template 301 "$ST/portfolio-website-template"
canon ebenezerdigital.store /portfolio-website-template "$ST/portfolio-website-template"
canon ebenezerdigital.store /freelancer-starter-bundle "$ST/freelancer-starter-bundle"
check ebenezerdigital.store /products/freelancer-starter-bundle 301 "$ST/freelancer-starter-bundle"
canon ebenezerdigital.store /ta/portfolio-website-template "$ST/portfolio-website-template"
canon ebenezerdigital.store /ta/category/website-templates "$ST/category/website-templates"
canon ebenezerdigital.store /hi/roadmap "$ST/roadmap"
noindex ebenezerdigital.store /zh/products/portfolio-website-template
noindex ebenezerdigital.store /te/products/category/website-templates
check ebenezerdigital.store "/blog/news/$REAL_SLUG" 301 "$N$REAL_PATH"
check ebenezerdigital.store /blog/news/games-2026-aug-27-resonance-a-plague-tale-legacy-review 410
check ebenezerdigital.store /hi/blog/news/www-bbc-co-uk-news-articles-cx2zyerv2lmo-at-medium-rss-at-campaign-rss 410
if curl -s -D - -o /dev/null --max-time 30 -H "Host: ebenezerdigital.store" "http://127.0.0.1:$PORT/downloads/packs/travel-agency-website-template/index.html" | grep -qi '^x-robots-tag:.*noindex'; then
  echo "OK   store /downloads/packs/* noindex header"; else echo "FAIL store /downloads/packs/* has no noindex header"; FAIL=1; fi
# ---- GSC fix (Oct 2026): ebenezerdigital.info / news ---------------------------------------
check news.ebenezerdigital.info "/ta/blog/news/$REAL_SLUG" 301 "$N/ta$REAL_PATH"
check news.ebenezerdigital.info "/hi/$REAL_SLUG" 301 "$N/hi$REAL_PATH"
check news.ebenezerdigital.info "/fr/blog/news/$REAL_SLUG" 301 "$N$REAL_PATH"
check news.ebenezerdigital.info /ta/blog/news/games-2026-aug-27-resonance-a-plague-tale-legacy-review 410
check news.ebenezerdigital.info /de/games-2026-aug-27-resonance-a-plague-tale-legacy-review 410
check news.ebenezerdigital.info "/ta$REAL_PATH" 200
check news.ebenezerdigital.info /ta/newsroom/about 200
check ebenezerdigital.info /blog/learn-electricity-stay-safe 301 https://journal.ebenezerdigital.info/learn-electricity-stay-safe
for h in news.ebenezerdigital.info ebenezerdigital.info journal.ebenezerdigital.info; do
  c=$(curl -s --max-time 60 -H "Host: $h" "http://127.0.0.1:$PORT/sitemap.xml" | grep -c '<loc>')
  if [[ "$c" -ge 1 ]]; then echo "OK   $h sitemap index has $c child sitemaps"; else echo "FAIL $h sitemap index empty"; FAIL=1; fi
done
# ---- SaaS links (Oct 2026): sign-in/up live on saas.ebenezerdigital.com --------------------
S=https://saas.ebenezerdigital.com
check ebenezerdigital.com /saas 301 "$S/"
check ebenezerdigital.com /saas/login 301 "$S/login"
check ebenezerdigital.com /saas/register 301 "$S/register"
check ebenezerdigital.com /saas/pricing 301 "$S/"
check ebenezerdigital.net /saas/login 301 "$S/login"
check ebenezerdigital.net /saas/register 301 "$S/register"
check ebenezerdigital.net /saas 200
if curl -s --max-time 30 -H "Host: ebenezerdigital.net" "http://127.0.0.1:$PORT/robots.txt" | grep -q '^Disallow: /saas/login'; then
  echo "FAIL robots.txt still blocks /saas/login (Google cannot see its 301)"; FAIL=1; else echo "OK   robots.txt does not block /saas/login"; fi
canon ebenezerdigital.net /saas "$S"
canon ebenezerdigital.net /saas/gst-billing https://ebenezerdigital.net/saas/gst-billing
canon ebenezerdigital.net /saas/shop-inventory https://ebenezerdigital.net/saas/shop-inventory
saas_html=$(curl -s -A "$UA" --max-time 30 -H "Host: ebenezerdigital.net" "http://127.0.0.1:$PORT/saas")
for want in "href=\"$S/register\"" "href=\"$S/login\""; do
  if grep -qF "$want" <<<"$saas_html"; then echo "OK   .net/saas links $want"; else echo "FAIL .net/saas missing $want"; FAIL=1; fi
done
if grep -qiE 'href="[^"]*/saas/login"|hreflang="(ta|hi)"' <<<"$saas_html"; then
  echo "FAIL .net/saas still links /saas/login or advertises ta/hi hreflang"; FAIL=1; else echo "OK   .net/saas no /saas/login links, no ta/hi hreflang"; fi
# every sitemap <loc> on the audited .com hosts: 200, self-canonical, indexable
for h in ebenezerdigital.com ai.ebenezerdigital.com tools.ebenezerdigital.com products.ebenezerdigital.com discover.ebenezerdigital.com ebenezerdigital.net ebenezerdigital.store; do
  idx=$(curl -s --max-time 60 -H "Host: $h" "http://127.0.0.1:$PORT/sitemap.xml"); locs=""
  for c in $(echo "$idx" | tr -d '\n' | grep -oE '<sitemap>[[:space:]]*<loc>[^<]+' | sed 's/.*<loc>//'); do
    cc=$(curl -s -o /tmp/smoke-child.xml -w '%{http_code}' --max-time 60 -H "Host: $h" "http://127.0.0.1:$PORT/${c#*://*/}")
    [[ "$cc" == 200 ]] || { echo "FAIL $h child sitemap $c -> $cc"; FAIL=1; }
    locs="$locs $(grep -oE '<loc>[^<]+' /tmp/smoke-child.xml | sed 's/<loc>//')"
  done
  n=0; bad=0
  for u in $locs; do
    n=$((n+1)); uh=${u#*://}; uh=${uh%%/*}; up="/${u#*://*/}"; [[ "$u" == *://*/* ]] || up=/
    code=$(curl -s -o /tmp/smoke-loc.html -A "$UA" -w '%{http_code}' --max-time 60 -H "Host: $uh" "http://127.0.0.1:$PORT$up")
    c=$(grep -oE '<link rel="canonical" href="[^"]+' /tmp/smoke-loc.html | head -1 | sed 's/.*href="//')
    if [[ "$code" != 200 || "${c%/}" != "${u%/}" ]] || grep -q 'name="robots" content="noindex' /tmp/smoke-loc.html; then
      echo "FAIL $h sitemap loc $u -> $code canon='$c'"; bad=$((bad+1)); FAIL=1
    fi
  done
  echo "$([[ $bad == 0 ]] && echo OK || echo FAIL)   $h sitemap: $n locs, $bad not canonical-200"
done
exit $FAIL
