/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Optional separate build dir: NEXT_DIST_DIR=.next-build-xxx npm run build
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // Exclude yegova-saas (NestJS app) from Next.js compilation
  webpack(config, { isServer, webpack }) {
    if (process.env.LOW_MEM_BUILD === "1") {
      config.cache = false;
      config.parallelism = 1;
    }
    if (!isServer) {
      // Keep the all-locale page-ui.json out of browser JS; layout inlines the active locale.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /data[\\/]i18n[\\/]page-ui\.json$/,
          require("path").resolve(__dirname, "lib/i18n/page-ui-client.ts")
        )
      );
      // Same for the per-locale host-page packs (English stays bundled as the fallback).
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/data[\\/]i18n[\\/]host-pages[\\/][a-z]{2}\.json$/, (res) => {
          const m = /([a-z]{2})\.json$/.exec(res.request || "");
          if (!m || m[1] === "en") return;
          res.request = require("path").resolve(__dirname, "lib/i18n/host-pages-client.ts") + "?" + m[1];
        })
      );
    }
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ["**/node_modules/**", "**/yegova-saas/**"],
    };
    return config;
  },
  async headers() {
    return [
      {
        source: "/_next/static/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      // Static assets — one source per extension (Next path-to-regexp rejects non-capturing groups here).
      ...["woff2", "webp", "avif", "png", "jpg", "jpeg", "svg", "ico"].map((ext) => ({
        source: `/:path*.${ext}`,
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      })),
      {
        // GSC: template demo packs (/downloads/packs/*/index.html …) duplicate the store product
        // pages — keep them downloadable but out of the index.
        source: "/downloads/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Do not attach security headers to static chunks — avoids MIME/nosniff issues with CSS/JS
        source:
          "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|.*\\.(?:css|js|map|woff2?|png|jpg|jpeg|gif|webp|svg|ico)).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "media.guim.co.uk", pathname: "/**" },
      { protocol: "https", hostname: "i.guim.co.uk", pathname: "/**" },
      { protocol: "https", hostname: "ichef.bbci.co.uk", pathname: "/**" },
      { protocol: "https", hostname: "www.thehindu.com", pathname: "/**" },
      { protocol: "https", hostname: "th-i.thgim.com", pathname: "/**" },
      { protocol: "https", hostname: "www.aljazeera.com", pathname: "/**" },
      { protocol: "https", hostname: "static01.nyt.com", pathname: "/**" },
      { protocol: "https", hostname: "media.npr.org", pathname: "/**" },
      { protocol: "https", hostname: "c.ndtvimg.com", pathname: "/**" },
      { protocol: "https", hostname: "images.indianexpress.com", pathname: "/**" },
      { protocol: "https", hostname: "www.hindustantimes.com", pathname: "/**" },
      { protocol: "https", hostname: "images.hindustantimes.com", pathname: "/**" },
      { protocol: "https", hostname: "static.reuters.com", pathname: "/**" },
      { protocol: "https", hostname: "cloudfront-us-east-2.images.arcpublishing.com", pathname: "/**" },
      { protocol: "https", hostname: "www.google.com", pathname: "/s2/favicons/**" },
      { protocol: "https", hostname: "www.google.com", pathname: "/s2/favicons" },
      { protocol: "https", hostname: "logo.clearbit.com", pathname: "/**" },
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/**" },
      { protocol: "https", hostname: "www.zohowebstatic.com", pathname: "/**" },
    ],
  },
};

module.exports = nextConfig;
