"use client";

import { useCallback, useEffect, useState } from "react";

type PlatformRow = { platform: string; active: boolean; missing: string[]; disabled: boolean; slotsIst: string[] };
type Status = {
  meta: {
    appConfigured: boolean; connected: boolean; pageName: string | null; igUsername: string | null; instagramLinked: boolean;
    connectedAt: string | null; pendingPages: { id: string; name: string; igUsername: string | null }[];
  };
  redirectUri: string;
  killSwitch: boolean;
  draftsOnly?: boolean;
  platforms: PlatformRow[];
};
type Draft = {
  id: string; title: string; caption: string; url: string; image: string; platforms: string[];
  approved: boolean; approvedAt?: string; scheduledFor?: string; posted: Record<string, { id: string; at: string }>;
};

const ALL = ["facebook", "instagram", "linkedin"];

export default function SocialAdminPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [s, d] = await Promise.all([
      fetch("/api/admin/meta/status", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/social/drafts", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { drafts: [] })),
    ]);
    setStatus(s);
    setDrafts(d.drafts || []);
  }, []);

  useEffect(() => {
    load();
    const p = new URLSearchParams(window.location.search);
    const m = p.get("meta");
    if (m === "connected") setBanner({ kind: "ok", text: "Facebook connected. Instagram is linked automatically when it is connected to the Page." });
    else if (m === "choose_page") setBanner({ kind: "ok", text: "Choose which Facebook Page Ebenezer should post to." });
    else if (m === "error") setBanner({ kind: "err", text: p.get("msg") || "Facebook connection failed." });
    if (m) window.history.replaceState({}, "", "/admin/social");
  }, [load]);

  async function patch(id: string, body: Record<string, unknown>) {
    setBusy(id);
    const r = await fetch("/api/admin/social/drafts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setBanner({ kind: "err", text: j.error || "Could not save draft" });
    setDrafts((ds) => ds.map((d) => (d.id === id ? j.draft : d)));
  }

  async function selectPage(pageId: string) {
    const r = await fetch("/api/admin/meta/select", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId }) });
    const j = await r.json().catch(() => ({}));
    setBanner(r.ok ? { kind: "ok", text: `Connected ${j.pageName}${j.instagramLinked ? " + Instagram" : ""}.` } : { kind: "err", text: j.error || "Failed" });
    load();
  }

  async function disconnect() {
    if (!confirm("Disconnect Facebook & Instagram? Auto-posting to them stops until you connect again.")) return;
    await fetch("/api/admin/meta/disconnect", { method: "POST" });
    setBanner({ kind: "ok", text: "Facebook & Instagram disconnected." });
    load();
  }

  const m = status?.meta;
  return (
    <div className="space-y-8 text-slate-300">
      <div>
        <h1 className="text-2xl font-bold text-white">Social media</h1>
        <p className="text-sm text-slate-400 mt-1">
          Ebenezer Digital Services&apos; own social accounts. Posts go out from scripts/social-autopost.ts (cron every 30 min) at the IST slots below. Token values are never shown here.
        </p>
      </div>

      {banner && (
        <div className={`rounded-lg px-4 py-3 text-sm ${banner.kind === "ok" ? "bg-emerald-900/40 text-emerald-300" : "bg-red-900/40 text-red-300"}`}>{banner.text}</div>
      )}
      {status?.draftsOnly && <div className="rounded-lg px-4 py-3 text-sm bg-slate-800 text-slate-200">Drafts-only mode: only drafts you approve below are posted. Rotating auto content is off.</div>}
      {status?.killSwitch && <div className="rounded-lg px-4 py-3 text-sm bg-amber-900/40 text-amber-300">Kill switch is ON (SOCIAL_AUTOPOST_DISABLED=1): nothing will be posted.</div>}

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-lg font-semibold text-white">Facebook Page + Instagram</h2>
        {!m ? <p className="text-sm">Loading…</p> : !m.appConfigured ? (
          <div className="text-sm space-y-2">
            <p className="text-amber-300">Ebenezer&apos;s Meta app is not set up yet.</p>
            <p>Create a Meta app for Ebenezer Digital at developers.facebook.com (Business type, Facebook Login for Business), add this redirect URI, then put EBEN_META_APP_ID and EBEN_META_APP_SECRET in the server .env and restart:</p>
            <code className="block text-slate-400">{status?.redirectUri}</code>
          </div>
        ) : (
          <div className="text-sm space-y-3">
            {m.connected ? (
              <p>
                Connected to <span className="text-white font-medium">{m.pageName}</span>
                {m.instagramLinked ? <> and Instagram <span className="text-white font-medium">@{m.igUsername}</span></> : <span className="text-amber-300"> — no Instagram business account is linked to this Page yet</span>}
                {m.connectedAt ? <span className="text-slate-500"> · since {new Date(m.connectedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span> : null}
              </p>
            ) : <p>Not connected.</p>}
            {m.pendingPages.length > 0 && (
              <div className="space-y-2">
                <p>This Facebook account manages several Pages. Pick the Ebenezer Digital Services Page:</p>
                {m.pendingPages.map((p) => (
                  <button key={p.id} onClick={() => selectPage(p.id)} className="mr-2 rounded-lg bg-slate-800 px-3 py-2 text-white hover:bg-slate-700">
                    {p.name}{p.igUsername ? ` (+ @${p.igUsername})` : ""}
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-3">
              <a href="/api/admin/meta/connect" className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500">{m.connected ? "Reconnect Facebook" : "Connect Facebook"}</a>
              {m.connected && <button onClick={disconnect} className="rounded-lg bg-slate-800 px-4 py-2 text-white hover:bg-slate-700">Disconnect</button>}
            </div>
            <p className="text-xs text-slate-500">Redirect URI registered in the Meta app: <code>{status?.redirectUri}</code></p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-lg font-semibold text-white">Platforms</h2>
        <table className="mt-3 w-full text-sm"><tbody>
          {status?.platforms.map((p) => (
            <tr key={p.platform} className="border-b border-slate-800">
              <td className="py-2 pr-3 font-semibold text-white capitalize">{p.platform}</td>
              <td className="py-2 pr-3">{p.active ? <span className="text-emerald-400">active</span> : p.disabled ? <span className="text-amber-400">disabled</span> : <span className="text-slate-500">not connected (needs {p.missing.join(", ")})</span>}</td>
              <td className="py-2 text-slate-400">slots {p.slotsIst.join(", ")} IST</td>
            </tr>
          ))}
        </tbody></table>
        <p className="mt-2 text-xs text-slate-500">LinkedIn: set LINKEDIN_ACCESS_TOKEN and LINKEDIN_AUTHOR_URN (urn:li:organization:…) in .env. Company-page posting needs LinkedIn&apos;s Community Management API approval.</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Drafts ({drafts.length})</h2>
        <p className="text-sm text-slate-400">Drafts never post on their own. Tick the platforms, optionally pick a date, and press Approve. An approved draft goes out at that platform&apos;s first IST slot on or after its date, at most one draft per platform per day. Rotating auto content is off (drafts-only).</p>
        {drafts.map((d) => (
          <DraftCard key={d.id} d={d} busy={busy === d.id} onSave={(body) => patch(d.id, body)} />
        ))}
      </section>
    </div>
  );
}

function DraftCard({ d, busy, onSave }: { d: Draft; busy: boolean; onSave: (b: Record<string, unknown>) => void }) {
  const [caption, setCaption] = useState(d.caption);
  const [plats, setPlats] = useState<string[]>(d.platforms);
  const [date, setDate] = useState<string>(d.scheduledFor || "");
  const dirty = caption !== d.caption || plats.join() !== d.platforms.join() || date !== (d.scheduledFor || "");
  const postedTo = Object.keys(d.posted || {});
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 flex flex-col md:flex-row gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/social-media?f=${encodeURIComponent(d.image)}`} alt="" className="w-full md:w-64 rounded-lg object-cover" />
      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-white">{d.title}</h3>
          {d.approved ? <span className="rounded bg-emerald-900/60 px-2 py-0.5 text-xs text-emerald-300">approved</span> : <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">draft</span>}
          {postedTo.length > 0 && <span className="text-xs text-slate-400">posted to {postedTo.join(", ")}</span>}
        </div>
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={8} className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2 text-sm text-slate-200" />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          {ALL.map((p) => (
            <label key={p} className="flex items-center gap-1 capitalize">
              <input type="checkbox" checked={plats.includes(p)} onChange={(e) => setPlats(e.target.checked ? [...plats, p] : plats.filter((x) => x !== p))} />
              {p}
            </label>
          ))}
          <label className="flex items-center gap-1">Post on (IST)
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded bg-slate-950 border border-slate-800 px-2 py-1 text-slate-200" />
          </label>
          <button disabled={busy || !dirty} onClick={() => onSave({ caption, platforms: plats, scheduledFor: date || null })} className="rounded-lg bg-slate-800 px-3 py-1.5 text-white disabled:opacity-40">Save</button>
          {d.approved ? (
            <button disabled={busy} onClick={() => onSave({ approved: false })} className="rounded-lg bg-slate-800 px-3 py-1.5 text-white">Back to draft</button>
          ) : (
            <button disabled={busy || dirty || !plats.length} onClick={() => { if (confirm("Approve this post? It will be published " + (date ? "on " + date + " (IST) " : "") + "at the next scheduled slot on: " + plats.join(", "))) onSave({ approved: true }); }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white disabled:opacity-40">Approve</button>
          )}
        </div>
      </div>
    </div>
  );
}
