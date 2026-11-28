import { appendFile } from "fs";
import path from "path";

/** Append one line per outbound /go/ click to data/go-clicks.log (JSONL) so clicks per page can be counted. Never throws. */
export function logGoClick(req: Request, kind: string, id: string, store?: string) {
  try {
    const ua = req.headers.get("user-agent") || "";
    if (/bot|crawl|spider|preview|curl|wget/i.test(ua)) return;
    let page = "";
    try { const r = req.headers.get("referer"); page = r ? new URL(r).host + new URL(r).pathname : ""; } catch {}
    const line = JSON.stringify({ t: new Date().toISOString(), kind, id, store, page }) + "\n";
    appendFile(path.join(process.cwd(), "data", "go-clicks.log"), line, () => {});
  } catch {}
}
