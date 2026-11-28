/**
 * Brand card + optional vertical Shorts/Reels video for social autopost.
 * Colours: black #0A0A0B, cream #F3EFE6, green #10B981. Mark: public/brand/eben-mark.svg.
 */
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { MEDIA_DIR, VIDEO_DIR, SOCIAL_BRAND } from "./config";

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

function wrap(s: string, n: number, maxLines = 5) {
  const out: string[] = [];
  let line = "";
  for (const w of s.split(/\s+/)) {
    if ((line + " " + w).trim().length > n) {
      out.push(line.trim());
      line = w;
    } else line += " " + w;
  }
  if (line.trim()) out.push(line.trim());
  return out.slice(0, maxLines);
}

function findFfmpeg(): string {
  const candidates = [
    process.env.FFMPEG_PATH,
    path.join(process.env.HOME || "/home/dani", "bin", "ffmpeg"),
    "/usr/bin/ffmpeg",
    "ffmpeg",
  ].filter(Boolean) as string[];
  for (const c of candidates) {
    if (c === "ffmpeg") return c;
    if (fs.existsSync(c)) return c;
  }
  return "ffmpeg";
}

export type CardInput = {
  title: string;
  url: string;
  cardLabel: string;
  affiliate: boolean;
  kind: string;
  imageUrl?: string;
  imageFile?: string;
};

/** 1080×1080 square brand card (JPEG). Uses product/site image when available; else branded SVG with mark. */
export async function makeSquareCard(c: CardInput, id: string, log?: (msg: string) => void): Promise<string> {
  const sharp = (await import("sharp")).default;
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const file = path.join(MEDIA_DIR, `${id}.jpg`);
  if (fs.existsSync(file)) return file;

  try {
    let buf: Buffer | undefined;
    if (c.imageUrl) {
      const r = await fetch(c.imageUrl, {
        headers: { "User-Agent": "EbenezerSocialBot/1.0 (+https://ebenezerdigital.com)" },
        signal: AbortSignal.timeout(20000),
      });
      if (r.ok) buf = Buffer.from(await r.arrayBuffer());
    } else if (c.imageFile && fs.existsSync(c.imageFile) && c.kind !== "tool" && c.kind !== "brand") {
      buf = fs.readFileSync(c.imageFile);
    }
    if (buf) {
      await sharp(buf).resize(1080, 1080, { fit: "cover" }).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toFile(file);
      return file;
    }
  } catch (e) {
    log?.(`image-source-failed: ${(e as Error).message}`);
  }

  const lines = wrap(c.title, 22);
  const host = (() => {
    try {
      return new URL(c.url).hostname.replace(/^www\./, "");
    } catch {
      return "ebenezerdigital.com";
    }
  })();
  const aff = c.affiliate ? "  ·  affiliate link" : "";

  // Render brand mark to PNG overlay
  let markPng: Buffer | undefined;
  try {
    if (fs.existsSync(SOCIAL_BRAND.markSvg)) {
      markPng = await sharp(SOCIAL_BRAND.markSvg).resize(96, 96).png().toBuffer();
    }
  } catch {
    /* mark optional */
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080">
  <rect width="1080" height="1080" fill="${SOCIAL_BRAND.black}"/>
  <rect x="40" y="40" width="1000" height="1000" rx="28" fill="none" stroke="${SOCIAL_BRAND.green}" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="980" cy="120" r="8" fill="${SOCIAL_BRAND.green}"/>
  <text x="160" y="130" fill="${SOCIAL_BRAND.green}" font-family="DejaVu Sans, Arial, sans-serif" font-size="32" font-weight="bold" letter-spacing="2">${esc(c.cardLabel)}</text>
  ${lines
    .map(
      (l, i) =>
        `<text x="80" y="${280 + i * 78}" fill="${SOCIAL_BRAND.cream}" font-family="DejaVu Sans, Arial, sans-serif" font-size="58" font-weight="bold">${esc(l)}</text>`,
    )
    .join("")}
  <rect x="80" y="920" width="120" height="4" fill="${SOCIAL_BRAND.green}"/>
  <text x="80" y="980" fill="${SOCIAL_BRAND.cream}" fill-opacity="0.75" font-family="DejaVu Sans, Arial, sans-serif" font-size="30">${esc(host)}${esc(aff)}</text>
  <text x="80" y="1025" fill="${SOCIAL_BRAND.cream}" fill-opacity="0.45" font-family="DejaVu Sans, Arial, sans-serif" font-size="22">Ebenezer Digital</text>
</svg>`;

  const composites: { input: Buffer; left: number; top: number }[] = [];
  if (markPng) composites.push({ input: markPng, left: 56, top: 72 });

  const shot = c.imageFile && fs.existsSync(c.imageFile) && (c.kind === "tool" || c.kind === "brand") ? c.imageFile : undefined;
  if (shot) {
    composites.push({
      input: await sharp(shot).resize(920, 380, { fit: "cover", position: "top" }).png().toBuffer(),
      left: 80,
      top: 580,
    });
  }

  await sharp(Buffer.from(svg)).composite(composites).jpeg({ quality: 90 }).toFile(file);
  return file;
}

/** 1080×1920 vertical brand card (JPEG) for Reels / Shorts frames. */
export async function makeVerticalCard(c: CardInput, id: string): Promise<string> {
  const sharp = (await import("sharp")).default;
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const file = path.join(MEDIA_DIR, `${id}-vert.jpg`);
  if (fs.existsSync(file)) return file;

  const lines = wrap(c.title, 18, 7);
  const host = (() => {
    try {
      return new URL(c.url).hostname.replace(/^www\./, "");
    } catch {
      return "ebenezerdigital.com";
    }
  })();
  const aff = c.affiliate ? "affiliate link" : "";

  let markPng: Buffer | undefined;
  try {
    if (fs.existsSync(SOCIAL_BRAND.markSvg)) {
      markPng = await sharp(SOCIAL_BRAND.markSvg).resize(120, 120).png().toBuffer();
    }
  } catch {
    /* optional */
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">
  <rect width="1080" height="1920" fill="${SOCIAL_BRAND.black}"/>
  <rect x="48" y="48" width="984" height="1824" rx="32" fill="none" stroke="${SOCIAL_BRAND.green}" stroke-opacity="0.35" stroke-width="2"/>
  <text x="200" y="200" fill="${SOCIAL_BRAND.green}" font-family="DejaVu Sans, Arial, sans-serif" font-size="36" font-weight="bold" letter-spacing="3">${esc(c.cardLabel)}</text>
  ${lines
    .map(
      (l, i) =>
        `<text x="90" y="${520 + i * 86}" fill="${SOCIAL_BRAND.cream}" font-family="DejaVu Sans, Arial, sans-serif" font-size="64" font-weight="bold">${esc(l)}</text>`,
    )
    .join("")}
  <rect x="90" y="1480" width="160" height="5" fill="${SOCIAL_BRAND.green}"/>
  <text x="90" y="1560" fill="${SOCIAL_BRAND.cream}" fill-opacity="0.8" font-family="DejaVu Sans, Arial, sans-serif" font-size="34">${esc(host)}</text>
  ${aff ? `<text x="90" y="1615" fill="${SOCIAL_BRAND.green}" font-family="DejaVu Sans, Arial, sans-serif" font-size="28">${esc(aff)}</text>` : ""}
  <text x="90" y="1780" fill="${SOCIAL_BRAND.cream}" fill-opacity="0.5" font-family="DejaVu Sans, Arial, sans-serif" font-size="28">@ebenezerdigital_official</text>
  <text x="90" y="1830" fill="${SOCIAL_BRAND.cream}" fill-opacity="0.35" font-family="DejaVu Sans, Arial, sans-serif" font-size="24">Ebenezer Digital · Madurai</text>
</svg>`;

  const composites: { input: Buffer; left: number; top: number }[] = [];
  if (markPng) composites.push({ input: markPng, left: 70, top: 130 });
  await sharp(Buffer.from(svg)).composite(composites).jpeg({ quality: 90 }).toFile(file);
  return file;
}

/**
 * Turn a vertical JPEG into an 8–12s H.264 Shorts/Reels MP4 (no audio).
 * Uses ~/bin/ffmpeg when present. Returns undefined if ffmpeg fails.
 */
export function makeShortsVideo(verticalJpg: string, id: string, seconds = 9): string | undefined {
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const out = path.join(VIDEO_DIR, `${id}.mp4`);
  if (fs.existsSync(out) && fs.statSync(out).size > 1000) return out;
  const ff = findFfmpeg();
  // Gentle zoom so a still card feels like a Short
  const vf = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='min(1.08,1+0.001*on)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${seconds * 30}:s=1080x1920:fps=30`;
  const r = spawnSync(
    ff,
    [
      "-y",
      "-loop",
      "1",
      "-i",
      verticalJpg,
      "-t",
      String(seconds),
      "-vf",
      vf,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      out,
    ],
    { encoding: "utf8", timeout: 120000 },
  );
  if (r.status !== 0 || !fs.existsSync(out)) {
    // Fallback: plain still (no zoompan) — more compatible
    const r2 = spawnSync(
      ff,
      [
        "-y",
        "-loop",
        "1",
        "-i",
        verticalJpg,
        "-t",
        String(seconds),
        "-vf",
        "scale=1080:1920,format=yuv420p",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        out,
      ],
      { encoding: "utf8", timeout: 120000 },
    );
    if (r2.status !== 0 || !fs.existsSync(out)) return undefined;
  }
  return out;
}
