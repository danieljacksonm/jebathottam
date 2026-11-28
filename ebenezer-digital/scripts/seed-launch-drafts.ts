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
    title: "Business Website from ₹9,999",
    shot: "canaan-desktop.webp",
    caption: `I build business websites from ₹9,999. They work properly on a phone. WhatsApp and enquiry buttons are included, plus basic SEO. I can set up the domain and hosting too. I work with clients in India and overseas.\n\n${PRICING}\n${WA}\n\n#WebDesign #EbenezerDigital`,
  },
  {
    id: "launch-online-store",
    title: "Online Store from ₹19,999",
    shot: "sri-krishna-mobiles-desktop.webp",
    caption: `I set up online stores from ₹19,999. Product catalogue, cart and checkout, or WhatsApp ordering if that fits the shop better. Payment gateway setup is included.\n\nDetails: ${PRICING}\n${WA}`,
  },
  {
    id: "launch-yegova-billing",
    title: "Ebenezer billing from ₹4,999 setup",
    shot: "ebenezer-saas-desktop.webp",
    caption: `I built Ebenezer billing for shops and wholesale businesses that need invoices and stock in one place. Setup starts at ₹4,999, then a monthly plan. Used by clients in India and overseas.\n\nMore here: ${PRICING}\n${WA}`,
  },
  {
    id: "launch-facebook-instagram-ads",
    title: "Facebook & Instagram Ads from ₹4,999/month",
    shot: "raju-stickers-desktop.webp",
    caption: `I set up and run Facebook and Instagram ads from ₹4,999 a month. I handle targeting, help with the creatives, and send a monthly report. Ad budget is separate. You pay that part to Meta.\n\nIf you want this for your page, ${WA}.\n${PRICING}\n\n#FacebookAds #InstagramAds`,
  },
  {
    id: "launch-website-maintenance",
    title: "Website Maintenance from ₹999/month",
    shot: "yegova-fusion-desktop.webp",
    caption: `Once a website is live, it still needs care. I handle updates, security checks, backups, and small content or design changes. Starts at ₹999 a month.\n\nPlans: ${PRICING}\n${WA}`,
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
