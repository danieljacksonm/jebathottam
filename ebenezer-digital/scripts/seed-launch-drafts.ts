/**
 * Seeds the 5 Ebenezer Digital launch post DRAFTS (one per package) into data/social/drafts.json.
 * Drafts are not approved: nothing is posted until an admin approves them at /admin/social.
 * Images: real portfolio screenshots (public/portfolio/*.webp) converted to JPG for Meta.
 *   npx tsx scripts/seed-launch-drafts.ts           # adds missing launch drafts, keeps existing ones/edits
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { MEDIA_DIR } from "../lib/social/config";
import { readDrafts, writeDrafts, type SocialDraft } from "../lib/social/launch-drafts";

const PRICING = "https://ebenezerdigital.com/pricing";
const WA = "WhatsApp: +91 98944 96560";

const LAUNCH: { id: string; title: string; shot: string; caption: string }[] = [
  {
    id: "launch-business-website",
    title: "Not just a vendor. Your digital friend.",
    shot: "canaan-desktop.webp",
    caption: `Not just a vendor. Your digital friend. We stay with you until your idea reaches real customers. One plan covers SEO, the website and content. It starts around $100 a month. Pay what feels fair.\n\n${PRICING}\n${WA}\n\n#WebDesign #EbenezerDigital`,
  },
  {
    id: "launch-online-store",
    title: "We stay until customers find you",
    shot: "sri-krishna-mobiles-desktop.webp",
    caption: `We don't finish one piece and leave. Shops, stores and sites sit in the same plan. The price is not fixed. Talk to us and we will make it work.\n\n${PRICING}\n${WA}`,
  },
  {
    id: "launch-yegova-billing",
    title: "Billing, with us still around",
    shot: "ebenezer-saas-desktop.webp",
    caption: `Ebenezer billing is for shops that need invoices and stock in one place. It sits inside the same ongoing help. Talk to us about a fair price.\n\n${PRICING}\n${WA}`,
  },
  {
    id: "launch-facebook-instagram-ads",
    title: "Facebook & Instagram ads from ₹200",
    shot: "raju-stickers-desktop.webp",
    caption: `Facebook and Instagram ads start at ₹200 per campaign. Many others charge about ₹1,000. We set it up with you. The ad spend goes to Meta, not to us.\n\n${WA}\n${PRICING}\n\n#FacebookAds #InstagramAds`,
  },
  {
    id: "launch-website-maintenance",
    title: "We stay after launch",
    shot: "yegova-fusion-desktop.webp",
    caption: `After the site is live we still stay. Updates, care and the next step sit in the same plan. Pay what feels fair.\n\n${PRICING}\n${WA}`,
  },
];

async function toJpg(shot: string, out: string) {
  const src = path.join(process.cwd(), "public", "portfolio", shot);
  const img = sharp(src).flatten({ background: "#ffffff" });
  const meta = await img.metadata();
  const w = meta.width || 1440, h = meta.height || 900;
  // Instagram accepts 4:5 … 1.91:1. Tall full-page shots are cropped to the top 16:10 area.
  let pipeline = sharp(src).flatten({ background: "#ffffff" });
  if (h / w > 1.25 || w / h > 1.91) pipeline = pipeline.extract({ left: 0, top: 0, width: w, height: Math.min(h, Math.round(w / 1.6)) });
  await pipeline.resize({ width: 1440, withoutEnlargement: true }).jpeg({ quality: 88, mozjpeg: true }).toFile(out);
}

async function main() {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const drafts = readDrafts();
  let added = 0;
  for (const l of LAUNCH) {
    const file = `${l.id}.jpg`;
    const out = path.join(MEDIA_DIR, file);
    if (!fs.existsSync(out)) await toJpg(l.shot, out);
    if (drafts.some((d) => d.id === l.id)) continue;
    const d: SocialDraft = { id: l.id, title: l.title, caption: l.caption, url: PRICING, image: file, platforms: ["facebook", "instagram", "linkedin"], approved: false, posted: {}, createdAt: new Date().toISOString() };
    drafts.push(d);
    added++;
  }
  writeDrafts(drafts);
  console.log(`[launch-drafts] ${added} added, ${drafts.length} total (none approved; nothing posted)`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
