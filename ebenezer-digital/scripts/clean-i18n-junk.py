#!/usr/bin/env python3
"""Remove machine-translation quota/error junk from Ebenezer i18n JSON bundles.
Usage: clean_i18n.py [--apply] files...
Any top-level-section key whose value contains junk is dropped whole
(loaders then fall back to English for that key)."""
import json, re, sys
JUNK = re.compile(r"MYMEMORY|AVAILABLE FREE TRANSLATIONS|USAGELIMITS|QUERY LENGTH LIMIT|PLEASE USE POST|"
                  r"INVALID LANGUAGE PAIR|PLEASE SELECT TWO DISTINCT LANGUAGES|TOO MANY REQUESTS|"
                  r"QUOTA EXCEEDED|RATE LIMIT EXCEEDED|NO QUERY SPECIFIED|INVALID SOURCE LANGUAGE|"
                  r"INVALID TARGET LANGUAGE|TRANSLATED\.NET", re.I)
def has_junk(v):
    if isinstance(v, str): return bool(JUNK.search(v))
    if isinstance(v, list): return any(has_junk(x) for x in v)
    if isinstance(v, dict): return any(has_junk(x) for x in v.values())
    return False
def clean(data, stats):
    """Drop junk at unit level: for each top-level section (shell/home/studio/sections/
    services/journal), any key whose value contains junk is removed whole. Loaders shallow-merge
    sections over English and require complete service/journal entries, so partial objects
    would render undefined fields."""
    out = {}
    for sec, val in data.items():
        if isinstance(val, dict):
            kept = {}
            for k, x in val.items():
                if has_junk(x):
                    stats['units'] += 1
                    stats['strings'] += sum(1 for t in walk(x) if JUNK.search(t))
                    continue
                kept[k] = x
            out[sec] = kept
        elif has_junk(val):
            stats['units'] += 1; stats['strings'] += sum(1 for t in walk(val) if JUNK.search(t))
        else:
            out[sec] = val
    return out
def walk(v):
    if isinstance(v, str): yield v
    elif isinstance(v, list):
        for x in v: yield from walk(x)
    elif isinstance(v, dict):
        for x in v.values(): yield from walk(x)
apply = '--apply' in sys.argv
tot = {'files': 0, 'strings': 0, 'units': 0}
for f in [a for a in sys.argv[1:] if not a.startswith('--')]:
    raw = open(f, encoding='utf-8').read()
    data = json.loads(raw)
    if not has_junk(data): continue
    st = {'strings': 0, 'units': 0}
    new = clean(data, st)
    assert not has_junk(new)
    tot['files'] += 1; tot['strings'] += st['strings']; tot['units'] += st['units']
    kept = sum(1 for _ in walk(new)); 
    print(f"{f}: removed {st['strings']} junk strings ({st['units']} units dropped), kept {kept} strings")
    if apply:
        compact = not raw.lstrip().startswith('{\n')
        with open(f, 'w', encoding='utf-8') as fh:
            if compact: json.dump(new, fh, ensure_ascii=False, separators=(',', ':'))
            else: json.dump(new, fh, ensure_ascii=False, indent=2); fh.write('\n')
print('TOTAL', tot, 'applied' if apply else 'dry-run')
