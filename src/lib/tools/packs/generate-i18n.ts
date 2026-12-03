import type { ToolI18nBundle } from "../types";

type Entry = [name: string, short: string, description: string, keywords: string[], options?: Record<string, string>];

const SHARED_EN: Record<string, string> = {
  min: "Minimum", max: "Maximum", count: "How many", unique: "No repeats", sorted: "Sort ascending", length: "Length",
  lowercase: "Lowercase letters", uppercase: "Uppercase letters", digits: "Digits", symbols: "Symbols",
  noAmbiguous: "Skip look-alikes (I, l, 1, O, 0)", bytes: "Strength", "bytes:16": "128 bit (16 bytes)",
  "bytes:32": "256 bit (32 bytes)", "bytes:64": "512 bit (64 bytes)", format: "Format", "format:hex": "Hex",
  "format:base64": "Base64", "format:base64url": "Base64URL", size: "Length", alphabet: "Alphabet",
  "alphabet:urlSafe": "URL-safe (default)", "alphabet:alphanumeric": "Letters and digits",
  "alphabet:lowercase": "Lowercase and digits", "alphabet:numbers": "Digits only", "alphabet:noLookalikes": "No look-alikes",
  style: "Style", "style:any": "Any", "style:pastel": "Pastel", "style:vivid": "Vivid", "style:dark": "Dark", dice: "Dice",
  "dice:coin": "Coin", winners: "Winners", language: "Names", "language:en": "English", "language:tr": "Turkish",
  kind: "Generate", "kind:full": "Full names", "kind:first": "First names", "kind:username": "Usernames",
  "kind:email": "Email addresses", ssid: "Network name (SSID)", password: "Password", encryption: "Security",
  "encryption:WPA": "WPA/WPA2/WPA3", "encryption:WEP": "WEP", "encryption:nopass": "None", hidden: "Hidden network",
  fullName: "Full name", organization: "Company", jobTitle: "Job title", phone: "Phone", email: "Email", website: "Website",
  result: "Result", heads: "Heads", tails: "Tails", total: "Total", rolls: "Rolls", average: "Average", entries: "Entries"
};

const SHARED_TR: Record<string, string> = {
  min: "En küçük", max: "En büyük", count: "Adet", unique: "Tekrar olmasın", sorted: "Küçükten büyüğe sırala",
  length: "Uzunluk", lowercase: "Küçük harf", uppercase: "Büyük harf", digits: "Rakam", symbols: "Simge",
  noAmbiguous: "Benzer karakterleri atla (I, l, 1, O, 0)", bytes: "Güç", "bytes:16": "128 bit (16 bayt)",
  "bytes:32": "256 bit (32 bayt)", "bytes:64": "512 bit (64 bayt)", format: "Biçim", "format:hex": "Hex",
  "format:base64": "Base64", "format:base64url": "Base64URL", size: "Uzunluk", alphabet: "Alfabe",
  "alphabet:urlSafe": "URL için güvenli (varsayılan)", "alphabet:alphanumeric": "Harf ve rakam",
  "alphabet:lowercase": "Küçük harf ve rakam", "alphabet:numbers": "Yalnız rakam", "alphabet:noLookalikes": "Benzer karakter yok",
  style: "Tarz", "style:any": "Herhangi", "style:pastel": "Pastel", "style:vivid": "Canlı", "style:dark": "Koyu", dice: "Zar",
  "dice:coin": "Yazı tura", winners: "Kazanan sayısı", language: "İsimler", "language:en": "İngilizce",
  "language:tr": "Türkçe", kind: "Üretilecek", "kind:full": "Ad soyad", "kind:first": "Yalnız ad",
  "kind:username": "Kullanıcı adı", "kind:email": "E-posta adresi", ssid: "Ağ adı (SSID)", password: "Şifre",
  encryption: "Güvenlik", "encryption:WPA": "WPA/WPA2/WPA3", "encryption:WEP": "WEP", "encryption:nopass": "Şifresiz",
  hidden: "Gizli ağ", fullName: "Ad soyad", organization: "Şirket", jobTitle: "Unvan", phone: "Telefon", email: "E-posta",
  website: "Web sitesi", result: "Sonuç", heads: "Tura", tails: "Yazı", total: "Toplam", rolls: "Atışlar", average: "Ortalama",
  entries: "Katılımcı"
};

const ENTRIES_EN: Record<string, Entry> = {
  "random-number": ["Random Number Generator", "Secure numbers in any range", "Draw random numbers in any range from your browser's secure generator, with or without repeats.", ["random number", "number generator", "lottery numbers"]],
  "random-string": ["Random String Generator", "Strings from any character set", "Generate random strings of any length from letters, digits and symbols, skipping look-alike characters if you like.", ["random string", "random text", "token generator"]],
  "secret-generator": ["Secret Key Generator", "128 to 512 bit keys as hex or Base64", "Create cryptographically secure secret keys for APIs, sessions and JWT signing as hex, Base64 or Base64URL.", ["secret key", "api key generator", "jwt secret"]],
  "nanoid-generator": ["Nano ID Generator", "Short, URL-safe random IDs", "Generate Nano IDs with the default URL-safe alphabet or a custom one, at any length.", ["nanoid", "short id", "unique id"]],
  "random-color": ["Random Color Generator", "Random colors with hex codes", "Generate random colors, or only pastel, vivid or dark ones, and copy their hex codes.", ["random color", "color generator", "random hex"]],
  "dice-roller": ["Dice Roller and Coin Flip", "Roll any dice or flip a coin", "Roll d4 to d100 dice or flip coins with a fair, secure random source.", ["dice roller", "roll dice", "coin flip"]],
  "random-picker": ["Random Picker", "Pick winners from a list fairly", "Paste names or options, one per line, and draw one or more winners fairly.", ["random picker", "raffle", "giveaway winner", "name picker"]],
  "random-name": ["Random Name Generator", "Made-up names for testing", "Made-up English or Turkish names, usernames and example email addresses for mockups and test data.", ["random name", "fake name", "test data"]],
  "wifi-qr": ["Wi-Fi QR Code", "Let guests join by scanning", "Turn your network name and password into a QR code guests can scan to join. Nothing leaves your browser.", ["wifi qr", "wifi qr code", "guest wifi"]],
  "vcard-qr": ["Contact QR Code", "A scannable business card", "Put your name, company, phone, email and website into a vCard QR code that phones save as a contact.", ["vcard qr", "contact qr code", "business card qr"]],
  "barcode-generator": ["Barcode Generator", "Code 128, EAN-13, UPC-A and more", "Create Code 128, Code 39, EAN-13, EAN-8, UPC-A and ITF-14 barcodes and download them as SVG or PNG.", ["barcode generator", "code 128", "ean 13"]],
  "ean-barcode": ["EAN Barcode Generator", "Retail barcodes with the check digit", "Make EAN-13 or EAN-8 retail barcodes; the check digit is added for you.", ["ean barcode", "ean 13", "product barcode"]],
  "upc-barcode": ["UPC Barcode Generator", "UPC-A barcodes for US and Canada", "Make UPC-A barcodes for products sold in the US and Canada, check digit included.", ["upc barcode", "upc-a", "product barcode"]]
};

const ENTRIES_TR: Record<string, Entry> = {
  "random-number": ["Rastgele Sayı Üretici", "Her aralıkta güvenli sayılar", "Tarayıcınızın güvenli üreticisiyle istediğiniz aralıkta, tekrarlı ya da tekrarsız rastgele sayılar çekin.", ["rastgele sayı", "sayı üretici", "kura numarası"]],
  "random-string": ["Rastgele Metin Üretici", "İstediğiniz karakterlerden dizeler", "Harf, rakam ve simgelerden istediğiniz uzunlukta rastgele dizeler üretin; benzer karakterleri isterseniz atlayın.", ["rastgele metin", "rastgele dize", "token üretici"]],
  "secret-generator": ["Gizli Anahtar Üretici", "Hex ya da Base64 olarak 128 ile 512 bit", "API, oturum ve JWT imzası için şifreleme açısından güvenli gizli anahtarları hex, Base64 ya da Base64URL olarak üretin.", ["gizli anahtar", "api anahtarı", "jwt secret"]],
  "nanoid-generator": ["Nano ID Üretici", "Kısa ve URL için güvenli kimlikler", "Varsayılan URL için güvenli alfabeyle ya da başka bir alfabeyle istediğiniz uzunlukta Nano ID üretin.", ["nanoid", "kısa kimlik", "benzersiz id"]],
  "random-color": ["Rastgele Renk Üretici", "Hex kodlu rastgele renkler", "Rastgele, pastel, canlı ya da koyu renkler üretin ve hex kodlarını kopyalayın.", ["rastgele renk", "renk üretici", "renk kodu"]],
  "dice-roller": ["Zar At ve Yazı Tura", "Her zarı atın ya da para çevirin", "Adil ve güvenli bir rastgele kaynakla d4'ten d100'e zar atın ya da yazı tura atın.", ["zar at", "yazı tura", "zar"]],
  "random-picker": ["Kura Çekme", "Listeden adil kazanan seçin", "İsimleri ya da seçenekleri her satıra bir tane yapıştırın, bir ya da birkaç kazananı adil biçimde çekin.", ["kura çekme", "çekiliş", "isim çekme", "çekiliş yap"]],
  "random-name": ["Rastgele İsim Üretici", "Test için uydurma isimler", "Taslaklar ve test verileri için uydurma Türkçe ya da İngilizce isimler, kullanıcı adları ve örnek e-postalar üretin.", ["rastgele isim", "sahte isim", "test verisi"]],
  "wifi-qr": ["Wi-Fi QR Kodu", "Misafirler okutarak bağlansın", "Ağ adınızı ve şifrenizi misafirlerin okutarak bağlanabileceği bir QR koda çevirin. Hiçbir şey tarayıcınızdan çıkmaz.", ["wifi qr", "wifi qr kodu", "misafir ağı"]],
  "vcard-qr": ["Kartvizit QR Kodu", "Okutulabilen kartvizit", "Adınızı, şirketinizi, telefonunuzu, e-postanızı ve web sitenizi telefonların kişi olarak kaydettiği bir vCard QR koda yerleştirin.", ["kartvizit qr", "vcard", "kişi qr kodu"]],
  "barcode-generator": ["Barkod Üretici", "Code 128, EAN-13, UPC-A ve daha fazlası", "Code 128, Code 39, EAN-13, EAN-8, UPC-A ve ITF-14 barkodları üretin, SVG ya da PNG olarak indirin.", ["barkod üretici", "barkod oluştur", "code 128"]],
  "ean-barcode": ["EAN Barkod Üretici", "Kontrol haneli perakende barkodu", "EAN-13 ya da EAN-8 perakende barkodları üretin; kontrol hanesi sizin için eklenir.", ["ean barkod", "ean 13", "ürün barkodu"]],
  "upc-barcode": ["UPC Barkod Üretici", "ABD ve Kanada için UPC-A", "ABD ve Kanada'da satılan ürünler için kontrol haneli UPC-A barkodları üretin.", ["upc barkod", "upc-a", "ürün barkodu"]]
};

const build = (entries: Record<string, Entry>, shared: Record<string, string>): ToolI18nBundle =>
  Object.fromEntries(
    Object.entries(entries).map(([slug, [name, short, description, keywords, options]]) => [
      slug,
      { name, short, description, keywords, options: { ...shared, ...options } }
    ])
  );

export const generatePackEN = build(ENTRIES_EN, SHARED_EN);
export const generatePackTR = build(ENTRIES_TR, SHARED_TR);
