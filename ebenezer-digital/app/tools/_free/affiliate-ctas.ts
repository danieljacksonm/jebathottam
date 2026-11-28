/**
 * AFFILIATE CTA SLOTS — one optional call-to-action per free tool.
 *
 * Owner: fill in `url` (and set `enabled: true`) when an affiliate link is approved.
 * Slots with enabled=false or an empty url render NOTHING, so leaving them is safe.
 * Links render with rel="sponsored nofollow noopener" and an "Ad / affiliate" label.
 * Keep `label` honest (e.g. "Need more? Try X Pro"); add the brand to `partner`.
 */
export type AffiliateCta = {
  enabled: boolean;
  partner: string;   // brand name, e.g. "Canva"
  label: string;     // button text
  blurb: string;     // one sentence shown above the button
  url: string;       // affiliate URL — leave "" until approved
};

const slot = (blurb: string, label = "See recommended option"): AffiliateCta => ({
  enabled: false, partner: "", label, blurb, url: "",
});

export const AFFILIATE_CTAS: Record<string, AffiliateCta> = {
  "image-compressor": slot("Need bulk image optimisation or a CDN for your website?"),
  "image-resizer": slot("Designing social posts? A design tool with templates saves time."),
  "image-converter": slot("Want automatic WebP for your whole website?"),
  "pdf-merge": slot("Edit, sign and e-sign PDFs with a full PDF editor."),
  "pdf-split": slot("Need OCR or to edit PDF text? Try a full PDF editor."),
  "pdf-compress": slot("Store and share large PDFs with cloud storage."),
  "qr-code-generator": slot("Need dynamic QR codes with scan analytics?"),
  "password-generator": slot("Save these passwords safely in a password manager."),
  "word-counter": slot("Improve grammar and clarity with a writing assistant."),
  "case-converter": slot("Write better copy with a grammar checker."),
  "json-formatter": slot("Host your API or app on reliable cloud hosting."),
  "base64-encoder-decoder": slot("Developer hosting and tools we recommend."),
  "url-encoder-decoder": slot("Short, branded links with click tracking."),
  "color-picker": slot("Turn your palette into a brand kit with a design tool."),
  "unit-converter": slot("Recommended scientific calculators and measuring tools."),
  "emi-calculator": slot("Compare loan offers from partner lenders."),
  "gst-calculator": slot("GST billing & accounting software for small businesses."),
  "age-calculator": slot("Recommended exam preparation resources."),
  "percentage-calculator": slot("Recommended study and productivity apps."),
  "sip-calculator": slot("Start a SIP with a direct mutual fund platform."),
  "bmi-calculator": slot("Track health with a smart scale or fitness band."),
  "tamil-typing": slot("Learn Tamil or get a Tamil-printed keyboard."),
  "text-to-speech": slot("Need studio-quality AI voiceovers you can download?"),
  "meta-tag-generator": slot("Grow traffic with a professional SEO suite."),
  "youtube-thumbnail-viewer": slot("Design click-worthy thumbnails with templates."),
  "lorem-ipsum-generator": slot("Build your website with a website builder."),
  "uuid-generator": slot("Cloud databases and hosting for developers."),
  "hash-generator": slot("Secure your accounts with a password manager."),
  "text-diff-checker": slot("Track document versions with a cloud docs suite."),
  "remove-duplicate-lines": slot("Clean and verify email lists before your next campaign."),
  "slug-generator": slot("Build and rank your site with a professional SEO suite."),
  "roman-numeral-converter": slot("Recommended maths and exam preparation resources."),
  "regex-tester": slot("Developer hosting and tools we recommend."),
  "jwt-decoder": slot("Add secure login to your app with an auth provider."),
  "unix-timestamp-converter": slot("Reliable cloud servers for developers."),
  "csv-to-json": slot("Move spreadsheet data into a proper database or CRM."),
  "markdown-to-html": slot("Publish faster with a blogging platform or website builder."),
  "color-contrast-checker": slot("Create on-brand, accessible designs with a design tool."),
  "number-to-words": slot("GST billing software that writes amounts in words automatically."),
  "discount-calculator": slot("Today's best deals on Amazon.in."),
  "interest-calculator": slot("Compare high-interest savings and FD offers."),
  "fd-rd-calculator": slot("Compare FD rates from partner banks and NBFCs."),
  "income-tax-calculator": slot("File your ITR online with a tax-filing platform."),
  "profit-margin-calculator": slot("Inventory and billing software for retailers."),
  "date-calculator": slot("Plan your schedule with a calendar and planner app."),
  "bill-split-calculator": slot("Track shared expenses with a split-expense app."),
  "whatsapp-link-generator": slot("Automate customer chats with the WhatsApp Business API."),
  "upi-qr-code-generator": slot("Get a printed QR standee or a soundbox for your shop."),
  "random-number-picker": slot("Run giveaways and contests with a contest platform."),
  "stopwatch-timer": slot("Stay focused with a productivity or focus app."),
  "image-to-base64": slot("Serve images faster with an image CDN."),
  "image-to-pdf": slot("Scan, edit and sign PDFs with a full PDF editor."),
  "social-media-character-counter": slot("Schedule posts across platforms with a social media tool."),
  "ppf-calculator": slot("Open a PPF or tax-saving account online."),
  "home-loan-prepayment-calculator": slot("Compare home-loan balance-transfer rates."),
  "salary-calculator": slot("File your ITR online with expert help."),
  "hra-calculator": slot("File your ITR and claim HRA correctly."),
  "gratuity-calculator": slot("Plan your retirement with a financial advisor."),
  "epf-calculator": slot("Grow retirement savings beyond EPF."),
  "nps-calculator": slot("Open or contribute to NPS online."),
  "lumpsum-calculator": slot("Invest in direct mutual funds with zero commission."),
  "swp-calculator": slot("Set up an SWP with a direct mutual fund platform."),
  "cagr-calculator": slot("Track all your investments in one place."),
  "sukanya-samriddhi-calculator": slot("Open a savings account for your daughter online."),
  "gold-price-calculator": slot("Buy digital gold or Sovereign Gold Bonds."),
  "rent-receipt-generator": slot("File your ITR and claim HRA correctly."),
  "invoice-number-generator": slot("Automate GST invoicing with accounting software."),
  "ifsc-code-finder": slot("Send money faster with a zero-balance account."),
  "pincode-finder": slot("Ship parcels across India at discounted rates."),
  "gstin-validator": slot("Simplify GST filing with accounting software."),
  "pan-validator": slot("File your ITR online in minutes."),
  "vcard-qr-generator": slot("Design printed visiting cards with templates."),
  "image-cropper": slot("Edit photos with a full design tool."),
  "robots-txt-generator": slot("Audit your whole site's SEO automatically."),
  "xml-sitemap-generator": slot("Find SEO issues with a site audit tool."),
  "schema-markup-generator": slot("Track rankings and rich results."),
  "open-graph-preview": slot("Schedule social posts with previews."),
  "time-zone-converter": slot("Schedule meetings across time zones automatically."),
  "invoice-generator": slot("Automate GST invoices and reminders."),
  "quotation-generator": slot("Send quotes and invoices from one app."),
  "receipt-generator": slot("Accept UPI and card payments online."),
  "purchase-order-generator": slot("Manage purchases and inventory in one app."),
};
