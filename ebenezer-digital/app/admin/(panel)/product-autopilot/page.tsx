import { listPromoQueue, listSuggestions, listBestPages } from "@/lib/catalog/autopilot";
import { PLATFORMS, SCHEDULE_IST, platformState, killSwitch, readQueue, readLog } from "@/lib/social/config";
import { creatorsApiConfigured } from "@/lib/amazon/creators-api";

export const dynamic = "force-dynamic";

/** Review screen for the product autopilot. Read-only: nothing here posts to social accounts. */
export default function ProductAutopilotAdmin() {
  const sugg = listSuggestions().filter((s) => s.status === "pending").reverse();
  const promo = listPromoQueue();
  const best = listBestPages();
  return (
    <div className="space-y-10 text-slate-200">
      <div>
        <h1 className="text-2xl font-bold text-white">Product autopilot</h1>
        <p className="mt-1 text-sm text-slate-400">
          Mode: {creatorsApiConfigured() ? "Amazon Creators API — products are added automatically" : "Review queue — add AMAZON_CREATORS_* keys to .env to auto-add products"}. Cron: every 6h (scripts/product-autopilot.ts).
        </p>
      </div>
      <section>
        <h2 className="text-lg font-semibold text-white">Suggestions waiting for review ({sugg.length})</h2>
        <p className="text-xs text-slate-400">Open the Amazon search, find the exact listing, copy ASIN + image URL from SiteStripe, then on the VPS run:<br />
          <code>npx tsx scripts/product-autopilot.ts --approve=&lt;id&gt; --asin=B0XXXXXXXX --image=https://m.media-amazon.com/images/I/….jpg</code> (or <code>--reject=&lt;id&gt;</code>)</p>
        <table className="mt-3 w-full text-sm"><tbody>
          {sugg.map((s) => (
            <tr key={s.id} className="border-b border-slate-800 align-top">
              <td className="py-2 pr-3 font-mono text-xs text-slate-400">{s.id}</td>
              <td className="py-2 pr-3"><b className="text-white">{s.name}</b><div className="text-slate-400">{s.why}</div></td>
              <td className="py-2 pr-3">{s.categoryId}{s.band ? ` · ${s.band}` : ""}</td>
              <td className="py-2"><a className="text-sky-400 underline" href={s.searchUrl} target="_blank" rel="sponsored nofollow noopener">Amazon search</a></td>
            </tr>
          ))}
        </tbody></table>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-white">Promo queue ({promo.length})</h2>
        <p className="text-xs text-slate-400">Files in data/promo-queue. Active social platforms pick these up via scripts/social-autopost.ts (see Social autopost below).</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {promo.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-800 p-4">
              {p.image ? <img src={`/api/admin/promo-image?f=${encodeURIComponent(p.image)}`} alt="" className="mb-3 w-48 rounded" /> : null}
              <a className="text-sky-400 underline text-sm" href={p.url} target="_blank" rel="noopener">{p.url}</a>
              {p.captions.map((c) => (
                <div key={c.platform} className="mt-2"><div className="text-xs uppercase text-slate-500">{c.platform}</div><pre className="whitespace-pre-wrap text-sm">{c.text}</pre></div>
              ))}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-white">Best-under pages ({best.length})</h2>
        <ul className="mt-2 text-sm">{best.map((b) => <li key={b.slug}><a className="text-sky-400 underline" href={`https://products.ebenezerdigital.com/best/${b.slug}`} target="_blank" rel="noopener">{b.title}</a></li>)}</ul>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-white">Social autopost</h2>
        <p className="text-xs text-slate-400">scripts/social-autopost.ts (cron every 30 min, IST slots). {killSwitch() ? "KILL SWITCH ON (SOCIAL_AUTOPOST_DISABLED=1) — nothing is posted." : "Kill switch off."} Token values are never shown.</p>
        <table className="mt-3 w-full text-sm"><tbody>
          {PLATFORMS.map((p) => { const st = platformState(p); return (
            <tr key={p} className="border-b border-slate-800"><td className="py-1 pr-3 font-semibold text-white">{p}</td>
              <td className="py-1 pr-3">{st.active ? <span className="text-emerald-400">active</span> : st.disabled ? <span className="text-amber-400">disabled</span> : <span className="text-slate-500">inactive — missing {st.missing.join(", ")}</span>}</td>
              <td className="py-1 text-slate-400">{SCHEDULE_IST[p].join(", ")} IST</td></tr>); })}
        </tbody></table>
        {(["queued", "posted", "failed"] as const).map((s) => { const items = readQueue().filter((q) => q.status === s).reverse().slice(0, 30); return (
          <div key={s} className="mt-4"><h3 className="font-semibold text-white">{s} ({items.length})</h3>
            <ul className="text-sm">{items.map((q) => <li key={q.id} className="border-b border-slate-800 py-1"><span className="text-xs uppercase text-slate-500">{q.platform}</span> · {q.postedAt || q.createdAt} · <a className="text-sky-400 underline" href={q.url} target="_blank" rel="noopener">{q.title}</a>{q.error ? <div className="text-xs text-rose-400">{q.error}</div> : null}<pre className="whitespace-pre-wrap text-xs text-slate-400">{q.caption}</pre></li>)}</ul></div>); })}
        <h3 className="mt-4 font-semibold text-white">Recent log warnings/errors</h3>
        <ul className="text-xs text-slate-400">{readLog(300).filter((l) => l.level !== "info").reverse().slice(0, 25).map((l, i) => <li key={i}>{l.ts} {l.level} {l.event} {l.platform || ""} {l.msg || ""}</li>)}</ul>
      </section>
    </div>
  );
}
