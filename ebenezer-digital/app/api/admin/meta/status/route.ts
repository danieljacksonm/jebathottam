import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { hydrateMetaFromStore, metaPublicStatus, publicBase } from "@/lib/social/meta-tokens";
import { platformState, killSwitch, SCHEDULE_IST } from "@/lib/social/config";

export const dynamic = "force-dynamic";

/** Connection status for /admin/social. Never returns token values. */
export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.error) return auth.error;
  hydrateMetaFromStore();
  const draftsOnly = !(process.env.SOCIAL_AUTO_CONTENT === "1" && process.env.SOCIAL_DRAFTS_ONLY !== "1");
  const draftSlots = (process.env.SOCIAL_DRAFT_SLOTS_IST || "10:30").split(",").map((x) => x.trim()).filter(Boolean);
  const platforms = (["facebook", "instagram", "linkedin"] as const).map((p) => ({ platform: p, ...platformState(p), slotsIst: draftsOnly ? draftSlots : SCHEDULE_IST[p] }));
  return NextResponse.json({
    meta: metaPublicStatus(),
    redirectUri: `${publicBase(request.headers)}/api/admin/meta/callback`,
    killSwitch: killSwitch(),
    draftsOnly,
    platforms,
  }, { headers: { "Cache-Control": "no-store" } });
}
