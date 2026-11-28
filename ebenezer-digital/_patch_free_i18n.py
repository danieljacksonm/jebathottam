from pathlib import Path

# --- FreeToolPage.tsx ---
p = Path("app/tools/_free/FreeToolPage.tsx")
t = p.read_text()
orig = t

old_crumbs = '''        <nav className="ft-crumbs" aria-label="Breadcrumb">
          <span>
            <Link href="/">Free tools</Link> / <Link href="/tools">All tools</Link> /{" "}
            <Link href={cm ? `/${cm.slug}` : "/tools"}>{cm?.label || tool.category}</Link>
          </span>
        </nav>'''
new_crumbs = '''        <nav className="ft-crumbs" aria-label={t("Breadcrumb")}>
          <span>
            <Link href={prefix || "/"}>{t("Free tools")}</Link> / <Link href={`${prefix}/tools`}>{t("All tools")}</Link> /{" "}
            <Link href={cm ? `${prefix}/${cm.slug}` : `${prefix}/tools`}>{cm ? t(cm.label) : t(tool.category)}</Link>
          </span>
        </nav>'''
t = t.replace(old_crumbs, new_crumbs)

old_badges = '''          <ul className="ft-badges">
            <li className="ft-badge">Free, no limits</li>
            <li className="ft-badge">Runs in your browser</li>
            <li className="ft-badge">No sign-up</li>
          </ul>'''
new_badges = '''          <ul className="ft-badges">
            <li className="ft-badge">{t("Free, no limits")}</li>
            <li className="ft-badge">{t("Runs in your browser")}</li>
            <li className="ft-badge">{t("No sign-up")}</li>
          </ul>'''
t = t.replace(old_badges, new_badges)

t = t.replace("<h2>Frequently asked questions</h2>", '<h2>{t("Frequently asked questions")}</h2>')

old_links = '''            <Link href="/tools" className="ft-btn">All {ALL_FREE_TOOLS.length} free tools</Link>{cm ? <> <Link href={`/${cm.slug}`} className="ft-btn">More {cm.label.toLowerCase()}</Link></> : null}'''
new_links = '''            <Link href={`${prefix}/tools`} className="ft-btn">{t("All {n} free tools", { n: ALL_FREE_TOOLS.length })}</Link>{cm ? <> <Link href={`${prefix}/${cm.slug}`} className="ft-btn">{t("More {label}", { label: t(cm.label).toLowerCase() })}</Link></> : null}'''
t = t.replace(old_links, new_links)

t = t.replace('name: cm?.label || "All tools"', 'name: cm ? t(cm.label) : t("All tools")')
t = t.replace('name: `How to use the ${name}`', 'name: t("How to use the {name}", { name })')

if t == orig:
    print("FreeToolPage: NO CHANGES matched")
else:
    p.write_text(t)
    print("FreeToolPage: patched", sum(1 for a,b in zip(orig,t) if a!=b), "char diffs approx")

# --- CategoryPage.tsx ---
p = Path("app/tools/_free/CategoryPage.tsx")
t = p.read_text()
orig = t

if 'const prefix = locale && locale !== "en"' not in t:
    t = t.replace(
        '  const { t, locale } = getNx();\n  const m = CATEGORY_META.find((x) => x.slug === slug)!;',
        '  const { t, locale } = getNx();\n  const prefix = locale && locale !== "en" ? `/${locale}` : "";\n  const m = CATEGORY_META.find((x) => x.slug === slug)!;',
    )

t = t.replace(
'''        { "@type": "ListItem", position: 1, name: "Free tools", item: netUrl("/") },
        { "@type": "ListItem", position: 2, name: "All tools", item: netUrl("/tools") },
        { "@type": "ListItem", position: 3, name: m.label, item: netUrl(`/${slug}`) },''',
'''        { "@type": "ListItem", position: 1, name: t("Free tools"), item: netUrl(prefix || "/") },
        { "@type": "ListItem", position: 2, name: t("All tools"), item: netUrl(`${prefix}/tools`) },
        { "@type": "ListItem", position: 3, name: t(m.label), item: netUrl(`${prefix}/${slug}`) },'''
)

t = t.replace(
'<nav className="ft-crumbs" aria-label="Breadcrumb"><span><Link href="/">Free tools</Link> / <Link href="/tools">All tools</Link> / {m.label}</span></nav>',
'<nav className="ft-crumbs" aria-label={t("Breadcrumb")}><span><Link href={prefix || "/"}>{t("Free tools")}</Link> / <Link href={`${prefix}/tools`}>{t("All tools")}</Link> / {t(m.label)}</span></nav>'
)

t = t.replace(
'''            <h1>{m.label === "SEO & web" ? "SEO & web tools" : m.label === "Language" ? "Language tools" : m.label}</h1>
            <p>{m.blurb} {items.length} tools, all free, all running in your browser.</p>''',
'''            <h1>{m.label === "SEO & web" ? t("SEO & web tools") : m.label === "Language" ? t("Language tools") : t(m.label)}</h1>
            <p>{t(m.blurb)} {t("{n} tools, all free, all running in your browser.", { n: items.length })}</p>'''
)

t = t.replace(
'''        <nav className="ft-sec ft-othercats" aria-label="Other categories">
          <h2>Other categories</h2>
          <ul>
            {CATEGORY_META.filter((x) => x.slug !== slug).map((x) => (
              <li key={x.slug}><Link href={`/${x.slug}`}><CategoryIcon category={x.category} size={16} />{x.label}</Link></li>
            ))}
          </ul>
        </nav>''',
'''        <nav className="ft-sec ft-othercats" aria-label={t("Other categories")}>
          <h2>{t("Other categories")}</h2>
          <ul>
            {CATEGORY_META.filter((x) => x.slug !== slug).map((x) => (
              <li key={x.slug}><Link href={`${prefix}/${x.slug}`}><CategoryIcon category={x.category} size={16} />{t(x.label)}</Link></li>
            ))}
          </ul>
        </nav>'''
)

t = t.replace(
'''      name: m.title,
      url: netUrl(`/${slug}`),
      mainEntity: { "@type": "ItemList", itemListElement: items.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: netUrl(`/tools/${t.slug}`), name: t.name })) },''',
'''      name: t(m.title),
      url: netUrl(`${prefix}/${slug}`),
      mainEntity: { "@type": "ItemList", itemListElement: items.map((tool, i) => ({ "@type": "ListItem", position: i + 1, url: netUrl(`${prefix}/tools/${tool.slug}`), name: t(tool.name) })) },'''
)

if t == orig:
    print("CategoryPage: NO CHANGES")
else:
    p.write_text(t)
    print("CategoryPage: patched")

# --- Directory.tsx ---
p = Path("app/tools/_free/Directory.tsx")
t = p.read_text()
orig = t
t = t.replace(
'''{!list.length && <p className="ft-empty">No tools match “{q}”. <button type="button" className="ft-btn sm" onClick={() => (setQ(""), setCat("All"))}>Clear search</button></p>}''',
'''{!list.length && <p className="ft-empty">{t("No tools match “{q}”.", { q })} <button type="button" className="ft-btn sm" onClick={() => (setQ(""), setCat("All"))}>{t("Clear search")}</button></p>}'''
)
# also try ascii quote variant
t = t.replace(
"""{!list.length && <p className=\"ft-empty\">No tools match \"{q}\". <button type=\"button\" className=\"ft-btn sm\" onClick={() => (setQ(\"\"), setCat(\"All\"))}>Clear search</button></p>}""",
'''{!list.length && <p className="ft-empty">{t("No tools match “{q}”.", { q })} <button type="button" className="ft-btn sm" onClick={() => (setQ(""), setCat("All"))}>{t("Clear search")}</button></p>}'''
)
if t == orig:
    # dump the empty line for debug
    for i,line in enumerate(orig.splitlines(),1):
        if "No tools match" in line or "Clear search" in line:
            print("Directory line", i, repr(line))
    print("Directory: NO CHANGES")
else:
    p.write_text(t)
    print("Directory: patched")
