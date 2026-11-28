import type { SeoLocale } from "@/lib/site-url";
import { PACKAGES, type Package } from "@/lib/services-pro";

export type FriendCopy = {
  lead: string;
  body: string;
  /** One short line for the home services section. */
  homeLine: string;
  talk: string;
  planName: string;
  planFor: string;
  planIncludes: string[];
  planSuffix: string;
  adsName: string;
  adsFor: string;
  adsIncludes: string[];
  adsSuffix: string;
  adsDetail: string;
  startsAround: string;
  pricingNote: string;
};

const EN: FriendCopy = {
  lead: "Not just a vendor. Your digital friend.",
  body: "We don't stop at the task you give us. We work with you every day until your idea reaches real customers. Pay what feels fair.",
  homeLine: "Not just a vendor. Your digital friend. We stay until your idea reaches real customers.",
  talk: "Talk to us",
  planName: "One plan, everything",
  planFor: "SEO, AI search, social ads, your website and content. We stay with you. The price is not fixed.",
  planIncludes: [
    "SEO and AI search (GEO)",
    "Website and content",
    "Social ads, when you need them",
    "We stay until real customers find you",
  ],
  planSuffix: "/month",
  adsName: "Facebook & Instagram ads",
  adsFor: "We run the campaign with you. Others often charge about ₹1,000. We start at ₹200 per campaign.",
  adsIncludes: ["Campaign setup and targeting", "Help with the creative", "Ad spend is paid to Meta, not to us"],
  adsSuffix: " per campaign",
  adsDetail: "Ads service details",
  startsAround: "Starts around",
  pricingNote: "About $100 a month, or the same in your currency. Pay what feels fair for the results. Talk to us and we will make it work.",
};

const COPY: Record<string, FriendCopy> = {
  en: EN,
  ta: {
    lead: "வெறும் விற்பனையாளர் அல்ல. உங்கள் டிஜிட்டல் நண்பர்.",
    body: "நீங்கள் சொன்ன வேலையோடு நாங்கள் நிற்க மாட்டோம். உங்கள் யோசனை உண்மையான வாடிக்கையாளரை அடையும் வரை ஒவ்வொரு நாளும் உங்களுடன் இருப்போம். நியாயம் என்று தோன்றுவதைக் கொடுங்கள்.",
    homeLine: "வெறும் விற்பனையாளர் அல்ல. உங்கள் டிஜிட்டல் நண்பர். உங்கள் யோசனை வாடிக்கையாளரை அடையும் வரை நாங்கள் இருக்கிறோம்.",
    talk: "எங்களிடம் பேசுங்கள்",
    planName: "ஒரே திட்டம், எல்லாம்",
    planFor: "SEO, AI தேடல், சமூக விளம்பரம், இணையதளம், உள்ளடக்கம். நாங்கள் உங்களுடன் இருப்போம். விலை நிலையானதல்ல.",
    planIncludes: ["SEO மற்றும் AI தேடல் (GEO)", "இணையதளம் மற்றும் உள்ளடக்கம்", "தேவைப்பட்டால் சமூக விளம்பரம்", "உண்மையான வாடிக்கையாளர் வரும் வரை நாங்கள் இருக்கிறோம்"],
    planSuffix: "/மாதம்",
    adsName: "Facebook & Instagram விளம்பரம்",
    adsFor: "பிரச்சாரத்தை உங்களுடன் நடத்துவோம். பலர் சுமார் ₹1,000 வாங்குகிறார்கள். நாங்கள் ஒரு பிரச்சாரத்துக்கு ₹200 முதல்.",
    adsIncludes: ["பிரச்சார அமைப்பும் இலக்கும்", "பட உதவி", "விளம்பரச் செலவு Meta-வுக்கு, எங்களுக்கு அல்ல"],
    adsSuffix: " / பிரச்சாரம்",
    adsDetail: "விளம்பர சேவை விவரம்",
    startsAround: "சுமார் இதிலிருந்து",
    pricingNote: "மாதம் சுமார் $100, அல்லது உங்கள் நாணயத்தில் அதே அளவு. பலனுக்கு நியாயம் என்று தோன்றுவதைக் கொடுங்கள். பேசுங்கள், நாங்கள் சரிசெய்கிறோம்.",
  },
  hi: {
    lead: "सिर्फ एक विक्रेता नहीं. आपका डिजिटल दोस्त.",
    body: "हम आपके दिए काम पर रुकते नहीं. जब तक आपका विचार असली ग्राहकों तक नहीं पहुँचता, हम हर दिन आपके साथ रहते हैं. जो उचित लगे, वही दें.",
    homeLine: "सिर्फ एक विक्रेता नहीं. आपका डिजिटल दोस्त. आपके विचार के असली ग्राहकों तक पहुँचने तक हम साथ हैं.",
    talk: "हमसे बात करें",
    planName: "एक प्लान, सब कुछ",
    planFor: "SEO, AI सर्च, सोशल ऐड, वेबसाइट और कंटेंट. हम आपके साथ रहते हैं. कीमत तय नहीं है.",
    planIncludes: ["SEO और AI सर्च (GEO)", "वेबसाइट और कंटेंट", "ज़रूरत हो तो सोशल ऐड", "असली ग्राहक मिलें तब तक हम साथ हैं"],
    planSuffix: "/महीना",
    adsName: "Facebook और Instagram ऐड",
    adsFor: "कैंपेन हम आपके साथ चलाते हैं. दूसरे अक्सर करीब ₹1,000 लेते हैं. हम ₹200 प्रति कैंपेन से शुरू करते हैं.",
    adsIncludes: ["कैंपेन सेटअप और टार्गेटिंग", "क्रिएटिव में मदद", "ऐड खर्च Meta को जाता है, हमें नहीं"],
    adsSuffix: " प्रति कैंपेन",
    adsDetail: "ऐड सेवा का विवरण",
    startsAround: "लगभग यहाँ से",
    pricingNote: "करीब $100 एक महीना, या आपकी मुद्रा में उतना ही. नतीजे के लिए जो उचित लगे, वही दें. बात करें, हम रास्ता निकालेंगे.",
  },
  ml: {
    lead: "വെറുമൊരു വിൽപ്പനക്കാരനല്ല. നിങ്ങളുടെ ഡിജിറ്റൽ സുഹൃത്ത്.",
    body: "നിങ്ങൾ തന്ന ജോലിയിൽ ഞങ്ങൾ നിൽക്കില്ല. നിങ്ങളുടെ ആശയം യഥാർത്ഥ ഉപഭോക്താക്കളിൽ എത്തുംവരെ ഞങ്ങൾ എല്ലാ ദിവസവും കൂടെയുണ്ടാകും. ന്യായമെന്ന് തോന്നുന്നത് നൽകുക.",
    homeLine: "വെറുമൊരു വിൽപ്പനക്കാരനല്ല. നിങ്ങളുടെ ഡിജിറ്റൽ സുഹൃത്ത്. ആശയം ഉപഭോക്താക്കളിൽ എത്തുംവരെ ഞങ്ങൾ കൂടെയുണ്ട്.",
    talk: "ഞങ്ങളോട് സംസാരിക്കൂ",
    planName: "ഒരു പ്ലാൻ, എല്ലാം",
    planFor: "SEO, AI തിരയൽ, സോഷ്യൽ പരസ്യം, വെബ്സൈറ്റ്, ഉള്ളടക്കം. ഞങ്ങൾ കൂടെയുണ്ടാകും. വില നിശ്ചിതമല്ല.",
    planIncludes: ["SEOയും AI തിരയലും (GEO)", "വെബ്സൈറ്റും ഉള്ളടക്കവും", "വേണമെങ്കിൽ സോഷ്യൽ പരസ്യം", "യഥാർത്ഥ ഉപഭോക്താവ് വരുംവരെ ഞങ്ങൾ ഉണ്ട്"],
    planSuffix: "/മാസം",
    adsName: "Facebook & Instagram പരസ്യം",
    adsFor: "ക്യാമ്പെയ്ൻ ഞങ്ങൾ നിങ്ങളോടൊപ്പം നടത്തും. മറ്റുള്ളവർ പലപ്പോഴും ഏകദേശം ₹1,000 വാങ്ങും. ഞങ്ങൾ ഒരു ക്യാമ്പെയ്ന് ₹200 മുതൽ.",
    adsIncludes: ["ക്യാമ്പെയ്ൻ സജ്ജീകരണവും ടാർഗെറ്റിംഗും", "ക്രിയേറ്റീവ് സഹായം", "പരസ്യച്ചെലവ് Metaയ്ക്ക്, ഞങ്ങൾക്കല്ല"],
    adsSuffix: " / ക്യാമ്പെയ്ൻ",
    adsDetail: "പരസ്യ സേവന വിശദാംശം",
    startsAround: "ഏകദേശം ഇവിടെ നിന്ന്",
    pricingNote: "മാസം ഏകദേശം $100, അല്ലെങ്കിൽ നിങ്ങളുടെ കറൻസിയിൽ അത്രയും. ഫലത്തിന് ന്യായമെന്ന് തോന്നുന്നത് നൽകുക. സംസാരിക്കൂ, ഞങ്ങൾ ശരിയാക്കും.",
  },
  te: {
    lead: "కేవలం విక్రేత కాదు. మీ డిజిటల్ స్నేహితుడు.",
    body: "మీరు చెప్పిన పనితో మేము ఆగము. మీ ఆలోచన నిజమైన కస్టమర్లకు చేరే వరకు ప్రతి రోజు మీతో ఉంటాం. న్యాయంగా అనిపించినది ఇవ్వండి.",
    homeLine: "కేవలం విక్రేత కాదు. మీ డిజిటల్ స్నేహితుడు. ఆలోచన కస్టమర్లకు చేరే వరకు మేము ఉంటాం.",
    talk: "మాతో మాట్లాడండి",
    planName: "ఒకే ప్లాన్, అంతా",
    planFor: "SEO, AI సెర్చ్, సోషల్ యాడ్స్, వెబ్‌సైట్, కంటెంట్. మేము మీతో ఉంటాం. ధర స్థిరం కాదు.",
    planIncludes: ["SEO మరియు AI సెర్చ్ (GEO)", "వెబ్‌సైట్ మరియు కంటెంట్", "కావాలంటే సోషల్ యాడ్స్", "నిజమైన కస్టమర్ వచ్చే వరకు మేము ఉంటాం"],
    planSuffix: "/నెల",
    adsName: "Facebook & Instagram యాడ్స్",
    adsFor: "ప్రచారాన్ని మీతో కలిసి నడుపుతాం. చాలామంది దాదాపు ₹1,000 తీసుకుంటారు. మేము ఒక ప్రచారానికి ₹200 నుండి.",
    adsIncludes: ["ప్రచార సెటప్ మరియు టార్గెటింగ్", "క్రియేటివ్ సహాయం", "యాడ్ ఖర్చు Metaకి, మాకు కాదు"],
    adsSuffix: " / ప్రచారం",
    adsDetail: "యాడ్స్ సేవ వివరం",
    startsAround: "దాదాపు ఇక్కడి నుండి",
    pricingNote: "నెలకు దాదాపు $100, లేదా మీ కరెన్సీలో అంతే. ఫలితానికి న్యాయంగా అనిపించినది ఇవ్వండి. మాట్లాడండి, మేము సర్దుబాటు చేస్తాం.",
  },
  kn: {
    lead: "ಕೇವಲ ಮಾರಾಟಗಾರನಲ್ಲ. ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಸ್ನೇಹಿತ.",
    body: "ನೀವು ಕೊಟ್ಟ ಕೆಲಸದಲ್ಲಿ ನಾವು ನಿಲ್ಲುವುದಿಲ್ಲ. ನಿಮ್ಮ ಆಲೋಚನೆ ನಿಜವಾದ ಗ್ರಾಹಕರನ್ನು ತಲುಪುವವರೆಗೆ ಪ್ರತಿ ದಿನ ನಿಮ್ಮೊಂದಿಗೆ ಇರುತ್ತೇವೆ. ನ್ಯಾಯವೆಂದು ತೋರುವುದನ್ನು ಕೊಡಿ.",
    homeLine: "ಕೇವಲ ಮಾರಾಟಗಾರನಲ್ಲ. ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಸ್ನೇಹಿತ. ಆಲೋಚನೆ ಗ್ರಾಹಕರನ್ನು ತಲುಪುವವರೆಗೆ ನಾವು ಇರುತ್ತೇವೆ.",
    talk: "ನಮ್ಮೊಂದಿಗೆ ಮಾತನಾಡಿ",
    planName: "ಒಂದೇ ಯೋಜನೆ, ಎಲ್ಲವೂ",
    planFor: "SEO, AI ಹುಡುಕಾಟ, ಸಾಮಾಜಿಕ ಜಾಹೀರಾತು, ವೆಬ್‌ಸೈಟ್, ವಿಷಯ. ನಾವು ನಿಮ್ಮೊಂದಿಗೆ ಇರುತ್ತೇವೆ. ಬೆಲೆ ನಿಗದಿಯಲ್ಲ.",
    planIncludes: ["SEO ಮತ್ತು AI ಹುಡುಕಾಟ (GEO)", "ವೆಬ್‌ಸೈಟ್ ಮತ್ತು ವಿಷಯ", "ಬೇಕಾದರೆ ಸಾಮಾಜಿಕ ಜಾಹೀರಾತು", "ನಿಜವಾದ ಗ್ರಾಹಕ ಬರುವವರೆಗೆ ನಾವು ಇರುತ್ತೇವೆ"],
    planSuffix: "/ತಿಂಗಳು",
    adsName: "Facebook & Instagram ಜಾಹೀರಾತು",
    adsFor: "ಪ್ರಚಾರವನ್ನು ನಿಮ್ಮೊಂದಿಗೆ ನಡೆಸುತ್ತೇವೆ. ಬೇರೆಯವರು ಸಾಮಾನ್ಯವಾಗಿ ಸುಮಾರು ₹1,000 ತೆಗೆದುಕೊಳ್ಳುತ್ತಾರೆ. ನಾವು ಒಂದು ಪ್ರಚಾರಕ್ಕೆ ₹200 ರಿಂದ.",
    adsIncludes: ["ಪ್ರಚಾರ ಸೆಟಪ್ ಮತ್ತು ಗುರಿ", "ಕ್ರಿಯೇಟಿವ್ ಸಹಾಯ", "ಜಾಹೀರಾತು ಖರ್ಚು Meta ಗೆ, ನಮಗಲ್ಲ"],
    adsSuffix: " / ಪ್ರಚಾರ",
    adsDetail: "ಜಾಹೀರಾತು ಸೇವೆ ವಿವರ",
    startsAround: "ಸುಮಾರು ಇಲ್ಲಿಂದ",
    pricingNote: "ತಿಂಗಳಿಗೆ ಸುಮಾರು $100, ಅಥವಾ ನಿಮ್ಮ ಕರೆನ್ಸಿಯಲ್ಲಿ ಅಷ್ಟೇ. ಫಲಿತಾಂಶಕ್ಕೆ ನ್ಯಾಯವೆಂದು ತೋರುವುದನ್ನು ಕೊಡಿ. ಮಾತನಾಡಿ, ನಾವು ಹೊಂದಿಸುತ್ತೇವೆ.",
  },
  ar: {
    lead: "لسنا مجرد بائع. نحن صديقك الرقمي.",
    body: "لا نتوقف عند المهمة التي تعطينا إياها. نبقى معك كل يوم حتى تصل فكرتك إلى زبائن حقيقيين. ادفع ما تراه عادلاً.",
    homeLine: "لسنا مجرد بائع. نحن صديقك الرقمي. نبقى حتى تصل فكرتك إلى زبائن حقيقيين.",
    talk: "تحدث معنا",
    planName: "خطة واحدة، كل شيء",
    planFor: "تحسين البحث، والبحث بالذكاء، وإعلانات التواصل، والموقع، والمحتوى. نبقى معك. السعر غير ثابت.",
    planIncludes: ["تحسين البحث والبحث بالذكاء (GEO)", "الموقع والمحتوى", "إعلانات التواصل حين تحتاجها", "نبقى حتى يجدك زبائن حقيقيون"],
    planSuffix: "/شهر",
    adsName: "إعلانات فيسبوك وإنستغرام",
    adsFor: "ندير الحملة معك. كثيرون يأخذون نحو ₹1,000. نبدأ من ₹200 للحملة.",
    adsIncludes: ["إعداد الحملة والاستهداف", "مساعدة في التصميم", "ميزانية الإعلان تذهب إلى Meta، لا إلينا"],
    adsSuffix: " للحملة",
    adsDetail: "تفاصيل خدمة الإعلانات",
    startsAround: "يبدأ تقريبًا من",
    pricingNote: "نحو $100 في الشهر، أو ما يعادلها بعملتك. ادفع ما يبدو عادلاً مقابل النتيجة. تحدث معنا وسنجد طريقة.",
  },
  fr: {
    lead: "Pas seulement un prestataire. Votre ami numérique.",
    body: "On ne s'arrête pas à la tâche que vous nous donnez. On reste avec vous chaque jour, jusqu'à ce que votre idée trouve de vrais clients. Payez ce qui vous semble juste.",
    homeLine: "Pas seulement un prestataire. Votre ami numérique. On reste jusqu'à ce que votre idée trouve de vrais clients.",
    talk: "Parlez-nous",
    planName: "Un seul forfait, tout",
    planFor: "SEO, recherche IA, pubs sociales, site et contenu. On reste avec vous. Le prix n'est pas fixe.",
    planIncludes: ["SEO et recherche IA (GEO)", "Site et contenu", "Pubs sociales, si vous en avez besoin", "On reste jusqu'à de vrais clients"],
    planSuffix: "/mois",
    adsName: "Pubs Facebook et Instagram",
    adsFor: "On mène la campagne avec vous. Beaucoup demandent environ ₹1 000. Nous, à partir de ₹200 par campagne.",
    adsIncludes: ["Mise en place et ciblage", "Aide pour le visuel", "Le budget pub va à Meta, pas à nous"],
    adsSuffix: " par campagne",
    adsDetail: "Détail du service pubs",
    startsAround: "À partir d'environ",
    pricingNote: "Environ 100 $ par mois, ou l'équivalent dans votre monnaie. Payez ce qui semble juste pour le résultat. Parlez-nous, on s'arrangera.",
  },
  de: {
    lead: "Nicht nur ein Anbieter. Dein digitaler Freund.",
    body: "Wir hören nicht bei der Aufgabe auf, die du uns gibst. Wir bleiben jeden Tag bei dir, bis deine Idee echte Kunden erreicht. Zahle, was sich fair anfühlt.",
    homeLine: "Nicht nur ein Anbieter. Dein digitaler Freund. Wir bleiben, bis deine Idee echte Kunden erreicht.",
    talk: "Sprich mit uns",
    planName: "Ein Plan, alles",
    planFor: "SEO, KI-Suche, Social Ads, Website und Inhalt. Wir bleiben bei dir. Der Preis ist nicht fest.",
    planIncludes: ["SEO und KI-Suche (GEO)", "Website und Inhalt", "Social Ads, wenn du sie brauchst", "Wir bleiben, bis echte Kunden kommen"],
    planSuffix: "/Monat",
    adsName: "Facebook- und Instagram-Ads",
    adsFor: "Wir führen die Kampagne mit dir. Andere nehmen oft etwa ₹1.000. Wir starten bei ₹200 pro Kampagne.",
    adsIncludes: ["Kampagne einrichten und ausrichten", "Hilfe beim Motiv", "Das Anzeigenbudget geht an Meta, nicht an uns"],
    adsSuffix: " pro Kampagne",
    adsDetail: "Details zum Anzeigen-Service",
    startsAround: "Beginnt ungefähr bei",
    pricingNote: "Etwa 100 $ im Monat, oder dasselbe in deiner Währung. Zahle, was sich für das Ergebnis fair anfühlt. Sprich mit uns, wir finden einen Weg.",
  },
  es: {
    lead: "No solo un proveedor. Tu amigo digital.",
    body: "No paramos en la tarea que nos das. Trabajamos contigo cada día hasta que tu idea llega a clientes de verdad. Paga lo que te parezca justo.",
    homeLine: "No solo un proveedor. Tu amigo digital. Seguimos hasta que tu idea llega a clientes de verdad.",
    talk: "Habla con nosotros",
    planName: "Un plan, todo",
    planFor: "SEO, búsqueda con IA, anuncios, web y contenido. Nos quedamos contigo. El precio no es fijo.",
    planIncludes: ["SEO y búsqueda con IA (GEO)", "Web y contenido", "Anuncios, cuando los necesites", "Seguimos hasta que lleguen clientes de verdad"],
    planSuffix: "/mes",
    adsName: "Anuncios de Facebook e Instagram",
    adsFor: "Llevamos la campaña contigo. Otros suelen cobrar unos ₹1.000. Nosotros desde ₹200 por campaña.",
    adsIncludes: ["Configuración y público", "Ayuda con la pieza", "El gasto del anuncio va a Meta, no a nosotros"],
    adsSuffix: " por campaña",
    adsDetail: "Detalle del servicio de anuncios",
    startsAround: "Empieza alrededor de",
    pricingNote: "Unos 100 $ al mes, o lo mismo en tu moneda. Paga lo que te parezca justo por el resultado. Habla con nosotros y lo hacemos posible.",
  },
};

export function friendCopy(locale: string): FriendCopy {
  return COPY[locale] || EN;
}

export function friendPackages(locale: string): Package[] {
  const c = friendCopy(locale);
  return PACKAGES.map((p) =>
    p.id === "ads"
      ? { ...p, name: c.adsName, for: c.adsFor, includes: c.adsIncludes, priceSuffix: c.adsSuffix, detailLabel: c.adsDetail }
      : { ...p, name: c.planName, for: c.planFor, includes: c.planIncludes, priceSuffix: c.planSuffix }
  );
}

export function friendLocale(locale: string): SeoLocale {
  return (COPY[locale] ? locale : "en") as SeoLocale;
}
