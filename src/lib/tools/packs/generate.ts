import JsBarcode from "jsbarcode";
import type { Options, PackOption, PreviewStyle, RunContext, TextResult, TextSpec } from "./types";

const say = (en: string, tr: string) => ({ en, tr });
const num = (id: string, value: number, min: number, max: number, step = 1): PackOption => ({ id, type: "number", value, min, max, step });
const sel = (id: string, choices: string[], value = choices[0], valueTr?: string): PackOption => ({
  id,
  type: "select",
  choices,
  value,
  ...(valueTr !== undefined ? { valueTr } : {})
});
const toggle = (id: string, value: boolean): PackOption => ({ id, type: "toggle", value });
const text = (id: string, value: string, valueTr?: string): PackOption => ({
  id,
  type: "text",
  value,
  ...(valueTr !== undefined ? { valueTr } : {})
});
const clampCount = (value: unknown, max = 1000) => Math.min(max, Math.max(1, Math.floor(Number(value) || 1)));
const pick = <T,>(items: T[], random: () => number) => items[Math.floor(random() * items.length)];

function generator(
  slug: string,
  icon: string,
  group: string,
  options: PackOption[],
  run: (options: Options, context: RunContext) => TextResult | string,
  preview: PreviewStyle,
  extra: Partial<TextSpec> = {}
): TextSpec {
  return { slug, icon, group, sample: "", input: false, random: true, options, preview, run: (_input, values, context) => run(values, context), ...extra };
}

function randomInts(count: number, min: number, max: number, unique: boolean, random: () => number) {
  const span = max - min + 1;
  if (span <= 0) throw new Error("range");
  if (unique && count > span) throw new Error("not enough unique values");
  const seen = new Set<number>();
  const out: number[] = [];
  while (out.length < count) {
    const value = min + Math.floor(random() * span);
    if (unique && seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
const AMBIGUOUS = /[Il1O0o]/g;
const NANO_ALPHABETS: Record<string, string> = {
  urlSafe: "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict",
  alphanumeric: DIGITS + UPPER + LOWER,
  lowercase: DIGITS + LOWER,
  numbers: DIGITS,
  noLookalikes: "346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz"
};

const randomString = (alphabet: string, length: number, random: () => number) =>
  Array.from({ length }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");

function secureBytes(size: number) {
  const bytes = new Uint8Array(size);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

function encodeBytes(bytes: Uint8Array, format: string) {
  if (format === "hex") return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const base64 = btoa(String.fromCharCode(...bytes));
  return format === "base64url" ? base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : base64;
}

function hsl(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return [channel(0), channel(8), channel(4)];
}

const hex = (rgb: number[]) => "#" + rgb.map((value) => value.toString(16).padStart(2, "0")).join("");

const NAMES: Record<string, { first: string[]; last: string[] }> = {
  en: {
    first: [
      "James", "Olivia", "Liam", "Emma", "Noah", "Ava", "Lucas", "Mia", "Ethan", "Sophia", "Mason", "Isabella", "Logan", "Amelia",
      "Elijah", "Harper", "Oliver", "Evelyn", "Aiden", "Abigail", "Leo", "Ella", "Henry", "Grace", "Jack", "Chloe", "Owen", "Lily",
      "Ryan", "Nora"
    ],
    last: [
      "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Wilson", "Anderson", "Taylor", "Thomas",
      "Moore", "Martin", "Jackson", "Thompson", "White", "Harris", "Clark", "Lewis", "Walker", "Hall", "Young", "King", "Wright",
      "Scott", "Green", "Baker", "Adams", "Nelson"
    ]
  },
  tr: {
    first: [
      "Ahmet", "Ayşe", "Mehmet", "Fatma", "Mustafa", "Zeynep", "Ali", "Elif", "Hüseyin", "Emine", "Can", "Merve", "Emre", "Selin",
      "Burak", "Esra", "Deniz", "Ece", "Kerem", "Defne", "Arda", "Ela", "Mert", "İrem", "Kaan", "Derin", "Baran", "Asya", "Yusuf",
      "Nehir"
    ],
    last: [
      "Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Yıldırım", "Öztürk", "Aydın", "Özdemir", "Arslan", "Doğan", "Kılıç",
      "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özkan", "Şimşek", "Polat", "Avcı", "Korkmaz", "Aksoy", "Güneş", "Bulut", "Tekin",
      "Özer", "Uçar", "Ateş"
    ]
  }
};
const ADJECTIVES = ["swift", "quiet", "brave", "lucky", "sunny", "clever", "misty", "bold", "cosmic", "gentle", "amber", "silver"];
const NOUNS = ["fox", "owl", "river", "pixel", "comet", "maple", "falcon", "harbor", "cedar", "otter", "lynx", "orbit"];

const DICE: Record<string, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20, d100: 100, coin: 2 };

const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");
const escapeVcard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

export function barcodeBars(value: string, format: string) {
  const target: { encodings?: Array<{ data: string; text: string }> } = {};
  try {
    JsBarcode(target, value, { format, displayValue: true });
  } catch {
    throw new Error("invalid barcode");
  }
  return (target.encodings ?? []).map(({ data, text: label }) => ({ data, text: label ?? "" }));
}

function barcode(value: string, format: string): TextResult {
  const bars = barcodeBars(value.trim(), format);
  return { kind: "barcode", bars, label: bars.map((bar) => bar.text).join("") };
}

export const GENERATE_SPECS: TextSpec[] = [
  generator(
    "random-number",
    "Dices",
    "random",
    [num("min", 1, -1e12, 1e12), num("max", 100, -1e12, 1e12), num("count", 5, 1, 1000), toggle("unique", true), toggle("sorted", false)],
    (options, { random }) => {
      const values = randomInts(clampCount(options.count), Math.ceil(Number(options.min)), Math.floor(Number(options.max)), Boolean(options.unique), random);
      if (options.sorted) values.sort((a, b) => a - b);
      return values.join("\n");
    },
    "chips"
  ),
  generator(
    "random-string",
    "Asterisk",
    "random",
    [
      num("length", 16, 1, 512),
      num("count", 5, 1, 500),
      toggle("lowercase", true),
      toggle("uppercase", true),
      toggle("digits", true),
      toggle("symbols", false),
      toggle("noAmbiguous", false)
    ],
    (options, { random }) => {
      let alphabet = `${options.lowercase ? LOWER : ""}${options.uppercase ? UPPER : ""}${options.digits ? DIGITS : ""}${options.symbols ? SYMBOLS : ""}`;
      if (options.noAmbiguous) alphabet = alphabet.replace(AMBIGUOUS, "");
      if (!alphabet) throw new Error("empty alphabet");
      return Array.from({ length: clampCount(options.count, 500) }, () => randomString(alphabet, clampCount(options.length, 512), random)).join("\n");
    },
    "code",
    { mono: true }
  ),
  generator(
    "secret-generator",
    "KeySquare",
    "random",
    [sel("bytes", ["16", "32", "64"], "32"), sel("format", ["hex", "base64", "base64url"]), num("count", 3, 1, 50)],
    (options) =>
      Array.from({ length: clampCount(options.count, 50) }, () => encodeBytes(secureBytes(Number(options.bytes) || 32), String(options.format))).join("\n"),
    "code",
    { mono: true }
  ),
  generator(
    "nanoid-generator",
    "Fingerprint",
    "random",
    [num("size", 21, 2, 256), num("count", 5, 1, 500), sel("alphabet", Object.keys(NANO_ALPHABETS))],
    (options, { random }) =>
      Array.from({ length: clampCount(options.count, 500) }, () =>
        randomString(NANO_ALPHABETS[String(options.alphabet)] ?? NANO_ALPHABETS.urlSafe, clampCount(options.size, 256), random)
      ).join("\n"),
    "code",
    { mono: true }
  ),
  generator(
    "random-color",
    "Palette",
    "random",
    [num("count", 6, 1, 100), sel("style", ["any", "pastel", "vivid", "dark"])],
    (options, { random }) => ({
      kind: "swatches",
      colors: Array.from({ length: clampCount(options.count, 100) }, () => {
        const hue = Math.floor(random() * 360);
        if (options.style === "pastel") return hex(hsl(hue, 60 + random() * 25, 78 + random() * 10));
        if (options.style === "vivid") return hex(hsl(hue, 80 + random() * 20, 45 + random() * 10));
        if (options.style === "dark") return hex(hsl(hue, 40 + random() * 40, 15 + random() * 15));
        return hex([0, 0, 0].map(() => Math.floor(random() * 256)));
      })
    }),
    "swatches"
  ),
  generator(
    "dice-roller",
    "Dice5",
    "random",
    [sel("dice", Object.keys(DICE), "d6"), num("count", 2, 1, 100)],
    (options, { random, label, locale }) => {
      const sides = DICE[String(options.dice)] ?? 6;
      const rolls = Array.from({ length: clampCount(options.count, 100) }, () => 1 + Math.floor(random() * sides));
      if (options.dice === "coin") {
        const faces = rolls.map((roll) => label(roll === 1 ? "heads" : "tails"));
        return {
          kind: "stats",
          metrics: [
            ["result", faces.join(", ")],
            ["heads", rolls.filter((roll) => roll === 1).length],
            ["tails", rolls.filter((roll) => roll === 2).length]
          ]
        };
      }
      const total = rolls.reduce((sum, roll) => sum + roll, 0);
      return {
        kind: "stats",
        metrics: [
          ["total", new Intl.NumberFormat(locale).format(total)],
          ["rolls", rolls.join(", ")],
          ["average", new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(total / rolls.length)]
        ]
      };
    },
    "kv"
  ),
  {
    slug: "random-picker",
    icon: "Shuffle",
    group: "random",
    sample: say("Ada\nGrace\nLinus\nMargaret\nKen\nBarbara", "Ayşe\nBarış\nCem\nDeniz\nElif\nFurkan"),
    random: true,
    preview: "chips",
    options: [num("winners", 2, 1, 1000), toggle("unique", true)],
    run: (input, options, { random }) => {
      const entries = input
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const pool = options.unique ? Array.from(new Set(entries)) : entries;
      const chosen: string[] = [];
      const left = [...pool];
      for (let index = 0; index < Math.min(clampCount(options.winners), pool.length); index += 1) {
        chosen.push(left.splice(Math.floor(random() * left.length), 1)[0]);
      }
      return { kind: "text", text: chosen.join("\n"), meta: [["entries", pool.length]] };
    }
  },
  generator(
    "random-name",
    "IdCard",
    "random",
    [num("count", 8, 1, 500), sel("language", ["en", "tr"], "en", "tr"), sel("kind", ["full", "first", "username", "email"])],
    (options, { random }) => {
      const names = NAMES[String(options.language)] ?? NAMES.en;
      const ascii = (value: string) =>
        value
          .toLocaleLowerCase("tr")
          .replace(/[çğıöşü]/g, (char) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[char] ?? char)
          .normalize("NFD")
          .replace(/\p{M}/gu, "");
      return Array.from({ length: clampCount(options.count, 500) }, () => {
        const first = pick(names.first, random);
        const last = pick(names.last, random);
        if (options.kind === "first") return first;
        if (options.kind === "username") return `${pick(ADJECTIVES, random)}${pick(NOUNS, random)}${Math.floor(random() * 90) + 10}`;
        if (options.kind === "email") return `${ascii(first)}.${ascii(last)}@example.com`;
        return `${first} ${last}`;
      }).join("\n");
    },
    "chips"
  ),
  {
    slug: "wifi-qr",
    icon: "Wifi",
    group: "codes",
    sample: "",
    input: false,
    preview: "qr",
    file: "wifi.txt",
    options: [
      text("ssid", "Wiener Guest", "Wiener Misafir"),
      text("password", "welcome2026", "hosgeldiniz2026"),
      sel("encryption", ["WPA", "WEP", "nopass"]),
      toggle("hidden", false)
    ],
    run: (_input, options) => {
      const encryption = String(options.encryption);
      const password = encryption === "nopass" ? "" : `P:${escapeWifi(String(options.password))};`;
      return { kind: "qr", data: `WIFI:T:${encryption};S:${escapeWifi(String(options.ssid))};${password}${options.hidden ? "H:true;" : ""};` };
    }
  },
  {
    slug: "vcard-qr",
    icon: "Contact",
    group: "codes",
    sample: "",
    input: false,
    preview: "qr",
    file: "contact.vcf",
    options: [
      text("fullName", "Ada Lovelace", "Ayşe Yılmaz"),
      text("organization", "Wiener Labs"),
      text("jobTitle", "Engineer", "Mühendis"),
      text("phone", "+44 20 7946 0958", "+90 212 555 01 23"),
      text("email", "ada@example.com", "ayse@ornek.com"),
      text("website", "https://wienerlabs.xyz")
    ],
    run: (_input, options) => {
      const fullName = String(options.fullName).trim();
      const parts = fullName.split(/\s+/);
      const last = parts.length > 1 ? parts.pop() ?? "" : "";
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${escapeVcard(last)};${escapeVcard(parts.join(" "))};;;`,
        `FN:${escapeVcard(fullName)}`,
        options.organization ? `ORG:${escapeVcard(String(options.organization))}` : "",
        options.jobTitle ? `TITLE:${escapeVcard(String(options.jobTitle))}` : "",
        options.phone ? `TEL;TYPE=CELL:${String(options.phone).replace(/[^\d+]/g, "")}` : "",
        options.email ? `EMAIL:${escapeVcard(String(options.email))}` : "",
        options.website ? `URL:${escapeVcard(String(options.website))}` : "",
        "END:VCARD"
      ].filter(Boolean);
      return { kind: "qr", data: lines.join("\r\n") };
    }
  },
  {
    slug: "barcode-generator",
    icon: "Barcode",
    group: "codes",
    sample: say("WIENER-2026", "WIENER-2026"),
    preview: "barcode",
    file: "barcode.txt",
    options: [sel("format", ["CODE128", "CODE39", "EAN13", "EAN8", "UPC", "ITF14"])],
    run: (input, options) => (input.trim() ? barcode(input, String(options.format)) : "")
  },
  {
    slug: "ean-barcode",
    icon: "Barcode",
    group: "codes",
    sample: say("590123412345", "869123412345"),
    preview: "barcode",
    run: (input) => {
      const digits = input.replace(/\D/g, "");
      return digits ? barcode(digits, digits.length <= 8 ? "EAN8" : "EAN13") : "";
    }
  },
  {
    slug: "upc-barcode",
    icon: "Barcode",
    group: "codes",
    sample: say("03600029145", "03600029145"),
    preview: "barcode",
    run: (input) => {
      const digits = input.replace(/\D/g, "");
      return digits ? barcode(digits, "UPC") : "";
    }
  }
];
