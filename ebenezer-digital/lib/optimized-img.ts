/**
 * Route cover photos through the Next image optimizer (AVIF/WebP, resized) instead of
 * shipping 1–2 MB originals. Only for hosts allowed in next.config.js images.remotePatterns
 * and for local raster files; anything else is returned untouched.
 */
const HOSTS = new Set([
  "m.media-amazon.com", "images.unsplash.com", "media.guim.co.uk", "i.guim.co.uk", "ichef.bbci.co.uk",
  "www.thehindu.com", "th-i.thgim.com", "www.aljazeera.com", "static01.nyt.com", "media.npr.org",
  "c.ndtvimg.com", "images.indianexpress.com", "www.hindustantimes.com", "images.hindustantimes.com",
  "static.reuters.com", "cloudfront-us-east-2.images.arcpublishing.com", "upload.wikimedia.org",
]);
const WIDTHS = [384, 640, 828, 1200];

function optimizable(src: string): boolean {
  if (!src || /\.svg(\?|$)/i.test(src) || src.startsWith("data:")) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return !src.startsWith("/_next/");
  try {
    const u = new URL(src);
    return u.protocol === "https:" && HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

const opt = (src: string, w: number, q: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=${q}`;

export function optimizedImage(src: string, quality = 70): { src: string; srcSet?: string } {
  if (!optimizable(src)) return { src };
  return {
    src: opt(src, 1200, quality),
    srcSet: WIDTHS.map((w) => `${opt(src, w, quality)} ${w}w`).join(", "),
  };
}
