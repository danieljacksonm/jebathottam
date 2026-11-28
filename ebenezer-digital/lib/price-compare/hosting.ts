/**
 * Domains & hosting offers. Plan prices are copied by hand from each provider's public page on the date in
 * `checked` — they are promotional, term-dependent and change often, so the page always shows the term,
 * the renewal price where the provider publishes it, and the check date. No price → "Check price".
 */
export type HostPlan = {
  id: string;
  provider: "hostinger" | "godaddy" | "bigrock" | "bluehost" | "domaincom";
  name: string;
  /** INR per month as shown on the provider page (intro price). */
  monthly?: number;
  /** Price the provider shows before discount, per month. */
  regular?: number;
  terms: string;
  features: string[];
  url: string;
};

export const HOSTING_CHECKED = "2026-10-14";

export const PROVIDERS = {
  hostinger: { name: "Hostinger", blurb: "Low intro prices on long terms, free domain on most plans, simple hPanel dashboard. Good for first websites and small businesses.", url: "https://www.hostinger.in/web-hosting" },
  godaddy: { name: "GoDaddy", blurb: "The world's largest domain registrar. cPanel hosting with Node.js support on Economy and above, 30-day money-back guarantee.", url: "https://www.godaddy.com/en-in/hosting/web-hosting" },
  bigrock: { name: "BigRock", blurb: "Indian registrar and host with toll-free phone support, cPanel or Plesk, Linux and Windows plans.", url: "https://www.bigrock.in/web-hosting/index.php" },
  bluehost: { name: "Bluehost", blurb: "US-based web host. Plan names, features and prices are shown on Bluehost's site — we do not list a price here.", url: "https://www.bluehost.com/" },
  domaincom: { name: "Domain.com", blurb: "Domain registrar and host. Search, plans and prices are shown on Domain.com — we do not list a price here.", url: "https://www.domain.com/" },
} as const;

export const HOSTING_PLANS: HostPlan[] = [
  { id: "hostinger-single", provider: "hostinger", name: "Single", monthly: 69, regular: 399, terms: "₹3,312 for 48 months up front. Renews at ₹289/mo.", features: ["1 website", "Free domain", "10 GB SSD", "Weekly backups"], url: "https://www.hostinger.in/web-hosting" },
  { id: "hostinger-premium", provider: "hostinger", name: "Premium", monthly: 149, regular: 599, terms: "₹7,152 for 48 months up front. Renews at ₹449/mo.", features: ["3 websites", "Domain free for 1 year", "20 GB SSD", "Weekly backups"], url: "https://www.hostinger.in/web-hosting" },
  { id: "hostinger-unlimited", provider: "hostinger", name: "Unlimited", monthly: 249, regular: 699, terms: "₹11,952 for 48 months up front. Renews at ₹649/mo.", features: ["Unlimited websites", "Domain free for 1 year", "50 GB NVMe", "Daily backups"], url: "https://www.hostinger.in/web-hosting" },
  { id: "hostinger-cloud-startup", provider: "hostinger", name: "Cloud Startup", monthly: 599, regular: 1699, terms: "₹28,752 for 48 months up front. Renews at ₹1,599/mo.", features: ["Unlimited websites", "100 GB NVMe", "Daily + on-demand backups", "Dedicated resources"], url: "https://www.hostinger.in/web-hosting" },
  { id: "godaddy-starter", provider: "godaddy", name: "Starter", monthly: 89, regular: 299, terms: "Intro price for the first 3-year term.", features: ["1 website", "10 GB NVMe", "cPanel", "30-day money-back"], url: "https://www.godaddy.com/en-in/hosting/web-hosting" },
  { id: "godaddy-economy", provider: "godaddy", name: "Economy", monthly: 219, regular: 599, terms: "Intro price for the first 3-year term.", features: ["1 website", "25 GB NVMe", "Free domain, email and 1-year SSL", "Node.js"], url: "https://www.godaddy.com/en-in/hosting/web-hosting" },
  { id: "godaddy-deluxe", provider: "godaddy", name: "Deluxe", monthly: 329, regular: 849, terms: "Intro price for the first 3-year term.", features: ["10 websites", "50 GB NVMe", "Free domain and email", "Unlimited SSL"], url: "https://www.godaddy.com/en-in/hosting/web-hosting" },
  { id: "godaddy-ultimate", provider: "godaddy", name: "Ultimate", monthly: 399, regular: 1099, terms: "Intro price for the first 3-year term.", features: ["25 websites", "75 GB NVMe", "Free domain and email", "Unlimited SSL"], url: "https://www.godaddy.com/en-in/hosting/web-hosting" },
  { id: "bigrock-linux", provider: "bigrock", name: "Linux Advanced", monthly: 399, terms: "BigRock lists this as “starts from” — the final price depends on the term you pick.", features: ["cPanel", "Free email with your domain", "Unlimited MySQL databases", "30-day money-back"], url: "https://www.bigrock.in/web-hosting/index.php" },
  { id: "bigrock-windows", provider: "bigrock", name: "Windows hosting", terms: "Plesk, ASP.NET and MSSQL. Price depends on plan and term.", features: ["Plesk panel", "ASP.NET 4 / MSSQL", "Free email with your domain", "24/7 phone support"], url: "https://www.bigrock.in/web-hosting/index.php" },
  { id: "bluehost-hosting", provider: "bluehost", name: "Web hosting", terms: "See current plans and prices on Bluehost. We do not list a figure because we have not copied one from their page.", features: ["Check current plans on Bluehost"], url: "https://www.bluehost.com/" },
  { id: "domaincom-hosting", provider: "domaincom", name: "Web hosting", terms: "See current plans and prices on Domain.com. We do not list a figure because we have not copied one from their page.", features: ["Check current plans on Domain.com"], url: "https://www.domain.com/" },
];

export const DOMAIN_OFFERS: { id: string; provider: keyof typeof PROVIDERS; name: string; note: string; url: string }[] = [
  { id: "bigrock-domains", provider: "bigrock", name: "BigRock domain search", note: ".in, .com, .co.in and 100+ extensions. Indian billing in rupees.", url: "https://www.bigrock.in/domain-registration/index.php" },
  { id: "godaddy-domains", provider: "godaddy", name: "GoDaddy domain search", note: "The largest registrar worldwide. Watch the renewal price at checkout.", url: "https://www.godaddy.com/en-in/domains" },
  { id: "hostinger-domains", provider: "hostinger", name: "Hostinger domain search", note: "Free domain for a year on most yearly hosting plans.", url: "https://www.hostinger.in/domain-name-search" },
  { id: "bluehost-domains", provider: "bluehost", name: "Bluehost domain search", note: "Search available names and see today's price on Bluehost.", url: "https://www.bluehost.com/" },
  { id: "domaincom-domains", provider: "domaincom", name: "Domain.com domain search", note: "Search available names and see today's price on Domain.com.", url: "https://www.domain.com/" },
];

export const hostingUrl = (id: string) => HOSTING_PLANS.find((p) => p.id === id)?.url || DOMAIN_OFFERS.find((d) => d.id === id)?.url;
