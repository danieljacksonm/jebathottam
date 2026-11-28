/**
 * Free client-side utility tools (tools.ebenezerdigital.com/{slug}).
 * Every tool runs in the browser — no uploads, no accounts.
 * Add a tool: add an entry here, an implementation in ./impl, a case in ToolClient.tsx,
 * and a 3-line route at app/tools/{slug}/page.tsx.
 */
import { EXTRA_TOOLS } from "./registry-extra";
import { DOC_ENTRIES, INDIA_TOOLS } from "./registry-india";

export type FreeToolCategory = "Image" | "PDF" | "Text" | "Developer" | "Calculators" | "Generators" | "Language" | "SEO & Web";

export type FreeTool = {
  slug: string;
  name: string;
  /** <title> (≤ 60 chars, template appends "| Ebenezer Tools") */
  title: string;
  description: string;
  category: FreeToolCategory;
  icon: string;
  keywords: string[];
  steps: string[];
  faqs: { q: string; a: string }[];
  related: string[];
};

export const FREE_TOOL_CATEGORIES: FreeToolCategory[] = [
  "Image", "PDF", "Text", "Developer", "Calculators", "Generators", "Language", "SEO & Web",
];

const PRIVATE = "No. Everything runs inside your browser. Your files and text never leave your device and nothing is stored on our servers.";

export const FREE_TOOLS: FreeTool[] = [
  {
    slug: "image-compressor", name: "Image Compressor", icon: "🗜️", category: "Image",
    title: "Image Compressor — Compress JPG, PNG & WebP Online Free",
    description: "Compress JPG, PNG and WebP images in your browser. Pick quality, see the size saved, and download instantly. Private: no upload.",
    keywords: ["compress image", "reduce image size", "jpg compressor", "image size reducer"],
    steps: ["Choose or drop one or more images.", "Pick an output format and drag the quality slider.", "Compare original vs compressed size, then download each file."],
    faqs: [
      { q: "Are my images uploaded?", a: PRIVATE },
      { q: "What quality should I use?", a: "70–80% is a good balance for photos on websites and WhatsApp. Go lower for thumbnails; use PNG only for graphics with sharp edges or transparency." },
      { q: "Why is my PNG bigger after compression?", a: "PNG is lossless, so quality has no effect. Convert photos to JPG or WebP for much smaller files." },
    ],
    related: ["image-resizer", "image-converter", "pdf-compress"],
  },
  {
    slug: "image-resizer", name: "Image Resizer", icon: "📐", category: "Image",
    title: "Image Resizer — Resize Images to Exact Pixels Online",
    description: "Resize photos to exact width and height or by percentage, keep aspect ratio, and download as JPG, PNG or WebP. Works offline in your browser.",
    keywords: ["resize image", "image resizer", "resize photo to 20kb", "change image dimensions"],
    steps: ["Select an image.", "Enter a width/height or percentage (aspect ratio is kept by default).", "Choose the format and download the resized image."],
    faqs: [
      { q: "Can I resize for passport or exam forms?", a: "Yes. Enter the exact pixels the form asks for (e.g. 200×230) and lower the JPG quality until the size is under the limit shown." },
      { q: "Does resizing upload my photo?", a: PRIVATE },
      { q: "Will enlarging improve quality?", a: "No. Upscaling adds pixels but not detail; images may look soft." },
    ],
    related: ["image-compressor", "image-converter", "youtube-thumbnail-viewer"],
  },
  {
    slug: "image-converter", name: "Image Converter (WebP/PNG/JPG)", icon: "🔁", category: "Image",
    title: "Image Converter — WebP to JPG, PNG to WebP, JPG to PNG",
    description: "Convert images between WebP, PNG and JPG in bulk, right in your browser. Transparent backgrounds can be filled white for JPG.",
    keywords: ["webp to jpg", "png to jpg", "jpg to webp", "image converter"],
    steps: ["Add images (WebP, PNG, JPG, GIF, BMP).", "Choose the target format.", "Download each converted file."],
    faqs: [
      { q: "What happens to transparency when converting to JPG?", a: "JPG has no transparency, so transparent pixels are filled with white." },
      { q: "Is WebP supported everywhere?", a: "All modern browsers support WebP. Some older software and government portals still require JPG." },
      { q: "Are files uploaded?", a: PRIVATE },
    ],
    related: ["image-compressor", "image-resizer", "pdf-merge"],
  },
  {
    slug: "pdf-merge", name: "Merge PDF", icon: "📎", category: "PDF",
    title: "Merge PDF — Combine PDF Files Online Free & Private",
    description: "Combine multiple PDF files into one in the order you choose. Runs entirely in your browser — no upload, no watermark, no sign-up.",
    keywords: ["merge pdf", "combine pdf", "join pdf files"],
    steps: ["Add two or more PDF files.", "Reorder with the ↑ ↓ buttons.", "Click Merge and download the combined PDF."],
    faqs: [
      { q: "Is there a file limit?", a: "No fixed limit — it depends on your device memory. Files up to a few hundred MB work on most laptops." },
      { q: "Are password-protected PDFs supported?", a: "Encrypted PDFs must be unlocked first; the tool will report an error for them." },
      { q: "Are my PDFs uploaded?", a: PRIVATE },
    ],
    related: ["pdf-split", "pdf-compress", "image-converter"],
  },
  {
    slug: "pdf-split", name: "Split PDF", icon: "✂️", category: "PDF",
    title: "Split PDF — Extract Pages from a PDF Online",
    description: "Extract page ranges like 1-3,5 into a new PDF, or split every page into separate files. Private and free, in your browser.",
    keywords: ["split pdf", "extract pdf pages", "separate pdf pages"],
    steps: ["Choose a PDF.", "Type the pages to keep (e.g. 1-3,5,8-10) or choose “every page”.", "Download the new PDF(s)."],
    faqs: [
      { q: "How do I write page ranges?", a: "Use commas and dashes: 1-3,5 keeps pages 1, 2, 3 and 5. Page numbers start at 1." },
      { q: "Is the original changed?", a: "No, a new file is created; your original stays as it is." },
      { q: "Are my PDFs uploaded?", a: PRIVATE },
    ],
    related: ["pdf-merge", "pdf-compress", "word-counter"],
  },
  {
    slug: "pdf-compress", name: "Compress PDF", icon: "📉", category: "PDF",
    title: "Compress PDF — Reduce PDF File Size Online",
    description: "Reduce PDF size in your browser. Lossless mode re-packs the file; strong mode converts pages to compressed images for scanned documents.",
    keywords: ["compress pdf", "reduce pdf size", "pdf size reducer"],
    steps: ["Choose a PDF.", "Pick Lossless (keeps text selectable) or Strong (best for scans).", "Compare sizes and download."],
    faqs: [
      { q: "What is the difference between the modes?", a: "Lossless rewrites the PDF structure efficiently and keeps text selectable. Strong renders each page as a JPG image — much smaller for scans, but text is no longer selectable." },
      { q: "Why did the size barely change?", a: "Already-optimised PDFs can't shrink much losslessly. Try Strong mode with a lower quality." },
      { q: "Is my PDF uploaded?", a: PRIVATE },
    ],
    related: ["pdf-merge", "pdf-split", "image-compressor"],
  },
  {
    slug: "qr-code-generator", name: "QR Code Generator", icon: "🔳", category: "Generators",
    title: "QR Code Generator — Free QR for URL, UPI, WiFi & Text",
    description: "Create QR codes for links, text, WiFi, UPI payments, phone and email. Custom colours and size, download PNG or SVG. No expiry, no tracking.",
    keywords: ["qr code generator", "upi qr code", "wifi qr code", "free qr code"],
    steps: ["Pick a type (URL, text, WiFi, UPI, phone, email).", "Fill in the details and adjust colours/size.", "Download PNG or SVG and test it with your phone camera."],
    faqs: [
      { q: "Do these QR codes expire?", a: "Never. They are static codes — the data is inside the image, there is no redirect server." },
      { q: "Can I make a UPI payment QR?", a: "Yes. Enter your UPI ID (VPA), payee name and optional amount. Always test a small payment before printing." },
      { q: "Is my data sent anywhere?", a: PRIVATE },
    ],
    related: ["password-generator", "url-encoder-decoder", "meta-tag-generator"],
  },
  {
    slug: "password-generator", name: "Password Generator", icon: "🔐", category: "Generators",
    title: "Strong Password Generator — Random & Secure",
    description: "Generate strong random passwords with cryptographic randomness. Choose length and character sets and see the estimated strength.",
    keywords: ["password generator", "strong password", "random password"],
    steps: ["Set the length (16+ recommended).", "Choose letters, digits, symbols, and whether to avoid look-alike characters.", "Copy the password into your password manager."],
    faqs: [
      { q: "How random is it?", a: "It uses crypto.getRandomValues, the browser's cryptographically secure random generator, with unbiased sampling." },
      { q: "Is the password stored?", a: "No. It exists only in this page until you close it." },
      { q: "How long should a password be?", a: "At least 14–16 characters for important accounts; use a unique password per site." },
    ],
    related: ["hash-generator", "uuid-generator", "qr-code-generator"],
  },
  {
    slug: "word-counter", name: "Word & Character Counter", icon: "🔢", category: "Text",
    title: "Word Counter — Count Words, Characters & Reading Time",
    description: "Count words, characters (with and without spaces), sentences, paragraphs and reading time as you type. Supports Tamil and Hindi text.",
    keywords: ["word counter", "character counter", "count words online"],
    steps: ["Paste or type your text.", "Read the live counts and reading time.", "Check the top keywords for SEO writing."],
    faqs: [
      { q: "Does it count Tamil/Hindi characters correctly?", a: "Yes. Characters are counted as user-perceived letters (grapheme clusters), so combined Indic letters count once." },
      { q: "How is reading time calculated?", a: "At about 225 words per minute; speaking time uses 140 wpm." },
      { q: "Is my text saved?", a: PRIVATE },
    ],
    related: ["case-converter", "lorem-ipsum-generator", "text-to-speech"],
  },
  {
    slug: "case-converter", name: "Case Converter", icon: "🔠", category: "Text",
    title: "Case Converter — UPPER, lower, Title, camelCase & more",
    description: "Convert text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case, kebab-case and more in one click.",
    keywords: ["case converter", "uppercase to lowercase", "title case converter"],
    steps: ["Paste text.", "Click the case you need.", "Copy or download the result."],
    faqs: [
      { q: "What does Title Case do with small words?", a: "Small words like a, an, the, of, and are kept lowercase unless they are the first word." },
      { q: "Is camelCase useful for code?", a: "Yes — camelCase, PascalCase, snake_case and kebab-case cover most variable and URL naming styles." },
      { q: "Is my text uploaded?", a: PRIVATE },
    ],
    related: ["word-counter", "url-encoder-decoder", "json-formatter"],
  },
  {
    slug: "json-formatter", name: "JSON Formatter & Validator", icon: "🧩", category: "Developer",
    title: "JSON Formatter & Validator — Beautify, Minify, Fix Errors",
    description: "Format, validate and minify JSON with clear error line and column. Sort keys, choose indentation and download the result.",
    keywords: ["json formatter", "json validator", "json beautifier", "minify json"],
    steps: ["Paste JSON.", "Click Format, Minify or Sort keys.", "Errors show the exact line and column; copy or download the output."],
    faqs: [
      { q: "Is my JSON sent to a server?", a: PRIVATE },
      { q: "Why does it say Unexpected token?", a: "Common causes are trailing commas, single quotes or unquoted keys. JSON requires double quotes." },
      { q: "Can it handle large files?", a: "Yes, several MB is fine in a modern browser." },
    ],
    related: ["base64-encoder-decoder", "url-encoder-decoder", "hash-generator"],
  },
  {
    slug: "base64-encoder-decoder", name: "Base64 Encode / Decode", icon: "🧬", category: "Developer",
    title: "Base64 Encoder & Decoder — Text and Files (UTF-8)",
    description: "Encode and decode Base64 with full UTF-8 support (Tamil, emoji), URL-safe option, and file to Base64 data URI.",
    keywords: ["base64 encode", "base64 decode", "image to base64"],
    steps: ["Choose Encode or Decode.", "Type text or pick a file.", "Copy the result."],
    faqs: [
      { q: "Does it support Unicode?", a: "Yes, text is converted to UTF-8 bytes first, so Tamil, Hindi and emoji round-trip correctly." },
      { q: "What is URL-safe Base64?", a: "It replaces + and / with - and _ and drops = padding so it can be used in URLs." },
      { q: "Is Base64 encryption?", a: "No. Base64 is an encoding anyone can reverse — never use it to hide secrets." },
    ],
    related: ["url-encoder-decoder", "json-formatter", "hash-generator"],
  },
  {
    slug: "url-encoder-decoder", name: "URL Encode / Decode", icon: "🔗", category: "Developer",
    title: "URL Encoder & Decoder — Percent-Encode Online",
    description: "Percent-encode or decode URLs and query strings, and break a URL into its parts and parameters.",
    keywords: ["url encode", "url decode", "percent encoding"],
    steps: ["Paste a URL or text.", "Choose component or full-URL encoding, or decode.", "Inspect the parsed URL parts below."],
    faqs: [
      { q: "Component vs full URL?", a: "Component (encodeURIComponent) also encodes / ? & = — use it for a single parameter value. Full URL keeps the URL structure." },
      { q: "Why do I get a malformed URI error?", a: "A % that is not followed by two hex digits can't be decoded." },
      { q: "Is it private?", a: PRIVATE },
    ],
    related: ["base64-encoder-decoder", "meta-tag-generator", "qr-code-generator"],
  },
  {
    slug: "color-picker", name: "Color Picker & Palette", icon: "🎨", category: "Developer",
    title: "Color Picker — HEX, RGB, HSL & Palette Generator",
    description: "Pick a colour, convert HEX/RGB/HSL, generate shades, tints and harmony palettes, and check WCAG contrast.",
    keywords: ["color picker", "hex to rgb", "color palette generator", "contrast checker"],
    steps: ["Pick a colour or type a HEX code.", "Copy HEX, RGB or HSL values.", "Use the generated palette and check text contrast."],
    faqs: [
      { q: "What contrast ratio do I need?", a: "WCAG AA needs 4.5:1 for normal text and 3:1 for large text. AAA needs 7:1." },
      { q: "Can I pick from the screen?", a: "In Chrome/Edge the eyedropper button lets you pick any pixel on screen." },
      { q: "Is anything uploaded?", a: PRIVATE },
    ],
    related: ["image-converter", "meta-tag-generator", "case-converter"],
  },
  {
    slug: "unit-converter", name: "Unit Converter", icon: "⚖️", category: "Calculators",
    title: "Unit Converter — Length, Weight, Temperature, Area & More",
    description: "Convert length, weight, temperature, area (incl. cents, acres, sq ft), volume, speed, data and time units accurately.",
    keywords: ["unit converter", "cm to inch", "kg to lbs", "cent to sq ft"],
    steps: ["Choose a category.", "Enter a value and pick the from/to units.", "See the result and a full table of conversions."],
    faqs: [
      { q: "How many sq ft is one cent?", a: "1 cent = 435.6 sq ft (1/100 of an acre), the unit commonly used for land in Tamil Nadu and Kerala." },
      { q: "Is temperature conversion exact?", a: "Yes, it uses exact formulas (°F = °C × 9/5 + 32; K = °C + 273.15)." },
      { q: "Is data MB 1000 or 1024?", a: "Both are shown: MB/GB are decimal (1000) and MiB/GiB are binary (1024)." },
    ],
    related: ["percentage-calculator", "age-calculator", "bmi-calculator"],
  },
  {
    slug: "emi-calculator", name: "EMI / Loan Calculator", icon: "🏦", category: "Calculators",
    title: "EMI Calculator — Home, Car & Personal Loan EMI",
    description: "Calculate monthly EMI, total interest and total payment for any loan with a yearly amortisation schedule you can download as CSV.",
    keywords: ["emi calculator", "loan calculator", "home loan emi", "personal loan emi"],
    steps: ["Enter loan amount, interest rate and tenure.", "Read EMI, total interest and total payment.", "Review or download the amortisation schedule."],
    faqs: [
      { q: "What is the EMI formula?", a: "EMI = P × r × (1+r)^n / ((1+r)^n − 1), where r is the monthly rate (annual ÷ 12 ÷ 100) and n the number of months." },
      { q: "Does it include processing fees?", a: "No. Add fees and insurance separately; lenders also may round EMIs slightly differently." },
      { q: "What if the interest rate is 0%?", a: "EMI is simply the amount divided by the months." },
    ],
    related: ["sip-calculator", "gst-calculator", "percentage-calculator"],
  },
  {
    slug: "gst-calculator", name: "GST Calculator (India)", icon: "🧾", category: "Calculators",
    title: "GST Calculator India — Add or Remove GST, CGST/SGST/IGST",
    description: "Add GST to a price or extract GST from an inclusive amount at 5%, 12%, 18%, 28% or custom rates, with CGST/SGST or IGST split.",
    keywords: ["gst calculator", "gst calculation", "reverse gst", "cgst sgst calculator"],
    steps: ["Enter the amount.", "Choose GST exclusive (add) or inclusive (remove) and the rate.", "See the tax split for intra-state (CGST+SGST) or inter-state (IGST)."],
    faqs: [
      { q: "How do I remove GST from an inclusive price?", a: "Base = Amount × 100 / (100 + rate). GST = Amount − Base." },
      { q: "When is IGST charged instead of CGST+SGST?", a: "IGST applies to inter-state supplies; CGST and SGST (half each) apply within the same state." },
      { q: "Are the rates current?", a: "Common slabs are pre-filled and you can type any rate. Confirm the rate for your HSN/SAC code with your accountant." },
    ],
    related: ["invoice-generator", "emi-calculator", "percentage-calculator"],
  },
  {
    slug: "age-calculator", name: "Age Calculator", icon: "🎂", category: "Calculators",
    title: "Age Calculator — Exact Age in Years, Months & Days",
    description: "Find exact age from date of birth in years, months and days, total days and weeks, and the countdown to the next birthday.",
    keywords: ["age calculator", "date of birth calculator", "calculate age"],
    steps: ["Enter the date of birth.", "Optionally change the “age on” date (e.g. an exam cut-off date).", "Read the exact age and next birthday."],
    faqs: [
      { q: "Can I calculate age on a specific date?", a: "Yes — set the “Age on” date, useful for government exam age limits." },
      { q: "How are leap-year birthdays handled?", a: "29 February birthdays are celebrated on 28 February in non-leap years." },
      { q: "Is my date stored?", a: PRIVATE },
    ],
    related: ["percentage-calculator", "bmi-calculator", "unit-converter"],
  },
  {
    slug: "percentage-calculator", name: "Percentage Calculator", icon: "％", category: "Calculators",
    title: "Percentage Calculator — % of, % Change, Marks %",
    description: "Calculate X% of Y, what percent X is of Y, percentage increase/decrease, discounts and marks percentage instantly.",
    keywords: ["percentage calculator", "percentage increase", "marks percentage", "discount calculator"],
    steps: ["Pick the calculation you need.", "Enter the two numbers.", "Results update instantly with the formula shown."],
    faqs: [
      { q: "How do I calculate percentage increase?", a: "(New − Old) ÷ Old × 100. A negative result means a decrease." },
      { q: "How do I find marks percentage?", a: "Marks obtained ÷ total marks × 100." },
      { q: "Does it handle decimals?", a: "Yes, results show up to 4 decimals." },
    ],
    related: ["gst-calculator", "emi-calculator", "unit-converter"],
  },
  {
    slug: "sip-calculator", name: "SIP Calculator", icon: "📈", category: "Calculators",
    title: "SIP Calculator — Mutual Fund SIP Returns Estimate",
    description: "Estimate the future value of a monthly SIP with expected return, optional yearly step-up, and invested vs returns breakdown.",
    keywords: ["sip calculator", "mutual fund calculator", "step up sip"],
    steps: ["Enter monthly investment, expected return and years.", "Optionally add an annual step-up %.", "See invested amount, estimated returns and maturity value."],
    faqs: [
      { q: "Are returns guaranteed?", a: "No. Mutual fund returns vary; this is an estimate assuming a constant annual return, compounded monthly." },
      { q: "What is step-up SIP?", a: "Increasing your monthly SIP by a fixed % every year, e.g. as your salary grows." },
      { q: "Which formula is used?", a: "Each instalment is invested at the start of the month and grown at (1 + annual/12)^months remaining." },
    ],
    related: ["emi-calculator", "percentage-calculator", "gst-calculator"],
  },
  {
    slug: "bmi-calculator", name: "BMI Calculator", icon: "🩺", category: "Calculators",
    title: "BMI Calculator — Body Mass Index (Asian & WHO ranges)",
    description: "Calculate BMI in metric or imperial units with WHO and Asian-Indian cut-offs and the healthy weight range for your height.",
    keywords: ["bmi calculator", "body mass index", "healthy weight"],
    steps: ["Choose metric or imperial.", "Enter height and weight.", "See BMI, category and healthy weight range."],
    faqs: [
      { q: "Why are Asian cut-offs different?", a: "Studies show higher health risk at lower BMI for South Asians, so overweight starts at 23 instead of 25." },
      { q: "Is BMI accurate for athletes?", a: "BMI does not separate muscle from fat; it is a screening number, not a diagnosis." },
      { q: "Is my data stored?", a: PRIVATE },
    ],
    related: ["age-calculator", "unit-converter", "percentage-calculator"],
  },
  {
    slug: "tamil-typing", name: "Tamil Typing (English to Tamil)", icon: "அ", category: "Language",
    title: "Tamil Typing — Type in Tamil using English (Phonetic)",
    description: "Type Tamil using English letters phonetically (ammaa → அம்மா, vaNakkam → வணக்கம்). Copy into WhatsApp, Word or Facebook.",
    keywords: ["tamil typing", "english to tamil typing", "tamil keyboard online", "type in tamil"],
    steps: ["Type Tamil words in English letters (e.g. naan, vaNakkam, thamizh).", "The Tamil text appears live on the right.", "Copy the Tamil text and paste anywhere."],
    faqs: [
      { q: "How do I type ழ, ள, ண, ற, ன?", a: "zh → ழ, L → ள, N → ண, R → ற, n at the start is ந, n inside a word is ன (nn → ன்ன), nth/ndh → ந்த, nd → ண்ட. Use w for ந anywhere. t/d → ட, th/dh → த." },
      { q: "How do I type long vowels?", a: "Double the vowel or use capitals: aa/A → ஆ, ii/I → ஈ, uu/U → ஊ, ee/E → ஏ, oo/O → ஓ, ai → ஐ, au → ஔ." },
      { q: "Is this translation?", a: "No, it is transliteration — it converts sounds, not meaning." },
    ],
    related: ["text-to-speech", "word-counter", "case-converter"],
  },
  {
    slug: "text-to-speech", name: "Text to Speech", icon: "🔊", category: "Language",
    title: "Text to Speech — Read Text Aloud (Tamil, Hindi, English)",
    description: "Listen to any text read aloud with your device's voices, including Tamil, Hindi and English (India). Adjust speed and pitch.",
    keywords: ["text to speech", "tamil text to speech", "read aloud online"],
    steps: ["Paste text.", "Pick a voice and adjust rate/pitch.", "Press Play, Pause or Stop."],
    faqs: [
      { q: "Why don't I see a Tamil voice?", a: "Voices come from your device. On Android/Chrome install Tamil in Google Text-to-speech settings; on Windows add the Tamil speech pack." },
      { q: "Can I download the audio?", a: "Browsers don't expose speech audio for download, so this tool plays it live. Use your device's screen recorder if needed." },
      { q: "Is my text uploaded?", a: "On most devices speech runs locally; some browsers (e.g. Chrome's online voices) may use the vendor's cloud voice service." },
    ],
    related: ["tamil-typing", "word-counter", "case-converter"],
  },
  {
    slug: "meta-tag-generator", name: "Meta Tag Generator", icon: "🏷️", category: "SEO & Web",
    title: "Meta Tag Generator — SEO, Open Graph & Twitter Tags",
    description: "Generate SEO title, meta description, canonical, Open Graph and Twitter card tags with a live Google snippet preview and length checks.",
    keywords: ["meta tag generator", "open graph generator", "seo meta tags"],
    steps: ["Enter title, description, URL and image.", "Watch the Google preview and length warnings.", "Copy the HTML into your page <head>."],
    faqs: [
      { q: "How long should a title be?", a: "About 50–60 characters (≈580 px) so Google doesn't truncate it." },
      { q: "How long should a meta description be?", a: "Roughly 120–158 characters. Google may rewrite it, but a good one improves clicks." },
      { q: "What image size for Open Graph?", a: "1200 × 630 pixels works for Facebook, WhatsApp, LinkedIn and X." },
    ],
    related: ["url-encoder-decoder", "word-counter", "qr-code-generator"],
  },
  {
    slug: "youtube-thumbnail-viewer", name: "YouTube Thumbnail Viewer", icon: "▶️", category: "SEO & Web",
    title: "YouTube Thumbnail Viewer — See Thumbnails in All Sizes",
    description: "Paste a YouTube link to preview its public thumbnail in every size — handy for creators checking their own thumbnails and for references.",
    keywords: ["youtube thumbnail", "youtube thumbnail viewer", "view youtube thumbnail hd"],
    steps: ["Paste a YouTube video, Shorts or youtu.be link.", "Preview the thumbnail in HD, SD and small sizes.", "Open the image in a new tab (for your own videos or fair-use reference)."],
    faqs: [
      { q: "Is it legal to use someone else's thumbnail?", a: "Thumbnails are copyrighted by the creator. Preview them freely, but only reuse your own thumbnails or ones you have permission for." },
      { q: "Why is the HD version missing?", a: "maxresdefault exists only if the video was uploaded in HD; the tool falls back to the next size." },
      { q: "Does this download videos?", a: "No. It only shows the public thumbnail images YouTube already serves." },
    ],
    related: ["image-resizer", "image-compressor", "meta-tag-generator"],
  },
  {
    slug: "lorem-ipsum-generator", name: "Lorem Ipsum Generator", icon: "📝", category: "Text",
    title: "Lorem Ipsum Generator — Placeholder Text",
    description: "Generate lorem ipsum paragraphs, sentences or words for mockups, optionally starting with the classic “Lorem ipsum dolor sit amet”.",
    keywords: ["lorem ipsum", "dummy text generator", "placeholder text"],
    steps: ["Choose paragraphs, sentences or words and the amount.", "Toggle the classic opening and HTML <p> tags.", "Copy the text."],
    faqs: [
      { q: "What is lorem ipsum?", a: "Scrambled Latin from Cicero used since the 1500s as neutral placeholder text in design." },
      { q: "Can I get HTML?", a: "Yes, enable “Wrap in <p>” to get paragraph tags." },
      { q: "Is it free to use?", a: "Yes, placeholder text has no copyright restrictions." },
    ],
    related: ["word-counter", "case-converter", "meta-tag-generator"],
  },
  {
    slug: "uuid-generator", name: "UUID Generator", icon: "🆔", category: "Developer",
    title: "UUID Generator — Random UUID v4 in Bulk",
    description: "Generate cryptographically random UUID v4 values in bulk, uppercase or without hyphens, and copy or download them.",
    keywords: ["uuid generator", "guid generator", "uuid v4"],
    steps: ["Choose how many UUIDs (1–1000).", "Pick formatting options.", "Copy or download the list."],
    faqs: [
      { q: "Are they truly unique?", a: "UUID v4 has 122 random bits; collisions are practically impossible." },
      { q: "Which randomness is used?", a: "crypto.randomUUID / crypto.getRandomValues, the browser's secure generator." },
      { q: "GUID vs UUID?", a: "Same thing — GUID is Microsoft's name for UUID." },
    ],
    related: ["password-generator", "hash-generator", "json-formatter"],
  },
  {
    slug: "hash-generator", name: "Hash Generator (SHA-256)", icon: "#️⃣", category: "Developer",
    title: "Hash Generator — SHA-256, SHA-1, SHA-512 of Text or File",
    description: "Compute SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text or files locally to verify downloads and integrity.",
    keywords: ["sha256 generator", "hash generator", "file checksum"],
    steps: ["Type text or choose a file.", "Hashes are computed instantly with Web Crypto.", "Copy the hash or compare it with an expected value."],
    faqs: [
      { q: "Why no MD5?", a: "MD5 is broken for security and not in Web Crypto. Use SHA-256 for checksums." },
      { q: "Is my file uploaded?", a: PRIVATE },
      { q: "Can I verify a download?", a: "Yes — paste the published checksum in the compare box to see if it matches." },
    ],
    related: ["password-generator", "base64-encoder-decoder", "uuid-generator"],
  },
  ...EXTRA_TOOLS,
  ...DOC_ENTRIES,
  ...INDIA_TOOLS,
];

/** Two-letter typographic mark used instead of emoji icons. */
export function toolMark(t: { name: string; icon?: string }) {
  if (t.icon && /^[A-Za-z0-9₹%#→−⇄]{1,4}$/.test(t.icon)) return t.icon;
  const w = t.name.replace(/\(.*?\)/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean);
  return ((w[0]?.[0] || "") + (w[1]?.[0] || w[0]?.[1] || "")).toUpperCase();
}

export function getFreeTool(slug: string): FreeTool | undefined {
  return FREE_TOOLS.find((t) => t.slug === slug);
}

/** Document generators now live in FREE_TOOLS (DOC_ENTRIES) and use the standard tool page. Kept for callers. */
export const DOC_TOOLS: { slug: string; name: string; icon: string; category: FreeToolCategory; description: string }[] = [];
