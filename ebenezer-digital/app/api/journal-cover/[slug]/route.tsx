/**
 * Branded hero / OG image for journal-writer articles (1200×630 PNG).
 * No stock photos, no real people: brand mark + category accent + the article question.
 *   /api/journal-cover/<slug>
 */
import { ImageResponse } from "next/og";
import { getWriterJournalPost } from "@/lib/journal-writer-posts";

export const runtime = "nodejs";
export const revalidate = 86400;

const ACCENTS: Record<string, string> = {
  "AI Tools": "#A78BFA",
  "Electricity & Power": "#F59E0B",
  "Digital Payments": "#10B981",
  "Cyber Safety": "#F87171",
  "Phones & Internet": "#60A5FA",
  "Small Business Digital": "#2DD4BF",
};

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const slug = (params.slug || "").replace(/\.png$/, "");
  const post = await getWriterJournalPost(slug);
  const title = post?.title || "Ebenezer Journal";
  const category = post?.category || "Journal";
  const accent = ACCENTS[category] || "#10B981";
  const size = title.length > 70 ? 54 : title.length > 50 ? 62 : 70;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0A0A0B 0%, #10161d 55%, #1a2230 100%)",
          color: "#F3EFE6",
          position: "relative",
        }}
      >
        {/* decorative rings (abstract, no imagery of people) */}
        <div style={{ position: "absolute", right: -120, top: -120, width: 520, height: 520, borderRadius: 9999, border: `2px solid ${accent}55`, display: "flex" }} />
        <div style={{ position: "absolute", right: -40, top: -40, width: 360, height: 360, borderRadius: 9999, border: `2px solid ${accent}88`, display: "flex" }} />
        <div style={{ position: "absolute", right: 60, top: 60, width: 160, height: 160, borderRadius: 9999, background: `${accent}22`, display: "flex" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "#0A0A0B",
              border: "2px solid rgba(16,185,129,0.5)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 8,
              padding: "0 18px",
            }}
          >
            <div style={{ height: 4, width: 26, background: "#F3EFE6", borderRadius: 2, display: "flex" }} />
            <div style={{ height: 4, width: 17, background: "#F3EFE6", borderRadius: 2, display: "flex" }} />
            <div style={{ height: 4, width: 26, background: "#F3EFE6", borderRadius: 2, display: "flex" }} />
          </div>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, textTransform: "uppercase", color: "#cfd6dd" }}>
            Ebenezer Journal
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 980 }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 5, textTransform: "uppercase", color: accent }}>{category}</div>
          <div style={{ display: "flex", fontSize: size, lineHeight: 1.12, fontWeight: 700 }}>{title}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#9aa4ad" }}>
          <div style={{ display: "flex" }}>Simple, practical guides for India</div>
          <div style={{ display: "flex" }}>journal.ebenezerdigital.info</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" },
    }
  );
}
