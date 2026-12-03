import type { Locale } from "@/lib/i18n";

type LegalSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

type LegalDocument = {
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
};

type CookieBannerCopy = {
  title: string;
  text: string;
  acceptAll: string;
  necessaryOnly: string;
  learnMore: string;
};

type LegalUi = {
  footerGroup: string;
  privacyLabel: string;
  cookieLabel: string;
  privacy: LegalDocument;
  cookies: LegalDocument;
  banner: CookieBannerCopy;
};

const tr: LegalUi = {
  footerGroup: "Yasal",
  privacyLabel: "Gizlilik",
  cookieLabel: "Çerezler",
  banner: {
    title: "Çerez tercihleri",
    text: "Yalnızca çerez tercihiniz, favori araçlarınız ve son açtığınız araçlar bu tarayıcıda saklanır. İzleme ya da analitik araç yüklü değildir.",
    acceptAll: "Tamam",
    necessaryOnly: "Sadece gerekli",
    learnMore: "Çerez politikasını aç"
  },
  privacy: {
    title: "Gizlilik bildirimi",
    description:
      "Wiener Tools tüm görsel/PDF işlemlerini cihazınızda yapar. Bu sayfa, hangi minimum verilerin işlenebileceğini açıklar.",
    updatedAt: "1 Mayıs 2026",
    sections: [
      {
        title: "Sunucuya hiçbir görsel gitmez",
        paragraphs: [
          "Yüklediğiniz görseller, PDF'ler veya yapıştırdığınız metinler tarayıcınızdan dışarı çıkmaz. İşleme tamamen cihazınızda WebAssembly + WebGPU + Web Worker'lar üzerinden yapılır."
        ]
      },
      {
        title: "İşlenebilecek minimum veri",
        bullets: [
          "Tercih kaydı: çerez bannerı seçimi (`wieners_tools_cookie_choice_v1`)",
          "Teknik istek logları: barındırma sağlayıcısı (Cloudflare) tarafında IP/zaman/user-agent — güvenlik amaçlı, kısa süreli",
          "AI modeli cache: ilk kullanımda model dosyaları Cache Storage'a indirilir; bu dosyalar harici CDN'den (HuggingFace) gelir"
        ]
      },
      {
        title: "Üçüncü taraf hizmetleri",
        paragraphs: [
          "Site Cloudflare Pages üzerinde yayınlanır. AI araçları çalıştırıldığında tek seferlik model dosyaları HuggingFace CDN'inden indirilir.",
          "Site içine Google Analytics, Tag Manager, Meta Pixel, Hotjar veya benzeri ziyaretçi izleme araçları gömülü değildir."
        ]
      },
      {
        title: "İletişim ve haklar",
        paragraphs: [
          "Verilerinizle ilgili soru veya talepleriniz için baturalp@wienerlabs.com adresine e-posta atabilirsiniz. KVKK ve GDPR kapsamındaki temel haklarınız (erişim, düzeltme, silme, itiraz) saklıdır."
        ]
      }
    ]
  },
  cookies: {
    title: "Çerez politikası",
    description: "Sitede yalnızca bu tarayıcıda tutulan birkaç yerel depolama kaydı vardır: çerez tercihiniz, favorileriniz ve son açtığınız araçlar.",
    updatedAt: "1 Mayıs 2026",
    sections: [
      {
        title: "Aktif olan kayıtlar",
        bullets: [
          "`wieners_tools_cookie_choice_v1`: çerez bannerı seçiminiz",
          "`wieners_tools_favorites_v1`: yıldızladığınız araçlar",
          "`wieners_tools_recents_v1`: son açtığınız araçlar (\"Sadece gerekli\" seçerseniz tutulmaz)",
          "AI araçlarında: model dosyalarını saklayan Cache Storage girdileri (yalnızca o aracı kullandıysanız)"
        ]
      },
      {
        title: "Aktif olmayanlar",
        paragraphs: [
          "Google Analytics, Ads, Tag Manager, Meta Pixel, Hotjar, Clarity veya benzeri izleme araçları yoktur. Reklam çerezi yoktur."
        ]
      },
      {
        title: "Yönetim",
        paragraphs: [
          "Tercihinizi banner üzerinden değiştirebilir, tarayıcı ayarlarından depolamayı temizleyebilirsiniz."
        ]
      }
    ]
  }
};

const en: LegalUi = {
  footerGroup: "Legal",
  privacyLabel: "Privacy",
  cookieLabel: "Cookies",
  banner: {
    title: "Cookie preferences",
    text: "Only your cookie choice, favorite tools and recently opened tools are stored in this browser. No analytics, ads or tracking are loaded.",
    acceptAll: "OK",
    necessaryOnly: "Necessary only",
    learnMore: "Open cookie policy"
  },
  privacy: {
    title: "Privacy notice",
    description:
      "Wiener Tools performs all image/PDF processing on your device. This page explains the minimum data that may be processed.",
    updatedAt: "May 1, 2026",
    sections: [
      {
        title: "No image leaves your browser",
        paragraphs: [
          "Files you drop, paste, or pick never leave your device. All processing happens locally via WebAssembly, WebGPU and Web Workers."
        ]
      },
      {
        title: "Minimum data that may be processed",
        bullets: [
          "Preference: cookie banner choice (`wieners_tools_cookie_choice_v1`)",
          "Hosting logs: Cloudflare may retain IP/time/user-agent for security; short retention",
          "AI model cache: model weights downloaded to Cache Storage from external CDN (HuggingFace)"
        ]
      },
      {
        title: "Third parties",
        paragraphs: [
          "Site is hosted on Cloudflare Pages. When you use an AI tool, a one-time model download is fetched from HuggingFace CDN.",
          "No Google Analytics, Tag Manager, Meta Pixel, Hotjar or comparable trackers are embedded."
        ]
      },
      {
        title: "Contact and rights",
        paragraphs: [
          "Reach out at baturalp@wienerlabs.com for any privacy question. Your GDPR/KVKK rights (access, rectification, erasure, objection) remain in effect."
        ]
      }
    ]
  },
  cookies: {
    title: "Cookie policy",
    description: "Only a few local storage entries are kept in this browser: your cookie choice, your favorites and recently opened tools.",
    updatedAt: "May 1, 2026",
    sections: [
      {
        title: "Active storage",
        bullets: [
          "`wieners_tools_cookie_choice_v1`: your banner choice",
          "`wieners_tools_favorites_v1`: tools you starred",
          "`wieners_tools_recents_v1`: tools you opened recently (not kept if you choose \"Necessary only\")",
          "AI tools: Cache Storage entries that hold model weights (only if you used the tool)"
        ]
      },
      {
        title: "Not active",
        paragraphs: [
          "No Google Analytics, Ads, Tag Manager, Meta Pixel, Hotjar, Clarity or similar trackers. No advertising cookies."
        ]
      },
      {
        title: "Manage",
        paragraphs: [
          "Reset your choice via the banner; you can also clear site data from your browser settings."
        ]
      }
    ]
  }
};

const de: LegalUi = {
  footerGroup: "Rechtliches",
  privacyLabel: "Datenschutz",
  cookieLabel: "Cookies",
  banner: {
    title: "Cookie-Einstellungen",
    text: "Gespeichert werden nur Ihre Cookie-Auswahl, Ihre Favoriten und zuletzt geöffnete Werkzeuge, und zwar nur in diesem Browser. Keine Analytics, keine Werbung, kein Tracking.",
    acceptAll: "OK",
    necessaryOnly: "Nur notwendige",
    learnMore: "Cookie-Richtlinie öffnen"
  },
  privacy: {
    title: "Datenschutzhinweis",
    description:
      "Wiener Tools führt alle Bild-/PDF-Operationen auf Ihrem Gerät aus. Diese Seite beschreibt die minimal verarbeiteten Daten.",
    updatedAt: "1. Mai 2026",
    sections: [
      {
        title: "Kein Bild verlässt Ihren Browser",
        paragraphs: [
          "Dateien, die Sie ablegen, einfügen oder auswählen, verlassen Ihr Gerät nicht. Die Verarbeitung erfolgt lokal über WebAssembly, WebGPU und Web Worker."
        ]
      },
      {
        title: "Minimal verarbeitete Daten",
        bullets: [
          "Präferenz: Cookie-Banner-Auswahl (`wieners_tools_cookie_choice_v1`)",
          "Hosting-Logs: Cloudflare kann IP/Zeit/User-Agent kurzzeitig speichern (Sicherheit)",
          "KI-Modell-Cache: Modellgewichte werden in Cache Storage gespeichert (Quelle: HuggingFace CDN)"
        ]
      },
      {
        title: "Dritte",
        paragraphs: [
          "Hosting via Cloudflare Pages. KI-Werkzeuge laden einmalig Modelldateien von HuggingFace CDN.",
          "Kein Google Analytics, Tag Manager, Meta Pixel, Hotjar oder vergleichbare Tracker."
        ]
      },
      {
        title: "Kontakt und Rechte",
        paragraphs: [
          "Datenschutzfragen an baturalp@wienerlabs.com. Ihre Rechte nach DSGVO/KVKK (Auskunft, Berichtigung, Löschung, Widerspruch) bestehen weiterhin."
        ]
      }
    ]
  },
  cookies: {
    title: "Cookie-Richtlinie",
    description: "In diesem Browser werden nur wenige lokale Einträge gespeichert: Cookie-Auswahl, Favoriten und zuletzt geöffnete Werkzeuge.",
    updatedAt: "1. Mai 2026",
    sections: [
      {
        title: "Aktive Speicherung",
        bullets: [
          "`wieners_tools_cookie_choice_v1`: Ihre Banner-Auswahl",
          "`wieners_tools_favorites_v1`: markierte Werkzeuge",
          "`wieners_tools_recents_v1`: zuletzt geöffnete Werkzeuge (nicht gespeichert bei \"Nur notwendige\")",
          "KI-Werkzeuge: Cache-Storage-Einträge mit Modelldateien (nur wenn benutzt)"
        ]
      },
      {
        title: "Nicht aktiv",
        paragraphs: [
          "Kein Google Analytics, Ads, Tag Manager, Meta Pixel, Hotjar oder ähnliche Tracker. Keine Werbe-Cookies."
        ]
      },
      {
        title: "Verwaltung",
        paragraphs: [
          "Auswahl per Banner zurücksetzen; Site-Daten in den Browser-Einstellungen löschbar."
        ]
      }
    ]
  }
};

const ar: LegalUi = {
  footerGroup: "قانوني",
  privacyLabel: "الخصوصية",
  cookieLabel: "ملفات الارتباط",
  banner: {
    title: "تفضيلات ملفات الارتباط",
    text: "يُحفظ في هذا المتصفح فقط اختيارك لملفات الارتباط وأدواتك المفضلة وآخر الأدوات التي فتحتها. لا تحليلات ولا إعلانات ولا تتبع.",
    acceptAll: "حسناً",
    necessaryOnly: "الضرورية فقط",
    learnMore: "فتح السياسة"
  },
  privacy: {
    title: "إشعار الخصوصية",
    description:
      "Wiener Tools يعالج كل عمليات الصور/PDF داخل جهازك. توضّح هذه الصفحة الحد الأدنى من البيانات.",
    updatedAt: "1 مايو 2026",
    sections: [
      {
        title: "لا صورة تغادر متصفحك",
        paragraphs: [
          "الملفات التي تُسقطها أو تلصقها أو تختارها لا تغادر جهازك. تتم المعالجة محلياً عبر WebAssembly وWebGPU وWeb Workers."
        ]
      },
      {
        title: "الحد الأدنى من البيانات",
        bullets: [
          "تفضيل: اختيار شريط ملفات الارتباط (`wieners_tools_cookie_choice_v1`)",
          "سجلات استضافة: قد تحتفظ Cloudflare بـ IP/الوقت/معلومات المتصفح لفترة قصيرة (للأمان)",
          "ذاكرة نموذج الذكاء الاصطناعي: تحفظ Cache Storage ملفات النموذج (مصدر: HuggingFace CDN)"
        ]
      },
      {
        title: "أطراف خارجية",
        paragraphs: [
          "الاستضافة عبر Cloudflare Pages. أدوات الذكاء الاصطناعي تنزّل ملفات النماذج لمرة واحدة من HuggingFace CDN.",
          "لا Google Analytics ولا Tag Manager ولا Meta Pixel ولا Hotjar أو ما شابه."
        ]
      },
      {
        title: "التواصل والحقوق",
        paragraphs: [
          "للأسئلة: baturalp@wienerlabs.com. حقوقك بموجب GDPR/KVKK (الوصول، التصحيح، الحذف، الاعتراض) محفوظة."
        ]
      }
    ]
  },
  cookies: {
    title: "سياسة ملفات الارتباط",
    description: "تُحفظ في هذا المتصفح بضعة إدخالات محلية فقط: اختيار ملفات الارتباط والمفضلة وآخر الأدوات المفتوحة.",
    updatedAt: "1 مايو 2026",
    sections: [
      {
        title: "التخزين النشط",
        bullets: [
          "`wieners_tools_cookie_choice_v1`: اختيارك في الشريط",
          "`wieners_tools_favorites_v1`: الأدوات التي ميّزتها بنجمة",
          "`wieners_tools_recents_v1`: آخر الأدوات التي فتحتها (لا تُحفظ إذا اخترت \"الضرورية فقط\")",
          "أدوات الذكاء الاصطناعي: مدخلات Cache Storage تحتفظ بأوزان النماذج (فقط عند الاستخدام)"
        ]
      },
      {
        title: "غير النشط",
        paragraphs: [
          "لا Google Analytics ولا Ads ولا Tag Manager ولا Meta Pixel ولا Hotjar أو ما شابه. لا ملفات ارتباط إعلانية."
        ]
      },
      {
        title: "الإدارة",
        paragraphs: [
          "أعد ضبط اختيارك عبر الشريط؛ يمكنك مسح بيانات الموقع من إعدادات المتصفح."
        ]
      }
    ]
  }
};

export const legalContent: Record<Locale, LegalUi> = { tr, en, de, ar };

export function getLegalLinks(locale: Locale) {
  const ui = legalContent[locale];
  return {
    title: ui.footerGroup,
    items: [
      { label: ui.privacyLabel, href: `/${locale}/privacy-policy/` },
      { label: ui.cookieLabel, href: `/${locale}/cookie-policy/` }
    ]
  };
}
