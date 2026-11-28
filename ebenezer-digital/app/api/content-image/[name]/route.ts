/** Serves locally stored article cover images: /api/content-image/<key>.webp (see lib/content-quality/unique-images.ts). */
import fs from "fs";
import path from "path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { name: string } }) {
  const name = String(params.name || "");
  if (!/^[a-z0-9-]{1,90}\.webp$/.test(name)) return new Response("Not found", { status: 404 });
  const file = path.join(process.cwd(), "data", "content-images", name);
  try {
    const buf = await fs.promises.readFile(file);
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800", "Content-Length": String(buf.length) },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
