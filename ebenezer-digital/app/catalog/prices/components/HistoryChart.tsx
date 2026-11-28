import { STORES, type HistoryPoint, type StoreId } from "@/lib/price-compare/types";
import { inr } from "@/lib/price-compare/data";

/** Tiny server-rendered SVG line chart (no client JS). */
export function HistoryChart({ points }: { points: HistoryPoint[] }) {
  if (points.length < 2) return <p className="pd-fine">Price history appears after a few checks (every ~6 hours).</p>;
  const W = 640, H = 200, P = { l: 56, r: 12, t: 12, b: 26 };
  const ts = points.map((p) => Date.parse(p.t));
  const t0 = Math.min(...ts), t1 = Math.max(...ts) || t0 + 1;
  const ps = points.map((p) => p.p);
  let lo = Math.min(...ps), hi = Math.max(...ps);
  if (hi === lo) { hi += Math.max(100, hi * 0.02); lo -= Math.max(100, lo * 0.02); }
  const x = (t: number) => P.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const by: Partial<Record<StoreId, HistoryPoint[]>> = {};
  for (const p of points) (by[p.s] ||= []).push(p);
  const fmtD = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return (
    <figure className="pz-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Price history by store">
        {[lo, (lo + hi) / 2, hi].map((v) => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
            <text x={P.l - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#64748b">{inr(Math.round(v))}</text>
          </g>
        ))}
        <text x={P.l} y={H - 6} fontSize="11" fill="#64748b">{fmtD(t0)}</text>
        <text x={W - P.r} y={H - 6} fontSize="11" fill="#64748b" textAnchor="end">{fmtD(t1)}</text>
        {(Object.keys(by) as StoreId[]).map((s) => {
          const arr = by[s]!.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
          const d = arr.map((p, i) => `${i ? "L" : "M"}${x(Date.parse(p.t)).toFixed(1)},${y(p.p).toFixed(1)}`).join(" ");
          return (
            <g key={s}>
              <path d={d} fill="none" stroke={STORES[s].color} strokeWidth="2.2" strokeLinejoin="round" />
              {arr.length < 40 ? arr.map((p) => <circle key={p.t} cx={x(Date.parse(p.t))} cy={y(p.p)} r="2.6" fill={STORES[s].color} />) : null}
            </g>
          );
        })}
      </svg>
      <figcaption className="pz-legend">
        {(Object.keys(by) as StoreId[]).map((s) => (
          <span key={s}><i style={{ background: STORES[s].color }} />{STORES[s].short}: low {inr(Math.min(...by[s]!.map((p) => p.p)))}</span>
        ))}
      </figcaption>
    </figure>
  );
}
