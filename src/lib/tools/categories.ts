import type { CategoryBundle, CategoryI18n, CategoryId } from "./types";
import type { Locale } from "@/lib/i18n";

export const categoryOrder: CategoryId[] = [
  "compression",
  "conversion",
  "editing",
  "ai",
  "generation",
  "metadata",
  "pdf",
  "text",
  "calculators",
  "time",
  "media",
  "design",
  "developer",
  "api",
  "security",
  "network"
];

const tr: CategoryBundle = {
  compression: {
    name: "Sıkıştırma",
    short: "Daha küçük dosyalar",
    description: "Görseli, SVG'yi ve PDF'i kaliteden ödün vermeden küçültün."
  },
  conversion: {
    name: "Dönüştürme",
    short: "Format değiştirme",
    description: "Bir formattan diğerine: PNG, JPG, WebP, AVIF, HEIC, PDF, ICO, SVG."
  },
  editing: {
    name: "Düzenleme",
    short: "Boyut, kesim, efekt",
    description: "Yeniden boyutlandırın, kesin, döndürün, pixelart üretin, filtre uygulayın."
  },
  ai: {
    name: "AI Araçları",
    short: "Tarayıcıda yapay zekâ",
    description: "Arkaplan kaldırma, upscale, OCR — model tarayıcınıza inip orada çalışır."
  },
  generation: {
    name: "Üretim",
    short: "Yeni içerik üret",
    description: "QR kod, barkod, rastgele sayı ve metin, palet, mockup, ASCII art, OG görsel."
  },
  metadata: {
    name: "Meta & Animasyon",
    short: "EXIF ve GIF",
    description: "EXIF okuma/temizleme, GIF üretme/parçalama."
  },
  developer: {
    name: "Geliştirici",
    short: "JSON, Base64, hash, regex",
    description: "JSON formatla, Base64 / URL / JWT decode et, hash & UUID üret, regex test et, renkleri çevir."
  },
  pdf: {
    name: "PDF Araçları",
    short: "Birleştir, böl, döndür",
    description: "PDF'leri birleştir, böl, döndür, sırala, kilit kaldır, metin çıkart — hepsi tarayıcıda."
  },
  design: {
    name: "Tasarım Yardımcıları",
    short: "Gradient, gölge, kontrast",
    description: "Gradient / box-shadow / radius / cubic-bezier üret, WCAG kontrast & renk körlüğü simülasyonu."
  },
  media: {
    name: "Video & Ses",
    short: "ffmpeg.wasm tarayıcıda",
    description: "Video sıkıştır, kırp, GIF'e dönüştür; ses ayıkla, sesi mp3'e çevir — hepsi ffmpeg.wasm ile cihazında."
  },
  api: {
    name: "API & HTTP",
    short: "Postman-lite tarayıcıda",
    description: "HTTP request builder, cURL ↔ fetch converter, GraphQL playground, WebSocket tester ve status code referansı."
  },
  security: {
    name: "Güvenlik",
    short: "Şifre, TOTP, AES",
    description: "Password generator + güç metresi, TOTP/2FA, bcrypt hash, AES-GCM şifreleme — Web Crypto'yla tarayıcıda."
  },
  network: {
    name: "Ağ & Sysadmin",
    short: "IP, DNS, cron",
    description: "IP/CIDR hesaplayıcı, DoH üzerinden DNS lookup, cron expression builder, Unix timestamp dönüştürücü."
  },
  text: {
    name: "Metin",
    short: "Sayma, temizleme, dönüştürme",
    description: "Kelime sayın, metni temizleyin, satırları sıralayın, büyük küçük harfi ve kodlamayı değiştirin, süslü yazı üretin, Markdown düzenleyin."
  },
  calculators: {
    name: "Hesaplayıcılar",
    short: "Finans, tarih, birim, sağlık",
    description: "KDV, kredi ve faizden yüzde, tarih ve birim çevirmeye, sağlık ve tasarım ölçülerine kadar her şeyi tarayıcıda hesaplayın."
  },
  time: {
    name: "Zaman",
    short: "Kronometre, sayaç, dünya saati",
    description: "Kronometre, geri sayım, pomodoro, bir tarihe kalan süre ve dünya saati; hepsi tarayıcıda, kurulum yok."
  }
};

const en: CategoryBundle = {
  compression: {
    name: "Compression",
    short: "Smaller files",
    description: "Shrink images, SVG and PDF without losing quality."
  },
  conversion: {
    name: "Conversion",
    short: "Format swap",
    description: "Move between PNG, JPG, WebP, AVIF, HEIC, PDF, ICO, SVG."
  },
  editing: {
    name: "Editing",
    short: "Resize, crop, filter",
    description: "Resize, crop, rotate, build pixelart, apply filters and watermarks."
  },
  ai: {
    name: "AI Tools",
    short: "On-device intelligence",
    description: "Background removal, upscaling, OCR — the model runs in your browser."
  },
  generation: {
    name: "Generation",
    short: "Generate new content",
    description: "QR codes, barcodes, random numbers and strings, palettes, device mockups, ASCII art, OG images."
  },
  metadata: {
    name: "Meta & Animation",
    short: "EXIF and GIF",
    description: "Inspect/strip EXIF, build/extract animated GIFs."
  },
  developer: {
    name: "Developer",
    short: "JSON, Base64, hash, regex",
    description: "Format JSON, decode Base64 / URL / JWT, hash & UUID, test regex, convert colors."
  },
  pdf: {
    name: "PDF Tools",
    short: "Merge, split, rotate",
    description: "Merge, split, rotate, reorder, unlock and extract text from PDFs — fully in-browser."
  },
  design: {
    name: "Design Helpers",
    short: "Gradient, shadow, contrast",
    description: "Generate gradients, box shadows, radii and cubic-beziers; check WCAG contrast and simulate colour blindness."
  },
  media: {
    name: "Video & Audio",
    short: "ffmpeg.wasm in your browser",
    description: "Compress video, trim, convert to GIF; extract audio, transcode to mp3 — all via ffmpeg.wasm on-device."
  },
  api: {
    name: "API & HTTP",
    short: "Postman-lite in the browser",
    description: "HTTP request builder, cURL ↔ fetch converter, GraphQL playground, WebSocket tester and a status-code reference."
  },
  security: {
    name: "Security",
    short: "Password, TOTP, AES",
    description: "Password generator + strength meter, TOTP/2FA, bcrypt hashing, AES-GCM encryption — all in-browser via Web Crypto."
  },
  network: {
    name: "Network & Sysadmin",
    short: "IP, DNS, cron",
    description: "IP/CIDR calculator, DNS lookup over DoH, cron expression builder, Unix timestamp converter."
  },
  text: {
    name: "Text",
    short: "Count, clean, convert",
    description: "Count words, clean and sort text, change case and encodings, generate fancy text and edit Markdown, all in your browser."
  },
  calculators: {
    name: "Calculators",
    short: "Finance, dates, units, health",
    description: "From VAT, loans and interest to percentages, dates, unit conversion, health and design units, all calculated in your browser."
  },
  time: {
    name: "Time",
    short: "Stopwatch, timers, world clock",
    description: "A stopwatch, countdown timers, pomodoro, the time left until a date and a world clock, all in your browser with nothing to install."
  }
};

const de: CategoryBundle = {
  compression: {
    name: "Komprimierung",
    short: "Kleinere Dateien",
    description: "Bilder, SVG und PDF ohne Qualitätsverlust verkleinern."
  },
  conversion: {
    name: "Konvertierung",
    short: "Format wechseln",
    description: "Zwischen PNG, JPG, WebP, AVIF, HEIC, PDF, ICO und SVG wechseln."
  },
  editing: {
    name: "Bearbeitung",
    short: "Größe, Zuschnitt, Effekt",
    description: "Skalieren, zuschneiden, drehen, Pixelart, Filter und Wasserzeichen."
  },
  ai: {
    name: "KI-Werkzeuge",
    short: "Intelligenz im Browser",
    description: "Hintergrund entfernen, Hochskalieren, OCR — Modell läuft im Browser."
  },
  generation: {
    name: "Generierung",
    short: "Neue Inhalte",
    description: "QR-Codes, Barcodes, Zufallszahlen und -texte, Paletten, Geräte-Mockups, ASCII-Art, OG-Bilder."
  },
  metadata: {
    name: "Meta & Animation",
    short: "EXIF und GIF",
    description: "EXIF lesen/entfernen, animierte GIFs erstellen/zerlegen."
  },
  developer: {
    name: "Entwickler",
    short: "JSON, Base64, Hash, Regex",
    description: "JSON formatieren, Base64 / URL / JWT dekodieren, Hash & UUID, Regex testen, Farben konvertieren."
  },
  pdf: {
    name: "PDF-Werkzeuge",
    short: "Zusammenführen, teilen, drehen",
    description: "PDFs zusammenführen, teilen, drehen, neu ordnen, entsperren und Text extrahieren — alles im Browser."
  },
  design: {
    name: "Design-Helfer",
    short: "Gradient, Schatten, Kontrast",
    description: "Gradient / Box-Shadow / Radius / Cubic-Bezier erzeugen, WCAG-Kontrast & Farbenblindheit simulieren."
  },
  media: {
    name: "Video & Audio",
    short: "ffmpeg.wasm im Browser",
    description: "Video komprimieren, schneiden, in GIF wandeln; Audio extrahieren oder als mp3 transkodieren — alles via ffmpeg.wasm."
  },
  api: {
    name: "API & HTTP",
    short: "Postman-lite im Browser",
    description: "HTTP-Request-Builder, cURL↔fetch-Konverter, GraphQL-Playground, WebSocket-Tester und Status-Code-Referenz."
  },
  security: {
    name: "Sicherheit",
    short: "Passwort, TOTP, AES",
    description: "Passwort-Generator + Stärke-Meter, TOTP/2FA, Bcrypt-Hash, AES-GCM-Verschlüsselung — im Browser via Web Crypto."
  },
  network: {
    name: "Netzwerk & Sysadmin",
    short: "IP, DNS, Cron",
    description: "IP/CIDR-Rechner, DNS-Lookup via DoH, Cron-Builder, Unix-Timestamp-Konverter."
  },
  text: {
    name: "Text",
    short: "Zählen, bereinigen, umwandeln",
    description: "Wörter zählen, Text bereinigen und sortieren, Schreibweise und Kodierung ändern, Unicode-Schriften erzeugen und Markdown bearbeiten, alles im Browser."
  },
  calculators: {
    name: "Rechner",
    short: "Finanzen, Datum, Einheiten, Gesundheit",
    description: "Von Mehrwertsteuer, Krediten und Zinsen bis zu Prozenten, Datum, Einheiten, Gesundheit und Design-Maßen, alles im Browser berechnet."
  },
  time: {
    name: "Zeit",
    short: "Stoppuhr, Timer, Weltuhr",
    description: "Stoppuhr, Countdown-Timer, Pomodoro, die Zeit bis zu einem Datum und eine Weltuhr, alles im Browser ohne Installation."
  }
};

const ar: CategoryBundle = {
  compression: {
    name: "الضغط",
    short: "ملفات أصغر",
    description: "قلّص الصور وSVG وPDF دون فقدان الجودة."
  },
  conversion: {
    name: "التحويل",
    short: "تبديل الصيغ",
    description: "بين PNG وJPG وWebP وAVIF وHEIC وPDF وICO وSVG."
  },
  editing: {
    name: "التعديل",
    short: "حجم، قص، فلتر",
    description: "تغيير الحجم، القص، التدوير، البكسل آرت، الفلاتر، العلامات المائية."
  },
  ai: {
    name: "أدوات الذكاء الاصطناعي",
    short: "الذكاء داخل المتصفح",
    description: "إزالة الخلفية، رفع الجودة، OCR — النموذج يعمل في متصفحك."
  },
  generation: {
    name: "التوليد",
    short: "محتوى جديد",
    description: "رموز QR، الباركود، أرقام ونصوص عشوائية، لوحات الألوان، نماذج الأجهزة، ASCII، صور OG."
  },
  metadata: {
    name: "الميتا والرسوم",
    short: "EXIF وGIF",
    description: "قراءة/تنظيف EXIF، إنشاء/تفكيك GIF متحرك."
  },
  developer: {
    name: "أدوات المطورين",
    short: "JSON وBase64 وHash وRegex",
    description: "تنسيق JSON، فك Base64 / URL / JWT، Hash وUUID، اختبار Regex، تحويل الألوان."
  },
  pdf: {
    name: "أدوات PDF",
    short: "دمج، تقسيم، تدوير",
    description: "دمج، تقسيم، تدوير، إعادة ترتيب، فتح، واستخراج نص من PDF — كل ذلك في المتصفح."
  },
  design: {
    name: "مساعدات التصميم",
    short: "تدرج، ظل، تباين",
    description: "توليد تدرجات / ظلال / نصف قطر / cubic-bezier، فحص تباين WCAG ومحاكاة عمى الألوان."
  },
  media: {
    name: "فيديو وصوت",
    short: "ffmpeg.wasm في المتصفح",
    description: "ضغط الفيديو، قصّ، تحويل إلى GIF؛ استخراج الصوت أو تحويله إلى mp3 — كل ذلك عبر ffmpeg.wasm على جهازك."
  },
  api: {
    name: "API و HTTP",
    short: "Postman-lite في المتصفح",
    description: "بناء طلبات HTTP، تحويل cURL ↔ fetch، ساحة GraphQL، اختبار WebSocket ومرجع رموز الحالة."
  },
  security: {
    name: "الأمان",
    short: "كلمات السر، TOTP، AES",
    description: "مولّد كلمات السر + مقياس القوة، TOTP/2FA، تجزئة Bcrypt، تشفير AES-GCM — كله في المتصفح عبر Web Crypto."
  },
  network: {
    name: "الشبكة والإدارة",
    short: "IP، DNS، cron",
    description: "حاسبة IP/CIDR، بحث DNS عبر DoH، باني cron، محوّل Unix timestamp."
  },
  text: {
    name: "النصوص",
    short: "عدّ وتنظيف وتحويل",
    description: "عدّ الكلمات، تنظيف النص وترتيبه، تغيير حالة الأحرف والترميز، إنشاء نص مزخرف وتحرير Markdown، كل ذلك في متصفحك."
  },
  calculators: {
    name: "الحاسبات",
    short: "المالية والتاريخ والوحدات والصحة",
    description: "من ضريبة القيمة المضافة والقروض والفوائد إلى النسب المئوية والتواريخ وتحويل الوحدات والصحة ووحدات التصميم، كل ذلك في متصفحك."
  },
  time: {
    name: "الوقت",
    short: "ساعة إيقاف ومؤقتات وساعة عالمية",
    description: "ساعة إيقاف ومؤقتات عد تنازلي وبومودورو والوقت المتبقي حتى تاريخ وساعة عالمية، كل ذلك في متصفحك دون تثبيت."
  }
};

export const categoryContent: Record<Locale, CategoryBundle> = { tr, en, de, ar };

export const groupOrder = [
  "count", "clean", "lines", "case", "extract", "fancy", "encode", "markdown", "finance", "business", "math", "dates", "units", "health",
  "everyday", "design", "random", "codes", "effects", "frames", "background", "json", "web", "git", "sql", "markup", "regex", "ip"
];

export const categoryGroups: Record<Locale, Record<string, string>> = {
  tr: {
    case: "Büyük küçük harf",
    lines: "Satırlar",
    clean: "Temizleme",
    extract: "Ayıklama",
    count: "Sayma ve analiz",
    fancy: "Süslü yazı",
    encode: "Kodlama ve çözme",
    markdown: "Markdown",
    finance: "Finans",
    business: "İş ve pazarlama",
    math: "Matematik",
    dates: "Tarih ve saat",
    units: "Birimler",
    health: "Sağlık",
    everyday: "Günlük",
    design: "Tasarım birimleri",
    random: "Rastgele",
    codes: "QR ve barkod",
    effects: "Efektler",
    frames: "Çerçeve ve şekil",
    background: "Arka plan",
    json: "JSON",
    web: "URL ve HTTP istekleri",
    git: "Git ve sürümler",
    sql: "SQL",
    markup: "CSS, HTML ve XML",
    regex: "Düzenli ifadeler",
    ip: "IP adresleri ve izinler"
  },
  en: {
    case: "Letter case",
    lines: "Lines",
    clean: "Cleanup",
    extract: "Extract",
    count: "Count and analyze",
    fancy: "Fancy text",
    encode: "Encode and decode",
    markdown: "Markdown",
    finance: "Finance",
    business: "Business and marketing",
    math: "Math",
    dates: "Date and time",
    units: "Units",
    health: "Health",
    everyday: "Everyday",
    design: "Design units",
    random: "Random",
    codes: "QR codes and barcodes",
    effects: "Effects",
    frames: "Frames and shapes",
    background: "Background",
    json: "JSON",
    web: "URLs and HTTP requests",
    git: "Git and versions",
    sql: "SQL",
    markup: "CSS, HTML and XML",
    regex: "Regular expressions",
    ip: "IP addresses and permissions"
  },
  de: {
    case: "Groß- und Kleinschreibung",
    lines: "Zeilen",
    clean: "Bereinigen",
    extract: "Extrahieren",
    count: "Zählen und analysieren",
    fancy: "Unicode-Schriften",
    encode: "Kodieren und dekodieren",
    markdown: "Markdown",
    finance: "Finanzen",
    business: "Business und Marketing",
    math: "Mathematik",
    dates: "Datum und Uhrzeit",
    units: "Einheiten",
    health: "Gesundheit",
    everyday: "Alltag",
    design: "Design-Einheiten",
    random: "Zufall",
    codes: "QR-Codes und Barcodes",
    effects: "Effekte",
    frames: "Rahmen und Formen",
    background: "Hintergrund",
    json: "JSON",
    web: "URLs und HTTP-Anfragen",
    git: "Git und Versionen",
    sql: "SQL",
    markup: "CSS, HTML und XML",
    regex: "Reguläre Ausdrücke",
    ip: "IP-Adressen und Berechtigungen"
  },
  ar: {
    case: "حالة الأحرف",
    lines: "الأسطر",
    clean: "التنظيف",
    extract: "الاستخراج",
    count: "العدّ والتحليل",
    fancy: "نص مزخرف",
    encode: "الترميز وفك الترميز",
    markdown: "Markdown",
    finance: "المالية",
    business: "الأعمال والتسويق",
    math: "الرياضيات",
    dates: "التاريخ والوقت",
    units: "الوحدات",
    health: "الصحة",
    everyday: "الحياة اليومية",
    design: "وحدات التصميم",
    random: "عشوائي",
    codes: "رموز QR والباركود",
    effects: "التأثيرات",
    frames: "الإطارات والأشكال",
    background: "الخلفية",
    json: "JSON",
    web: "الروابط وطلبات HTTP",
    git: "Git والإصدارات",
    sql: "SQL",
    markup: "CSS وHTML وXML",
    regex: "التعبيرات النمطية",
    ip: "عناوين IP والأذونات"
  }
};


export function localizedCategory(locale: Locale, id: CategoryId): CategoryI18n {
  return categoryContent[locale][id];
}

export type { CategoryI18n };
