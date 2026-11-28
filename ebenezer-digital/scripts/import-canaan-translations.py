#!/usr/bin/env python3
"""Import /tmp/canaan-tr/{lang}.json into the Canaan ContentTranslation table (upsert).
Usage: python3 scripts/import-canaan-translations.py ml te kn ar fr de es"""
import json, sqlite3, sys, time, uuid, os
DB = "/home/dani/agntix-template/prisma/data/content.db"
c = sqlite3.connect(DB, timeout=60)
now = int(time.time() * 1000)
for lang in sys.argv[1:]:
    p = f"/tmp/canaan-tr/{lang}.json"
    if not os.path.exists(p):
        print(lang, "no file"); continue
    d = json.load(open(p))
    n = 0
    for key, v in d.items():
        entity, eid, field = key.split(":", 2)
        c.execute("""INSERT INTO ContentTranslation (id, entity, entityId, field, locale, value, provider, updatedAt)
                     VALUES (?,?,?,?,?,?,?,?)
                     ON CONFLICT(entity, entityId, field, locale) DO UPDATE SET value=excluded.value, provider=excluded.provider, updatedAt=excluded.updatedAt""",
                  ("c" + uuid.uuid4().hex[:24], entity, eid, field, lang, v["t"], v.get("by", ""), now))
        n += 1
    c.commit()
    print(lang, n)
