/**
 * Amazon.in digital-products showcase for ebenezerdigital.store.
 * Every ASIN below was checked on amazon.in (product page returned 200 with the matching title)
 * on 9 Oct 2026. Never add an ASIN that has not been opened on amazon.in first.
 * No prices, ratings or Amazon product images: those change and may only come from the
 * Product Advertising API, which the account does not have yet.
 */
export const AMAZON_TAG = "ebenezerdigit-21";

export const amazonUrl = (asin: string) => `https://www.amazon.in/dp/${asin}?tag=${AMAZON_TAG}`;

export const AFFILIATE_DISCLOSURE =
  "As an Amazon Associate, Ebenezer Digital earns from qualifying purchases. Links marked “Amazon.in” are affiliate links: the price you pay is the same, and Amazon pays us a small commission. We do not get paid to include any product, and prices and availability are shown only on Amazon.in.";

export type AmazonGroup = "kindle" | "learn" | "audible" | "software" | "gift-cards";

export type AmazonPick = {
  asin: string;
  title: string;
  by?: string;
  format: string;
  group: AmazonGroup;
  note: string;
};

export const AMAZON_GROUPS: { id: AmazonGroup; label: string; intro: string }[] = [
  {
    id: "kindle",
    label: "Kindle eBooks",
    intro: "Delivered to the free Kindle app on any phone, tablet or PC. No device needed.",
  },
  {
    id: "learn",
    label: "Learn to code (Kindle)",
    intro:
      "Amazon.in does not sell video courses, so these are the two programming books we hand to every new developer on our team.",
  },
  {
    id: "audible",
    label: "Audible audiobooks",
    intro: "Listen on the Audible app. Good for commutes, and the same titles as the Kindle list.",
  },
  {
    id: "software",
    label: "Software and security",
    intro: "Genuine licences sold on Amazon.in. Most are delivered as a key by email.",
  },
  {
    id: "gift-cards",
    label: "Digital gift cards",
    intro: "Delivered by email or SMS within minutes. Useful for last-minute gifts and team rewards.",
  },
];

export const AMAZON_PICKS: AmazonPick[] = [
  // Kindle
  { asin: "B01N5AX61W", title: "Atomic Habits", by: "James Clear", format: "Kindle eBook", group: "kindle",
    note: "Small, repeatable changes instead of big resolutions. The most practical habit book we know." },
  { asin: "B07XVKCFPF", title: "Atomic Habits (Tamil Edition)", by: "James Clear", format: "Kindle eBook", group: "kindle",
    note: "The same book in Tamil, for readers who would rather not read it in English." },
  { asin: "B08FHZ5L47", title: "The Psychology of Money", by: "Morgan Housel", format: "Kindle eBook", group: "kindle",
    note: "Short chapters on why people make money decisions the way they do. Easy to read in one weekend." },
  { asin: "B073D36KNM", title: "Ikigai", by: "Héctor García and Francesc Miralles", format: "Kindle eBook", group: "kindle",
    note: "A gentle read about purpose and daily routine, popular as a gift." },
  { asin: "B07C7M8SX9", title: "Rich Dad Poor Dad", by: "Robert T. Kiyosaki", format: "Kindle eBook", group: "kindle",
    note: "A classic first book on money and assets. Read it for the ideas, not as investment advice." },
  { asin: "B07F6C99Q7", title: "Wings of Fire: An Autobiography", by: "A. P. J. Abdul Kalam", format: "Kindle eBook", group: "kindle",
    note: "Dr Kalam’s own story, from Rameswaram to India’s missile programme." },
  // Learn
  { asin: "B001GSTOAM", title: "Clean Code", by: "Robert C. Martin", format: "Kindle eBook", group: "learn",
    note: "How to write code other people can read and change. Examples are in Java but apply to any language." },
  { asin: "B0833CVYD6", title: "The Pragmatic Programmer (20th Anniversary Edition)", by: "David Thomas and Andrew Hunt", format: "Kindle eBook", group: "learn",
    note: "Habits of working developers: version control, testing, estimating, and owning your work." },
  // Audible
  { asin: "B07J1ZBCZJ", title: "Atomic Habits", by: "James Clear", format: "Audible audiobook", group: "audible",
    note: "Read by the author. Works well in short listening sessions." },
  { asin: "B0GQCKH8K3", title: "The Psychology of Money", by: "Morgan Housel", format: "Audible audiobook", group: "audible",
    note: "Each chapter stands alone, so it suits a daily commute." },
  { asin: "B0759S1XZQ", title: "Ikigai", by: "Héctor García and Francesc Miralles", format: "Audible audiobook", group: "audible",
    note: "A short, calm listen." },
  // Software
  { asin: "B08C85B28L", title: "Microsoft 365 Personal (12-month subscription)", format: "Subscription, 1 person", group: "software",
    note: "Word, Excel, PowerPoint and Outlook plus 1 TB OneDrive storage for one person." },
  { asin: "B09V6R9QZZ", title: "Microsoft Windows 11 Home (64-bit, USB)", format: "Retail licence, 1 PC", group: "software",
    note: "Boxed retail licence on a USB drive, sold as Microsoft’s full packaged product (FPP)." },
  { asin: "B07MNP9R5N", title: "Quick Heal Total Security (1 PC, 1 year)", format: "Licence key by email", group: "software",
    note: "An Indian antivirus suite with parental controls. Delivered by email, no CD." },
  { asin: "B07PQZJ6Y8", title: "K7 Total Security (1 user, 1 year)", format: "Licence key by email", group: "software",
    note: "A light Indian antivirus from Chennai that suits older PCs." },
  { asin: "B086MZCMBC", title: "Norton 360 Deluxe (3 users, 1 year)", format: "Licence key by email", group: "software",
    note: "One plan for a family’s PCs, Macs and phones, with a VPN and password manager included." },
  // Gift cards
  { asin: "B018TV9HIM", title: "Amazon Pay Gift Card (Digital)", format: "E-gift card", group: "gift-cards",
    note: "Sent by email. The person you give it to can spend it on almost anything sold on Amazon.in." },
  { asin: "B0C58R247K", title: "Amazon Pay Digital Gift Card: Birthday", format: "E-gift card", group: "gift-cards",
    note: "The same Amazon Pay balance with a birthday design." },
  { asin: "B0DNJ2B4M2", title: "Google Play Gift Card", format: "E-gift code", group: "gift-cards",
    note: "For apps, games, books and subscriptions on the Play Store. Android users only." },
];

export const pick = (asin: string): AmazonPick => {
  const p = AMAZON_PICKS.find((x) => x.asin === asin);
  if (!p) throw new Error(`Unknown ASIN ${asin}`);
  return p;
};

export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "picks"; asins: string[] }
  | { type: "tip"; text: string };

export type AmazonGuide = {
  slug: string;
  title: string;
  description: string;
  answer: string;
  updated: string;
  readMinutes: number;
  image: { src: string; alt: string; credit: string; creditUrl: string };
  blocks: GuideBlock[];
};

export const AMAZON_GUIDES: AmazonGuide[] = [
  {
    slug: "kindle-ebooks-vs-audible-audiobooks",
    title: "Kindle eBook or Audible audiobook: which should you buy?",
    description:
      "A plain comparison of Kindle eBooks and Audible audiobooks on Amazon.in: cost, where you can use them, and which one suits how you actually read.",
    answer:
      "Buy the Kindle eBook if you want to underline, look things up and read at your own pace. It is usually the cheaper format and opens in the free Kindle app on any phone or PC. Choose the Audible audiobook if most of your “reading time” is really travel or chores. If a book matters to you, owning both lets you switch between them.",
    updated: "2026-10-09",
    readMinutes: 6,
    image: {
      src: "/api/content-image/store-guide-kindle-vs-audible.webp",
      alt: "An e-reader and a pair of headphones on a wooden floor",
      credit: "CavalryLu on Pixabay",
      creditUrl: "https://pixabay.com/photos/ebook-headphone-relax-leisure-cozy-5066154/",
    },
    blocks: [
      { type: "h2", text: "You do not need a Kindle device" },
      { type: "p", text: "This is the most common confusion. A Kindle eBook bought on Amazon.in opens in the free Kindle app on Android, iPhone, Windows and Mac. A Kindle e-reader is nicer on the eyes for long sessions, but it is optional." },
      { type: "p", text: "Audible works the same way: you listen in the Audible app, which is also free. Both apps keep your place across devices, so you can start on your phone and carry on from your laptop." },
      { type: "h2", text: "How the two formats compare" },
      { type: "ul", items: [
        "Cost: on Amazon.in the Kindle edition is usually the cheaper of the two. Check both prices on the product page, because offers change often.",
        "Speed: most people read faster than a narrator speaks. A 6-hour audiobook is often a 3 to 4-hour read.",
        "Notes: Kindle lets you highlight, add notes and search the whole book. Audible only offers bookmarks and clips.",
        "Attention: audio is easy to drift away from. If you rewind a lot, the book probably needs your full attention.",
        "Languages: many popular titles have Kindle editions in Tamil, Hindi, Malayalam and Marathi. Audiobooks in Indian languages are fewer.",
      ] },
      { type: "h2", text: "Which one fits how you read" },
      { type: "p", text: "Think about when you will actually get through the book, not when you hope to." },
      { type: "ul", items: [
        "Long commute or lots of driving: Audible. Time you could not use otherwise becomes reading time.",
        "Study or work books: Kindle. You will want to search, highlight and come back to specific pages.",
        "Stories and memoirs: either works. Audiobooks read by the author, like Atomic Habits, are especially good.",
        "Reading in your own language: Kindle, because the Indian-language catalogue is much bigger.",
      ] },
      { type: "h2", text: "Good books to start with in each format" },
      { type: "p", text: "These titles are available in both formats on Amazon.in, so you can try the one you prefer." },
      { type: "picks", asins: ["B01N5AX61W", "B07J1ZBCZJ", "B08FHZ5L47", "B0GQCKH8K3", "B073D36KNM", "B07XVKCFPF"] },
      { type: "h2", text: "Before you buy" },
      { type: "ol", items: [
        "Check the format line under the title on Amazon. It should say “Kindle Edition” or “Audible Audiobook”, not paperback.",
        "Open “Read sample” or “Listen to sample”. A narrator you dislike can ruin a good book.",
        "Look at the length: pages for Kindle, hours and minutes for Audible.",
        "If you plan to read many books, compare the price with a Kindle Unlimited or Audible membership on Amazon.in.",
      ] },
      { type: "tip", text: "Not sure yet? Read the free Kindle sample first. If you finish it and want more, that tells you which format you will actually stick with." },
    ],
  },
  {
    slug: "software-for-a-new-home-pc",
    title: "What software does a new home PC actually need?",
    description:
      "A short buying guide for Windows, Microsoft 365 and antivirus on Amazon.in: what is essential, what is optional, and how to avoid fake licence keys.",
    answer:
      "Most new laptops already include Windows and the free Microsoft Defender antivirus, so you may only need an office suite. Buy Microsoft 365 if you use Word or Excel regularly or want cloud backup. Add a paid security suite like Quick Heal, K7 or Norton if children use the PC, if you want parental controls, or if several family devices need one plan. Avoid very cheap “lifetime” keys.",
    updated: "2026-10-09",
    readMinutes: 7,
    image: {
      src: "/api/content-image/store-guide-home-pc-software.webp",
      alt: "A laptop and mouse on a desk in a home office",
      credit: "markusspiske on Pixabay",
      creditUrl: "https://pixabay.com/photos/office-home-office-creative-apple-581131/",
    },
    blocks: [
      { type: "h2", text: "Check what came with the PC first" },
      { type: "p", text: "Open Settings, then System, then About. If it shows Windows 11 Home and says Windows is activated, you do not need to buy Windows. Almost every laptop sold in India comes this way." },
      { type: "p", text: "Many laptops also include a one-time Office Home & Student licence. Look for an Office or Microsoft 365 tile in the Start menu before you buy one." },
      { type: "h2", text: "Windows: only when building or reinstalling" },
      { type: "p", text: "You need a Windows licence if you assemble your own PC, replace a failed drive in an old machine, or move from an unlicensed copy. Buy a retail licence from Microsoft or a listing clearly sold as Microsoft’s full packaged product." },
      { type: "picks", asins: ["B09V6R9QZZ"] },
      { type: "h2", text: "Office apps: Microsoft 365 or free alternatives" },
      { type: "p", text: "Microsoft 365 Personal gives one person the desktop Word, Excel, PowerPoint and Outlook apps, plus 1 TB of OneDrive storage. That storage is the part people underrate: photos and documents are backed up automatically, so a stolen or broken laptop does not take your files with it." },
      { type: "p", text: "If you only open the odd document, the free Word and Excel on the web, Google Docs or LibreOffice will be enough." },
      { type: "picks", asins: ["B08C85B28L"] },
      { type: "h2", text: "Antivirus: when the free one is not enough" },
      { type: "p", text: "Microsoft Defender is built into Windows and is good enough for careful adults. A paid suite earns its price in a few situations:" },
      { type: "ul", items: [
        "Children use the PC and you want web filtering and screen-time limits.",
        "Several family members need one plan that also covers phones and Macs.",
        "You want extras in one place, such as a VPN, a password manager or dark-web alerts.",
        "The PC is older and you want a lighter suite with local Indian support.",
      ] },
      { type: "picks", asins: ["B07MNP9R5N", "B07PQZJ6Y8", "B086MZCMBC"] },
      { type: "h2", text: "How to avoid fake licence keys" },
      { type: "ol", items: [
        "Be wary of “lifetime” Windows or Office keys at a fraction of the normal price. They are often volume or resold keys that can be switched off later.",
        "Read the seller name on the listing. Prefer the brand itself or a listing fulfilled by Amazon.",
        "Check that the device count and duration (for example 1 PC, 1 year) match what you need. Renewal and new-user packs are different products.",
        "Redeem the key on the brand’s own website, such as microsoft.com/redeem, and keep the order email.",
      ] },
      { type: "tip", text: "One paid suite is enough. Running two antivirus programs at once slows the PC down and can make them block each other." },
    ],
  },
  {
    slug: "digital-gift-cards-amazon-pay-google-play",
    title: "Amazon Pay or Google Play gift card: which digital gift to send",
    description:
      "How digital gift cards on Amazon.in work, when to choose Amazon Pay or Google Play, and the gift card scams to watch for.",
    answer:
      "Send an Amazon Pay gift card when you want the person to choose almost anything: it covers most of Amazon.in, and many bill payments and partner apps too. Send a Google Play gift card only when you know they want apps, games or subscriptions on an Android phone. Both arrive by email within minutes. Never buy a gift card because a caller or message asks you to pay with one.",
    updated: "2026-10-09",
    readMinutes: 5,
    image: {
      src: "/api/content-image/store-guide-digital-gift-cards.webp",
      alt: "A dark wrapped gift box tied with a teal ribbon on a wooden table",
      credit: "image4you on Pixabay",
      creditUrl: "https://pixabay.com/photos/gift-present-wood-package-gift-box-1420830/",
    },
    blocks: [
      { type: "h2", text: "How a digital gift card works" },
      { type: "p", text: "You choose an amount, enter the person’s email address or mobile number, and add a short message. Amazon sends them a code. They add it to their own account, and the balance sits there until they spend it." },
      { type: "p", text: "Nothing is posted, so it works for birthdays you remembered late, staff rewards and relatives in another city." },
      { type: "h2", text: "Amazon Pay gift card: the flexible choice" },
      { type: "ul", items: [
        "Can be spent on almost anything sold on Amazon.in.",
        "The balance can also pay for things like mobile recharges and bills inside Amazon Pay.",
        "Has a validity period, shown on the product page, so mention it in your message.",
        "Comes in occasion designs, such as birthday, with the same balance.",
      ] },
      { type: "picks", asins: ["B018TV9HIM", "B0C58R247K"] },
      { type: "h2", text: "Google Play gift card: for Android users" },
      { type: "p", text: "A Google Play code adds balance to a Google account. It can pay for apps, games, in-app purchases, eBooks and subscriptions such as YouTube Premium on Android. It cannot be used on an iPhone, and it cannot be spent on Amazon." },
      { type: "picks", asins: ["B0DNJ2B4M2"] },
      { type: "h2", text: "Which one to send" },
      { type: "ul", items: [
        "You do not know what they want: Amazon Pay.",
        "A teenager who plays mobile games on Android: Google Play.",
        "Office rewards for a mixed team: Amazon Pay, because it works for everyone.",
        "Someone with an iPhone: Amazon Pay. Google Play codes will not help them.",
      ] },
      { type: "h2", text: "Gift card scams to watch for" },
      { type: "p", text: "Gift cards are the payment scammers ask for most, because a code cannot be reversed once it is shared." },
      { type: "ol", items: [
        "No bank, government office, courier or tech-support company will ever ask you to pay with a gift card.",
        "Never read a gift card code out over the phone or send a photo of it to anyone except the person it is for.",
        "Double-check the recipient’s email or number. A code sent to the wrong address is hard to recover.",
        "Buy only from the official Amazon.in listing, not from people reselling codes at a discount.",
      ] },
      { type: "tip", text: "Schedule the delivery date when you buy, so the code lands on the birthday morning rather than the day you remembered." },
    ],
  },
];
