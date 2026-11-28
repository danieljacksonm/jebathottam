/**
 * AFFILIATE LINKS for the software picks site (tools.ebenezerdigital.com).
 *
 * Owner: when a program approves you, paste the tracking link into `url` and set status "live".
 * Until then `url` stays null and every "Visit" button goes to the official site (tool.url).
 * All Visit buttons render rel="sponsored nofollow noopener noreferrer" either way.
 * Source of programs: affiliate-links-needed.csv (Oct 2026).
 */
export type AffiliateStatus = "live" | "apply" | "no-program";

export type AffiliateLink = {
  /** Approved tracking URL. null = not approved yet (placeholder; Visit uses the official site). */
  url: string | null;
  status: AffiliateStatus;
  network?: string;
  /** Where to apply (for the owner; never rendered). */
  applyUrl?: string;
  note?: string;
};

const apply = (network: string, applyUrl: string, note?: string): AffiliateLink => ({ url: null, status: "apply", network, applyUrl, note });
const none = (note = "No public affiliate program"): AffiliateLink => ({ url: null, status: "no-program", note });

export const AFFILIATE_LINKS: Record<string, AffiliateLink> = {
  // Live
  wati: { url: "https://affiliates.wati.io/9fv871plw9du", status: "live", network: "PartnerStack" },

  // Apply / pending approval — placeholders (url: null)
  "zoho-invoice": apply("Zoho direct", "https://www.zoho.com/affiliate/signup.html"),
  "zoho-crm": apply("Zoho direct", "https://www.zoho.com/affiliate/signup.html"),
  hostinger: apply("Hostinger direct", "https://affiliates.hostinger.com/signup"),
  canva: apply("Canvassador / Impact", "https://public.canva.site/canvassadors", "Program may be closed"),
  semrush: apply("Impact", "https://www.semrush.com/lp/affiliate-program/en/"),
  grammarly: apply("Impact", "https://www.grammarly.com/affiliates"),
  hubspot: apply("Impact", "https://www.hubspot.com/partners/affiliates"),
  "adobe-express": apply("Partnerize", "https://www.adobe.com/in/affiliates.html"),
  brevo: apply("PartnerStack", "https://www.brevo.com/partners/affiliates/"),
  elevenlabs: apply("PartnerStack", "https://elevenlabs.io/affiliates"),
  nordpass: apply("Nord affiliate platform", "https://nordpass.com/affiliate/"),
  // Razorpay Partner referral (rzp.io/rzp/xXtjt4M → Razorpay sign-up with referral_code=ebenezerd5i1bc, partner_type=reseller; checked 15 Nov 2026).
  razorpay: { url: "https://rzp.io/rzp/xXtjt4M", status: "live", network: "Razorpay Partner Program" },
  vyapar: apply("Vyapar partner", "https://vyaparapp.in/distributor/create"),
  buffer: apply("Dub / PartnerStack", "https://buffer.com/partners"),
  later: apply("PartnerStack", "https://later.com/affiliate-program/"),
  "google-workspace": apply("Google", "https://workspace.google.com/partners/", "Unverified"),
  cloudways: apply("Direct", "https://www.cloudways.com/en/web-hosting-affiliate-program.php"),
  digitalocean: apply("Direct", "https://www.digitalocean.com/affiliates"),
  bluehost: apply("Impact / direct", "https://www.bluehost.com/in/affiliates"),
  webflow: apply("PartnerStack", "https://webflow.com/solutions/affiliates"),
  framer: apply("Framer Creator Program", "https://www.framer.com/help/articles/how-the-creator-program-works/"),
  looka: apply("Direct", "https://looka.com/affiliate-program/"),
  runway: apply("Direct", "https://runway.com/affiliate-program"),
  notion: apply("PartnerStack", "https://www.notion.com/affiliates", "Paused, auto-declines"),
  mailchimp: apply("Mailchimp & Co", "https://mailchimp.com/andco/", "Agency program only"),
  quickbooks: apply("Impact", "https://quickbooks.intuit.com/partners/qbbusinessaffiliates/", "US-focused"),
  wave: none("US/Canada focused"),

  // No public program — always official site
  chatgpt: none(), claude: none(), gemini: none(), "github-copilot": none(), cursor: none(), midjourney: none(),
  figma: none(), vercel: none(), supabase: none(), ahrefs: none(), asana: none("Referral-partner only"),
  stripe: none(), loom: none(), "whatsapp-business": none(),
};

/** Amazon Associates tag (approved). */
export const AMAZON_TAG = "ebenezerdigit-21";

/** The URL a "Visit" button should use: approved affiliate link, else the official site. */
export function visitUrl(tool: { id: string; url: string }): string {
  const u = AFFILIATE_LINKS[tool.id]?.url || tool.url;
  // Our own product is stored as an internal path; the tools host has no /saas page.
  return u === "/saas" ? "https://saas.ebenezerdigital.com" : u;
}

export function isAffiliateLive(id: string): boolean {
  return AFFILIATE_LINKS[id]?.status === "live" && Boolean(AFFILIATE_LINKS[id]?.url);
}

/** rel for every outbound Visit button on the software picks site. */
export const VISIT_REL = "sponsored nofollow noopener noreferrer";
