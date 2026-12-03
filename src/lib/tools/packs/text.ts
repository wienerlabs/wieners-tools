import type { Options, PackOption, RunContext, TextResult, TextSpec } from "./types";

const cp = (...codes: number[]) => String.fromCodePoint(...codes);
const charClass = (...codes: number[]) => "[" + cp(...codes) + "]";
const say = (en: string, tr: string) => ({ en, tr });

const splitLines = (text: string) => text.split(/\r?\n/);
const joinLines = (lines: string[]) => lines.join("\n");
const perLine = (text: string, fn: (line: string) => string) => joinLines(splitLines(text).map(fn));

const DOTTED_I = "i" + cp(0x307);
const HAS_WORD = /[\p{L}\p{N}]/u;
const WORD = new RegExp("[\\p{L}\\p{N}]+(?:['" + cp(0x2019) + "\\-][\\p{L}\\p{N}]+)*", "gu");
const SENTENCE_SPLIT = new RegExp("(?<=[.!?" + cp(0x2026) + "][\"')\\]]*)\\s+|\\n\\s*\\n", "u");
const INVISIBLE = new RegExp(charClass(0x200b, 0x2060, 0xfeff, 0xad), "g");
const ODD_SPACES = new RegExp(charClass(0xa0, 0x202f, 0x2007, 0x2009, 0x200a, 0x3000), "g");
const CURLY_SINGLE = new RegExp(charClass(0x2018, 0x2019, 0x201a, 0x201b, 0x2032), "g");
const CURLY_DOUBLE = new RegExp(charClass(0x201c, 0x201d, 0x201e, 0x201f, 0x2033), "g");
const DASHES = new RegExp(charClass(0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2212), "g");
const ELLIPSIS = new RegExp(cp(0x2026), "g");
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const IPV4 = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
const CARD = /\b(?:\d[ -]?){12,18}\d\b/g;
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{1,4}\)[\s.-]?)?\d{2,4}(?:[\s.-]?\d{2,4}){1,4}/g;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const encoder = new TextEncoder();
const strictDecoder = new TextDecoder("utf-8", { fatal: true });
const bytesOf = (text: string) => Array.from(encoder.encode(text));
const textOf = (bytes: number[]) => strictDecoder.decode(new Uint8Array(bytes));

function lower(text: string, turkish: boolean) {
  return turkish ? text.toLocaleLowerCase("tr") : text.toLowerCase().replaceAll(DOTTED_I, "i");
}

function upper(text: string, turkish: boolean) {
  return turkish ? text.toLocaleUpperCase("tr") : text.toUpperCase();
}

function capitalize(word: string, turkish: boolean) {
  const [first = "", ...rest] = Array.from(word);
  return upper(first, turkish) + lower(rest.join(""), turkish);
}

const TRANSLIT: Record<string, string> = {
  ç: "c", Ç: "C", ğ: "g", Ğ: "G", ı: "i", İ: "I", ö: "o", Ö: "O", ş: "s", Ş: "S", ü: "u", Ü: "U",
  ß: "ss", æ: "ae", Æ: "AE", ø: "o", Ø: "O", œ: "oe", Œ: "OE"
};

function transliterate(text: string) {
  return Array.from(text, (char) => TRANSLIT[char] ?? char)
    .join("")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function tokens(text: string) {
  return text
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function graphemes(text: string) {
  if (typeof Intl.Segmenter === "function") {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

const words = (text: string) => text.match(WORD) ?? [];
const sentences = (text: string) => text.split(SENTENCE_SPLIT).filter((part) => HAS_WORD.test(part));
const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((part) => HAS_WORD.test(part));
const num = (value: number, locale: string, digits = 0) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(Number.isFinite(value) ? value : 0);

function duration(seconds: number, locale: string) {
  const total = Math.max(0, Math.round(seconds));
  const unit = (value: number, name: "minute" | "second") =>
    new Intl.NumberFormat(locale, { style: "unit", unit: name, unitDisplay: "short" }).format(value);
  const minutes = Math.floor(total / 60);
  return minutes > 0 ? `${unit(minutes, "minute")} ${unit(total % 60, "second")}` : unit(total, "second");
}

function dedupe(lines: string[], caseSensitive: boolean, trim: boolean) {
  const seen = new Set<string>();
  return lines.filter((line) => {
    const base = trim ? line.trim() : line;
    const key = caseSensitive ? base : base.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function unicodeRegex(pattern: string, flags: string, strict: boolean) {
  try {
    return new RegExp(pattern, flags + "u");
  } catch (error) {
    if (strict) throw error;
    return new RegExp(pattern, flags);
  }
}

export function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const NAMED_ENTITIES: Record<string, number> = {
  amp: 38, lt: 60, gt: 62, quot: 34, apos: 39, nbsp: 160, copy: 169, reg: 174, trade: 8482, hellip: 8230,
  mdash: 8212, ndash: 8211, lsquo: 8216, rsquo: 8217, ldquo: 8220, rdquo: 8221, laquo: 171, raquo: 187,
  euro: 8364, pound: 163, yen: 165, cent: 162, deg: 176, plusmn: 177, times: 215, divide: 247, middot: 183,
  bull: 8226, para: 182, sect: 167, iexcl: 161, iquest: 191, larr: 8592, rarr: 8594, uarr: 8593, darr: 8595,
  harr: 8596, check: 10003, hearts: 9829, frac12: 189, frac14: 188, frac34: 190, sup2: 178, sup3: 179,
  micro: 181, shy: 173, ccedil: 231, Ccedil: 199, ouml: 246, Ouml: 214, uuml: 252, Uuml: 220, auml: 228,
  Auml: 196, szlig: 223, eacute: 233, egrave: 232, aacute: 225, agrave: 224, ntilde: 241, scedil: 351,
  Scedil: 350, gbreve: 287, Gbreve: 286, inodot: 305, Idot: 304
};

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (whole, body: string) => {
    if (body.startsWith("#")) {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? cp(code) : whole;
    }
    const named = NAMED_ENTITIES[body];
    return named ? cp(named) : whole;
  });
}

export function stripHtml(html: string, keepBreaks: boolean, decode: boolean) {
  let text = html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  if (keepBreaks) {
    text = text
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|pre|section|article|header|footer|ul|ol|table)\s*>/gi, "\n");
  }
  text = text.replace(/<[^>]*>/g, "");
  if (decode) text = decodeEntities(text);
  return text
    .split("\n")
    .map((line) => line.replace(/[^\S\n]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function straighten(text: string, punctuation: boolean) {
  const quoted = text.replace(CURLY_SINGLE, "'").replace(CURLY_DOUBLE, '"');
  return punctuation ? quoted.replace(DASHES, "-").replace(ELLIPSIS, "...").replace(ODD_SPACES, " ") : quoted;
}

function luhn(digits: string) {
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

const digitCount = (text: string) => text.replace(/\D/g, "").length;
const isPhone = (match: string) => !ISO_DATE.test(match) && digitCount(match) >= 7 && digitCount(match) <= 15;

function extractor(pattern: RegExp, accept: (match: string) => boolean = () => true, clean: (match: string) => string = (m) => m) {
  return (input: string, options: Options, context: RunContext): TextResult => {
    let items = Array.from(input.matchAll(pattern), (match) => match[0]).filter(accept).map(clean);
    if (options.lowercase) items = items.map((item) => item.toLocaleLowerCase());
    if (options.unique) items = Array.from(new Set(items));
    if (options.sort) items.sort(new Intl.Collator(context.locale, { numeric: true }).compare);
    return { kind: "text", text: items.join("\n"), meta: [["found", items.length]] };
  };
}

type Alphabet = { upper: number; lower: number; digit?: number; holes?: Record<string, number> };

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

const CIRCLED_DIGITS: Record<string, number> = Object.fromEntries([
  ["0", 0x24ea],
  ...range(9).map((index) => [String(index + 1), 0x2460 + index])
]);

const ALPHABETS: Record<string, Alphabet> = {
  bold: { upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
  italic: { upper: 0x1d434, lower: 0x1d44e, holes: { h: 0x210e } },
  boldItalic: { upper: 0x1d468, lower: 0x1d482, digit: 0x1d7ce },
  script: {
    upper: 0x1d49c,
    lower: 0x1d4b6,
    holes: { B: 0x212c, E: 0x2130, F: 0x2131, H: 0x210b, I: 0x2110, L: 0x2112, M: 0x2133, R: 0x211b, e: 0x212f, g: 0x210a, o: 0x2134 }
  },
  boldScript: { upper: 0x1d4d0, lower: 0x1d4ea, digit: 0x1d7ce },
  fraktur: { upper: 0x1d504, lower: 0x1d51e, holes: { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 } },
  boldFraktur: { upper: 0x1d56c, lower: 0x1d586, digit: 0x1d7ce },
  doubleStruck: {
    upper: 0x1d538,
    lower: 0x1d552,
    digit: 0x1d7d8,
    holes: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 }
  },
  sans: { upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 },
  sansBold: { upper: 0x1d5d4, lower: 0x1d5ee, digit: 0x1d7ec },
  sansItalic: { upper: 0x1d608, lower: 0x1d622, digit: 0x1d7e2 },
  sansBoldItalic: { upper: 0x1d63c, lower: 0x1d656, digit: 0x1d7ec },
  monospace: { upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
  circled: { upper: 0x24b6, lower: 0x24d0, holes: CIRCLED_DIGITS },
  circledNegative: { upper: 0x1f150, lower: 0x1f150 },
  squared: { upper: 0x1f130, lower: 0x1f130 },
  squaredNegative: { upper: 0x1f170, lower: 0x1f170 }
};

const SMALL_CAPS = [
  0x1d00, 0x299, 0x1d04, 0x1d05, 0x1d07, 0xa730, 0x262, 0x29c, 0x26a, 0x1d0a, 0x1d0b, 0x29f, 0x1d0d, 0x274, 0x1d0f,
  0x1d18, 0x1eb, 0x280, 0xa731, 0x1d1b, 0x1d1c, 0x1d20, 0x1d21, 0x78, 0x28f, 0x1d22
];

const FLIP: Record<string, number> = {
  a: 0x250, b: 0x71, c: 0x254, d: 0x70, e: 0x1dd, f: 0x25f, g: 0x183, h: 0x265, i: 0x1d09, j: 0x27e, k: 0x29e,
  l: 0x6c, m: 0x26f, n: 0x75, o: 0x6f, p: 0x64, q: 0x62, r: 0x279, s: 0x73, t: 0x287, u: 0x6e, v: 0x28c, w: 0x28d,
  x: 0x78, y: 0x28e, z: 0x7a, A: 0x2200, B: 0x15fa, C: 0x186, D: 0x15e1, E: 0x18e, F: 0x2132, G: 0x2141, H: 0x48,
  I: 0x49, J: 0x17f, K: 0xa4d8, L: 0x2142, M: 0x57, N: 0x4e, O: 0x4f, P: 0x500, Q: 0x38c, R: 0xa4e4, S: 0x53,
  T: 0x22a5, U: 0x2229, V: 0x39b, W: 0x4d, X: 0x58, Y: 0x2144, Z: 0x5a, "0": 0x30, "1": 0x196, "2": 0x1105,
  "3": 0x190, "4": 0x3123, "5": 0x3db, "6": 0x39, "7": 0x3125, "8": 0x38, "9": 0x36, ".": 0x2d9, ",": 0x27,
  "'": 0x2c, '"': 0x201e, "?": 0xbf, "!": 0xa1, "(": 0x29, ")": 0x28, "[": 0x5d, "]": 0x5b, "{": 0x7d, "}": 0x7b,
  "<": 0x3e, ">": 0x3c, "&": 0x214b, _: 0x203e, ";": 0x61b
};

const MARKS: Record<string, number> = { strike: 0x336, shortStrike: 0x335, slash: 0x338, underline: 0x332 };
const STYLE_MARKS = new RegExp(charClass(0x332, 0x333, 0x335, 0x336, 0x338), "g");

function mapAlphabet(text: string, alphabet: Alphabet) {
  return Array.from(text.normalize("NFD"), (char) => {
    const hole = alphabet.holes?.[char];
    if (hole) return cp(hole);
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) return cp(alphabet.upper + code - 65);
    if (code >= 97 && code <= 122) return cp(alphabet.lower + code - 97);
    if (alphabet.digit !== undefined && code >= 48 && code <= 57) return cp(alphabet.digit + code - 48);
    return char;
  })
    .join("")
    .normalize("NFC");
}

const fullwidth = (text: string) =>
  Array.from(text, (char) => {
    const code = char.codePointAt(0) ?? 0;
    if (code === 32) return cp(0x3000);
    return code >= 33 && code <= 126 ? cp(code + 0xfee0) : char;
  }).join("");

const smallCaps = (text: string) =>
  Array.from(text.toLowerCase(), (char) => {
    const code = char.charCodeAt(0);
    return code >= 97 && code <= 122 ? cp(SMALL_CAPS[code - 97]) : char;
  }).join("");

function flip(text: string) {
  return graphemes(text.normalize("NFD"))
    .map((cluster) => {
      const [base = "", ...marks] = Array.from(cluster);
      return (FLIP[base] ? cp(FLIP[base]) : base) + marks.join("");
    })
    .reverse()
    .join("")
    .normalize("NFC");
}

const combine = (text: string, mark: number) =>
  graphemes(text)
    .map((cluster) => (/\s/.test(cluster) ? cluster : cluster + cp(mark)))
    .join("");

export const FANCY_STYLES = [
  "bold", "italic", "boldItalic", "script", "boldScript", "fraktur", "boldFraktur", "doubleStruck", "sans", "sansBold",
  "sansItalic", "sansBoldItalic", "monospace", "fullwidth", "smallCaps", "circled", "circledNegative", "squared",
  "squaredNegative", "upsideDown", "strike", "underline", "slash"
];

export function stylize(text: string, style: string) {
  if (ALPHABETS[style]) return mapAlphabet(text, ALPHABETS[style]);
  if (style === "fullwidth") return fullwidth(text);
  if (style === "smallCaps") return smallCaps(text);
  if (style === "upsideDown") return flip(text);
  if (MARKS[style]) return combine(text, MARKS[style]);
  return text;
}

const PLAIN_EXTRA = new Map<string, string>([
  ...SMALL_CAPS.map((code, index) => [cp(code), String.fromCharCode(97 + index)] as [string, string]),
  ...range(26).map((index) => [cp(0x1f150 + index), String.fromCharCode(65 + index)] as [string, string]),
  ...range(26).map((index) => [cp(0x1f170 + index), String.fromCharCode(65 + index)] as [string, string])
]);

export const toPlain = (text: string) =>
  Array.from(text.normalize("NFKC"), (char) => PLAIN_EXTRA.get(char) ?? char)
    .join("")
    .replace(STYLE_MARKS, "");

const styleOption = (choices: string[]): PackOption => ({ id: "style", type: "select", choices, value: choices[0] });
const directionOption: PackOption = { id: "direction", type: "select", choices: ["encode", "decode"], value: "encode" };
const turkishOption: PackOption = { id: "turkish", type: "toggle", value: false, valueTr: true };
const codeCaseOptions: PackOption[] = [
  { id: "ascii", type: "toggle", value: false, valueTr: true },
  { id: "turkish", type: "toggle", value: false }
];
const extractOptions = (unique: boolean): PackOption[] => [
  { id: "unique", type: "toggle", value: unique },
  { id: "sort", type: "toggle", value: false }
];

function codeCase(join: (parts: string[], turkish: boolean) => string) {
  return (input: string, options: Options) =>
    perLine(input, (line) => join(tokens(options.ascii ? transliterate(line) : line), Boolean(options.turkish)));
}

const joined = (separator: string, toUpper = false) => (parts: string[], turkish: boolean) =>
  parts.map((part) => (toUpper ? upper(part, turkish) : lower(part, turkish))).join(separator);

function bytesIn(input: string, base: number) {
  const tokensFound = input.trim().split(/[\s,;]+/).filter(Boolean);
  return tokensFound.map((token) => {
    const value = parseInt(token, base);
    if (!Number.isInteger(value) || value < 0 || value > 255) throw new Error(token);
    return value;
  });
}

function binaryBytes(input: string) {
  const clean = input.replace(/[^01\s]/g, "").trim();
  const groups = /\s/.test(clean) ? clean.split(/\s+/) : clean.match(/.{1,8}/g) ?? [];
  return groups.filter(Boolean).map((group) => parseInt(group, 2));
}

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: number[], pad: boolean) {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  if (pad) while (out.length % 8 !== 0) out += "=";
  return out;
}

export function base32Decode(text: string) {
  const clean = text.toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of clean) {
    const index = BASE32.indexOf(char);
    if (index < 0) throw new Error(char);
    value = ((value << 5) | index) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return out;
}

const hex = (bytes: number[]) => bytes.map((byte) => byte.toString(16).padStart(2, "0")).join(" ");

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-",
  L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-",
  W: ".--", X: "-..-", Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
  "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..",
  "'": ".----.", "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.",
  "=": "-...-", "+": ".-.-.", "-": "-....-", _: "..--.-", '"': ".-..-.", $: "...-..-", "@": ".--.-.",
  Ç: "-.-..", Ğ: "--.-.", İ: ".-..-", Ö: "---.", Ş: ".--..", Ü: "..--"
};
const MORSE_BACK = new Map(Object.entries(MORSE).map(([char, code]) => [code, char]));
const MORSE_DASHES = new RegExp(charClass(0x2010, 0x2012, 0x2013, 0x2014, 0x2015, 0x2212) + "|_", "g");
const MORSE_DOTS = new RegExp(charClass(0xb7, 0x2022, 0x2219, 0x22c5), "g");

function morseEncode(text: string) {
  return text
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((word) => Array.from(word, (char) => MORSE[char]).filter(Boolean).join(" "))
    .filter(Boolean)
    .join(" / ");
}

function morseDecode(code: string) {
  return code
    .replace(MORSE_DASHES, "-")
    .replace(MORSE_DOTS, ".")
    .trim()
    .split(/\s*\/\s*|\s{3,}/)
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((letter) => MORSE_BACK.get(letter) ?? "?")
        .join("")
    )
    .join(" ");
}

const ESCAPE_FORMATS: Record<string, (code: number) => string> = {
  js: (code) => {
    const units = String.fromCodePoint(code);
    return Array.from({ length: units.length }, (_, index) => "\\u" + units.charCodeAt(index).toString(16).padStart(4, "0")).join("");
  },
  es6: (code) => "\\u{" + code.toString(16) + "}",
  html: (code) => "&#x" + code.toString(16) + ";",
  css: (code) => "\\" + code.toString(16) + " "
};

function unicodeDecode(text: string) {
  return text
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, code: string) => cp(parseInt(code, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code: string) => cp(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => cp(parseInt(code, 10)))
    .replace(/\\([0-9a-fA-F]{1,6}) ?/g, (_, code: string) => cp(parseInt(code, 16)));
}

const GENERAL_CATEGORIES = [
  "Lu", "Ll", "Lt", "Lm", "Lo", "Mn", "Mc", "Me", "Nd", "Nl", "No", "Pc", "Pd", "Ps", "Pe", "Pi", "Pf", "Po",
  "Sm", "Sc", "Sk", "So", "Zs", "Zl", "Zp", "Cc", "Cf", "Cs", "Co"
].map((code) => [code, new RegExp(`^\\p{${code}}$`, "u")] as const);

const generalCategory = (char: string) => GENERAL_CATEGORIES.find(([, pattern]) => pattern.test(char))?.[0] ?? "Cn";
const codePoint = (code: number) => "U+" + code.toString(16).toUpperCase().padStart(4, "0");

function visibleChar(char: string, category: string) {
  const code = char.codePointAt(0) ?? 0;
  if (category.startsWith("M")) return cp(0x25cc) + char;
  if (category.startsWith("Z") || category.startsWith("C")) return codePoint(code);
  return char;
}

const VISIBLE_NAMES: Record<number, string> = {
  0x200b: "[ZWSP]", 0x200c: "[ZWNJ]", 0x200d: "[ZWJ]", 0x2060: "[WJ]", 0xfeff: "[BOM]", 0xad: "[SHY]"
};

function showWhitespace(text: string, lineEnds: boolean) {
  const dot = cp(0xb7);
  const arrow = cp(0x2192);
  const nbsp = cp(0x2423);
  const pilcrow = cp(0xb6);
  return splitLines(text)
    .map((line) =>
      Array.from(line, (char) => {
        const code = char.codePointAt(0) ?? 0;
        if (char === " ") return dot;
        if (char === "\t") return arrow + "   ";
        if (VISIBLE_NAMES[code]) return VISIBLE_NAMES[code];
        if (code === 0xa0 || code === 0x202f) return nbsp;
        if (/\s/.test(char)) return `[${codePoint(code)}]`;
        return char;
      }).join("") + (lineEnds ? pilcrow : "")
    )
    .join("\n");
}

function syllablesTr(word: string) {
  return Math.max(1, (word.match(/[aeıioöuüâîû]/gi) ?? []).length);
}

function syllablesEn(word: string) {
  const plain = word.toLowerCase().replace(/[^a-z]/g, "");
  if (plain.length <= 3) return 1;
  const trimmed = plain.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  return Math.max(1, (trimmed.match(/[aeiouy]{1,2}/g) ?? []).length);
}

function topCounts(items: string[], minimum: number, limit: number): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return Array.from(counts)
    .filter(([, count]) => count >= minimum)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

const readingTime = (wordCount: number, perMinute: number, locale: string) => duration((wordCount / perMinute) * 60, locale);

const COUNT_SAMPLE = say(
  "Wiener Tools runs in your browser. Nothing is uploaded, so your files stay with you.\n\nPaste any text and every count updates as you type. Reading time, sentences and paragraphs come along for free.",
  "Wiener Tools tarayıcınızda çalışır. Hiçbir şey yüklenmez, dosyalarınız sizde kalır.\n\nMetni yapıştırın, siz yazdıkça bütün sayılar güncellensin. Okuma süresi, cümle ve paragraf sayısı da hemen görünür."
);
const CASE_SAMPLE = say("wiener tools makes text easy", "istanbul'da ılık bir akşam yürüyüşü");
const CODE_CASE_SAMPLE = say("user profile settings", "kullanıcı profil ayarları");
const LINES_SAMPLE = say("pear\napple\nfig\napple\nbanana", "zeytin\nçilek\nelma\nçilek\nincir");
const FANCY_SAMPLE = say("Wiener Tools", "Wiener Tools");

export const TEXT_SPECS: TextSpec[] = [
  {
    slug: "word-counter",
    icon: "Text",
    group: "count",
    sample: COUNT_SAMPLE,
    preview: "stat",
    run: (input, _options, { locale }) => {
      const wordList = words(input);
      return {
        kind: "stats",
        metrics: [
          ["words", num(wordList.length, locale)],
          ["characters", num(graphemes(input).length, locale)],
          ["sentences", num(sentences(input).length, locale)],
          ["charactersNoSpaces", num(graphemes(input.replace(/\s/g, "")).length, locale)],
          ["paragraphs", num(paragraphs(input).length, locale)],
          ["readingTime", readingTime(wordList.length, 238, locale)]
        ]
      };
    }
  },
  {
    slug: "text-cleaner",
    showSpaces: true,
    icon: "Eraser",
    group: "clean",
    sample: say("  Hello    world  \n\n  second   line\nHello    world", "  Merhaba    dünya  \n\n  ikinci   satır\nMerhaba    dünya"),
    preview: "lines",
    options: [
      { id: "trimLines", type: "toggle", value: true },
      { id: "collapseSpaces", type: "toggle", value: true },
      { id: "removeEmpty", type: "toggle", value: true },
      { id: "removeInvisible", type: "toggle", value: true },
      { id: "dedupe", type: "toggle", value: true },
      { id: "straightQuotes", type: "toggle", value: false },
      { id: "stripHtml", type: "toggle", value: false },
      { id: "sort", type: "toggle", value: false }
    ],
    run: (input, options, { locale }) => {
      let text = options.stripHtml ? stripHtml(input, true, true) : input;
      if (options.removeInvisible) text = text.replace(INVISIBLE, "").replace(ODD_SPACES, " ");
      if (options.straightQuotes) text = straighten(text, true);
      let lines = splitLines(text);
      if (options.collapseSpaces) lines = lines.map((line) => line.replace(/[^\S\r\n]+/g, " "));
      if (options.trimLines) lines = lines.map((line) => line.trim());
      if (options.removeEmpty) lines = lines.filter((line) => line.trim() !== "");
      if (options.dedupe) lines = dedupe(lines, true, false);
      if (options.sort) lines = [...lines].sort(new Intl.Collator(locale, { numeric: true }).compare);
      return joinLines(lines);
    }
  },
  {
    slug: "find-replace",
    icon: "Replace",
    group: "clean",
    sample: say("The cat sat on the mat. The cat smiled.", "Kedi pencerede uyudu. Kedi uyanınca gerindi."),
    preview: "transform",
    options: [
      { id: "find", type: "text", value: "cat", valueTr: "Kedi" },
      { id: "replace", type: "text", value: "dog", valueTr: "Köpek" },
      { id: "regex", type: "toggle", value: false },
      { id: "caseSensitive", type: "toggle", value: false },
      { id: "wholeWord", type: "toggle", value: false }
    ],
    run: (input, options): TextResult => {
      const find = String(options.find);
      if (!find) return { kind: "text", text: input, meta: [["replacements", 0]] };
      const source = options.regex ? find : escapeRegex(find);
      const pattern = options.wholeWord ? `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])` : source;
      const flags = "g" + (options.caseSensitive ? "" : "i");
      const regex = unicodeRegex(pattern, flags, Boolean(options.wholeWord || !options.regex));
      const count = Array.from(input.matchAll(regex)).length;
      const replacement = options.regex ? String(options.replace) : String(options.replace).replaceAll("$", "$$$$");
      return { kind: "text", text: input.replace(regex, replacement), meta: [["replacements", count]] };
    }
  },
  {
    slug: "fancy-text-generator",
    icon: "Sparkles",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "kv",
    run: (input) => ({ kind: "variants", rows: FANCY_STYLES.map((style) => [style, stylize(input, style)]) })
  },
  {
    slug: "remove-duplicate-lines",
    icon: "ListX",
    group: "lines",
    sample: LINES_SAMPLE,
    preview: "lines",
    options: [
      { id: "caseSensitive", type: "toggle", value: true },
      { id: "trim", type: "toggle", value: true }
    ],
    run: (input, options): TextResult => {
      const lines = splitLines(input);
      const kept = dedupe(lines, Boolean(options.caseSensitive), Boolean(options.trim));
      return { kind: "text", text: joinLines(kept), meta: [["removedLines", lines.length - kept.length]] };
    }
  },
  {
    slug: "sort-lines",
    icon: "ArrowDownAZ",
    group: "lines",
    sample: LINES_SAMPLE,
    preview: "lines",
    options: [
      { id: "order", type: "select", choices: ["az", "za", "natural", "length"], value: "az" },
      { id: "caseSensitive", type: "toggle", value: false },
      { id: "unique", type: "toggle", value: false },
      { id: "removeEmpty", type: "toggle", value: true }
    ],
    run: (input, options, { locale }) => {
      let lines = splitLines(input);
      if (options.removeEmpty) lines = lines.filter((line) => line.trim() !== "");
      if (options.unique) lines = dedupe(lines, Boolean(options.caseSensitive), true);
      const order = String(options.order);
      const compare = new Intl.Collator(locale, {
        numeric: order === "natural",
        sensitivity: options.caseSensitive ? "variant" : "accent"
      }).compare;
      const sorted = order === "length" ? [...lines].sort((a, b) => a.length - b.length || compare(a, b)) : [...lines].sort(compare);
      return joinLines(order === "za" ? sorted.reverse() : sorted);
    }
  },
  {
    slug: "extract-emails",
    icon: "Mail",
    group: "extract",
    sample: say(
      "Write to ada@wienerlabs.xyz or sales@example.com. Copy ADA@wienerlabs.xyz too.",
      "Bize ada@wienerlabs.xyz ya da satis@ornek.com.tr adresinden yazın. ADA@wienerlabs.xyz de olur."
    ),
    preview: "chips",
    options: [
      { id: "unique", type: "toggle", value: true },
      { id: "lowercase", type: "toggle", value: true },
      { id: "sort", type: "toggle", value: false }
    ],
    run: extractor(EMAIL)
  },
  {
    slug: "morse-code",
    icon: "Radio",
    group: "encode",
    sample: say("SOS Wiener", "Merhaba Wiener"),
    preview: "transform",
    mono: true,
    options: [directionOption],
    run: (input, options) => (options.direction === "decode" ? morseDecode(input) : morseEncode(input))
  },
  {
    slug: "reverse-lines",
    icon: "ArrowUpDown",
    group: "lines",
    sample: say("first\nsecond\nthird", "birinci\nikinci\nüçüncü"),
    preview: "lines",
    run: (input) => joinLines(splitLines(input).reverse())
  },
  {
    slug: "remove-empty-lines",
    showSpaces: true,
    icon: "ListMinus",
    group: "lines",
    sample: say("one\n\ntwo\n   \n\nthree", "bir\n\niki\n   \n\nüç"),
    preview: "lines",
    options: [{ id: "whitespaceOnly", type: "toggle", value: true }],
    run: (input, options): TextResult => {
      const lines = splitLines(input);
      const kept = lines.filter((line) => (options.whitespaceOnly ? line.trim() !== "" : line !== ""));
      return { kind: "text", text: joinLines(kept), meta: [["removedLines", lines.length - kept.length]] };
    }
  },
  {
    slug: "shuffle-lines",
    icon: "Shuffle",
    group: "lines",
    sample: say("Ada\nGrace\nLinus\nMargaret\nKen", "Ayşe\nBarış\nCem\nDeniz\nElif"),
    preview: "lines",
    random: true,
    run: (input, _options, { random }) => {
      const lines = splitLines(input);
      for (let index = lines.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random() * (index + 1));
        [lines[index], lines[swap]] = [lines[swap], lines[index]];
      }
      return joinLines(lines);
    }
  },
  {
    slug: "trim-whitespace",
    showSpaces: true,
    icon: "AlignLeft",
    group: "lines",
    sample: say("   indented line   \n\tTabbed line  \nclean line", "   girintili satır   \n\tsekmeli satır  \ntemiz satır"),
    preview: "lines",
    options: [{ id: "side", type: "select", choices: ["both", "start", "end"], value: "both" }],
    run: (input, options) =>
      perLine(input, (line) => (options.side === "start" ? line.trimStart() : options.side === "end" ? line.trimEnd() : line.trim()))
  },
  {
    slug: "remove-extra-spaces",
    showSpaces: true,
    icon: "WrapText",
    group: "lines",
    sample: say("Too    many     spaces   here", "Burada    fazla     boşluk   var"),
    preview: "transform",
    options: [{ id: "trimLines", type: "toggle", value: true }],
    run: (input, options) =>
      perLine(input, (line) => {
        const collapsed = line.replace(/[^\S\r\n]+/g, " ");
        return options.trimLines ? collapsed.trim() : collapsed;
      })
  },
  {
    slug: "line-numbers",
    icon: "ListOrdered",
    group: "lines",
    sample: say("Preheat the oven\nMix the flour\nBake for 20 minutes", "Fırını ısıtın\nUnu karıştırın\n20 dakika pişirin"),
    preview: "lines",
    options: [
      { id: "action", type: "select", choices: ["add", "remove"], value: "add" },
      { id: "start", type: "number", value: 1, min: 0, max: 1000000 },
      { id: "separator", type: "text", value: ". " },
      { id: "pad", type: "toggle", value: false }
    ],
    run: (input, options) => {
      const lines = splitLines(input);
      if (options.action === "remove") return joinLines(lines.map((line) => line.replace(/^\s*\d+(?:[.):\]|-]\s?|\s+)/, "")));
      const start = Number(options.start) || 0;
      const width = String(start + lines.length - 1).length;
      return joinLines(lines.map((line, index) => {
        const label = String(start + index);
        return (options.pad ? label.padStart(width, " ") : label) + String(options.separator) + line;
      }));
    }
  },
  {
    slug: "uppercase",
    icon: "CaseUpper",
    group: "case",
    sample: CASE_SAMPLE,
    preview: "transform",
    options: [turkishOption],
    run: (input, options) => upper(input, Boolean(options.turkish))
  },
  {
    slug: "lowercase",
    icon: "CaseLower",
    group: "case",
    sample: say("WIENER TOOLS MAKES TEXT EASY", "İSTANBUL'DA IŞIKLI BİR AKŞAM"),
    preview: "transform",
    options: [turkishOption],
    run: (input, options) => lower(input, Boolean(options.turkish))
  },
  {
    slug: "title-case",
    icon: "Heading",
    group: "case",
    sample: CASE_SAMPLE,
    preview: "transform",
    options: [turkishOption],
    run: (input, options) => {
      const turkish = Boolean(options.turkish);
      return lower(input, turkish).replace(/(^|[\s([{"\/-])(\p{L})/gu, (_, lead: string, letter: string) => lead + upper(letter, turkish));
    }
  },
  {
    slug: "sentence-case",
    icon: "CaseSensitive",
    group: "case",
    sample: say("THIS IS LOUD. LET US CALM IT DOWN!", "BU ÇOK YÜKSEK SESLİ. BİRAZ SAKİNLEŞELİM!"),
    preview: "transform",
    options: [turkishOption],
    run: (input, options) => {
      const turkish = Boolean(options.turkish);
      return lower(input, turkish).replace(/(^\s*|[.!?]\s+)(\p{L})/gmu, (_, lead: string, letter: string) => lead + upper(letter, turkish));
    }
  },
  {
    slug: "camel-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase((parts, turkish) => parts.map((part, index) => (index === 0 ? lower(part, turkish) : capitalize(part, turkish))).join(""))
  },
  {
    slug: "pascal-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase((parts, turkish) => parts.map((part) => capitalize(part, turkish)).join(""))
  },
  {
    slug: "snake-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase(joined("_"))
  },
  {
    slug: "kebab-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase(joined("-"))
  },
  {
    slug: "constant-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase(joined("_", true))
  },
  {
    slug: "dot-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase(joined("."))
  },
  {
    slug: "path-case",
    icon: "Code",
    group: "case",
    sample: CODE_CASE_SAMPLE,
    preview: "transform",
    mono: true,
    options: codeCaseOptions,
    run: codeCase(joined("/"))
  },
  {
    slug: "strip-html-tags",
    icon: "RemoveFormatting",
    group: "clean",
    sample: say("<p>Hello <b>world</b> &amp; friends</p><script>alert(1)</script>", "<p>Merhaba <b>dünya</b> &amp; dostlar</p><script>alert(1)</script>"),
    preview: "transform",
    options: [
      { id: "keepBreaks", type: "toggle", value: true },
      { id: "decode", type: "toggle", value: true }
    ],
    run: (input, options) => stripHtml(input, Boolean(options.keepBreaks), Boolean(options.decode))
  },
  {
    slug: "smart-quotes",
    icon: "Quote",
    group: "clean",
    mono: true,
    sample: say(
      cp(0x201c) + "It" + cp(0x2019) + "s fine," + cp(0x201d) + " she said" + cp(0x2026),
      cp(0x201c) + "Olur," + cp(0x201d) + " dedi, " + cp(0x2018) + "yarın" + cp(0x2019) + " gelirim" + cp(0x2026)
    ),
    preview: "transform",
    options: [{ id: "punctuation", type: "toggle", value: true }],
    run: (input, options) => straighten(input, Boolean(options.punctuation))
  },
  {
    slug: "whitespace-visualizer",
    icon: "Eye",
    group: "clean",
    sample: say("Tab\there  " + cp(0xa0) + "and" + cp(0x200b) + "hidden", "Sekme\tburada  " + cp(0xa0) + "ve" + cp(0x200b) + "gizli"),
    preview: "transform",
    mono: true,
    options: [{ id: "lineEnds", type: "toggle", value: true }],
    run: (input, options): TextResult => {
      const trailing = splitLines(input).filter((line) => /\s$/.test(line)).length;
      return {
        kind: "text",
        text: showWhitespace(input, Boolean(options.lineEnds)),
        meta: [
          ["spaces", (input.match(/ /g) ?? []).length],
          ["tabs", (input.match(/\t/g) ?? []).length],
          ["invisible", (input.match(INVISIBLE) ?? []).length + (input.match(ODD_SPACES) ?? []).length],
          ["trailing", trailing]
        ]
      };
    }
  },
  {
    slug: "text-redactor",
    icon: "EyeOff",
    group: "clean",
    sample: say("Call +44 20 7946 0958 or mail ada@example.com", "Arayın: +90 212 555 01 23, yazın: ada@ornek.com"),
    preview: "transform",
    options: [
      { id: "emails", type: "toggle", value: true },
      { id: "phones", type: "toggle", value: true },
      { id: "cards", type: "toggle", value: true },
      { id: "urls", type: "toggle", value: false },
      { id: "ips", type: "toggle", value: false },
      { id: "style", type: "select", choices: ["block", "label"], value: "block" }
    ],
    run: (input, options): TextResult => {
      let count = 0;
      const block = cp(0x2588);
      const mask = (label: string) => (match: string) => {
        count += 1;
        return options.style === "label" ? `[${label}]` : block.repeat(graphemes(match).length);
      };
      let text = input;
      if (options.emails) text = text.replace(EMAIL, mask("EMAIL"));
      if (options.urls) text = text.replace(URL_PATTERN, mask("URL"));
      if (options.cards) text = text.replace(CARD, (match) => (luhn(match.replace(/\D/g, "")) ? mask("CARD")(match) : match));
      if (options.ips) text = text.replace(IPV4, mask("IP"));
      if (options.phones) text = text.replace(PHONE, (match) => (isPhone(match) ? mask("PHONE")(match) : match));
      return { kind: "text", text, meta: [["redactions", count]] };
    }
  },
  {
    slug: "extract-urls",
    icon: "Link",
    group: "extract",
    sample: say(
      "Docs at https://wienerlabs.xyz/docs, code on www.github.com/wienerlabs and https://example.com?a=1.",
      "Belgeler https://wienerlabs.xyz/docs adresinde, kod www.github.com/wienerlabs ve https://ornek.com?a=1 üzerinde."
    ),
    preview: "chips",
    options: extractOptions(true),
    run: extractor(URL_PATTERN, () => true, (match) => match.replace(/[.,;:!?)\]}'"]+$/, ""))
  },
  {
    slug: "extract-hashtags",
    icon: "Hash",
    group: "extract",
    sample: say("Launch day! #buildinpublic #WienerTools #privacy #buildinpublic", "Lansman günü! #girişim #WienerTools #gizlilik #girişim"),
    preview: "chips",
    options: extractOptions(true),
    run: extractor(/(?<![\p{L}\p{N}_&#])#[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*/gu)
  },
  {
    slug: "extract-mentions",
    icon: "AtSign",
    group: "extract",
    sample: say("Thanks @ada and @grace_h! Mail ops@example.com, not a mention.", "Teşekkürler @ayse ve @baris_k! ops@ornek.com bir bahsetme değil."),
    preview: "chips",
    options: extractOptions(true),
    run: extractor(/(?<![\p{L}\p{N}_.@])@[A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?/gu)
  },
  {
    slug: "extract-numbers",
    icon: "Binary",
    group: "extract",
    sample: say("Order 42 shipped 3 boxes at 19.99 each, total -12.5 off.", "42 numaralı sipariş 3 koli, tanesi 19,99, toplam -12,5 indirim."),
    preview: "chips",
    options: extractOptions(false),
    run: extractor(/[-+]?\d+(?:[.,]\d+)*(?:[eE][-+]?\d+)?/g)
  },
  {
    slug: "extract-phone-numbers",
    icon: "Phone",
    group: "extract",
    sample: say("Office +44 20 7946 0958, mobile (555) 010-4477, date 2026-03-14.", "Ofis +90 212 555 01 23, cep 0532 123 45 67, tarih 2026-03-14."),
    preview: "chips",
    options: [...extractOptions(true), { id: "normalize", type: "toggle", value: false }],
    run: (input, options, context) => {
      const result = extractor(PHONE, isPhone)(input, options, context);
      if (!options.normalize || result.kind !== "text") return result;
      const normalized = splitLines(result.text)
        .filter(Boolean)
        .map((phone) => (phone.trim().startsWith("+") ? "+" : "") + phone.replace(/\D/g, ""));
      return { ...result, text: joinLines(options.unique ? Array.from(new Set(normalized)) : normalized) };
    }
  },
  {
    slug: "character-counter",
    icon: "Type",
    group: "count",
    sample: COUNT_SAMPLE,
    preview: "stat",
    run: (input, _options, { locale }) => {
      const count = (pattern: RegExp) => (input.match(pattern) ?? []).length;
      return {
        kind: "stats",
        metrics: [
          ["characters", num(graphemes(input).length, locale)],
          ["charactersNoSpaces", num(graphemes(input.replace(/\s/g, "")).length, locale)],
          ["bytes", num(encoder.encode(input).length, locale)],
          ["letters", num(count(/\p{L}/gu), locale)],
          ["digits", num(count(/\p{N}/gu), locale)],
          ["spaces", num(count(/\s/g), locale)],
          ["punctuation", num(count(/\p{P}/gu), locale)],
          ["lines", num(input === "" ? 0 : splitLines(input).length, locale)]
        ]
      };
    }
  },
  {
    slug: "reading-time",
    icon: "Timer",
    group: "count",
    sample: COUNT_SAMPLE,
    preview: "stat",
    options: [
      { id: "readingSpeed", type: "number", value: 238, min: 50, max: 1000 },
      { id: "speakingSpeed", type: "number", value: 150, min: 50, max: 400 }
    ],
    run: (input, options, { locale }) => {
      const count = words(input).length;
      return {
        kind: "stats",
        metrics: [
          ["readingTime", readingTime(count, Math.max(1, Number(options.readingSpeed)), locale)],
          ["speakingTime", readingTime(count, Math.max(1, Number(options.speakingSpeed)), locale)],
          ["words", num(count, locale)]
        ]
      };
    }
  },
  {
    slug: "text-analyzer",
    icon: "ScanText",
    group: "count",
    sample: COUNT_SAMPLE,
    preview: "kv",
    run: (input, _options, { locale }) => {
      const wordList = words(input);
      const sentenceList = sentences(input);
      const lettersTotal = wordList.reduce((sum, word) => sum + graphemes(word).length, 0);
      const longest = wordList.reduce((best, word) => (word.length > best.length ? word : best), "");
      return {
        kind: "stats",
        metrics: [
          ["words", num(wordList.length, locale)],
          ["sentences", num(sentenceList.length, locale)],
          ["paragraphs", num(paragraphs(input).length, locale)],
          ["readingTime", readingTime(wordList.length, 238, locale)],
          ["uniqueWords", num(new Set(wordList.map((word) => word.toLocaleLowerCase())).size, locale)],
          ["characters", num(graphemes(input).length, locale)],
          ["avgWordLength", num(lettersTotal / Math.max(1, wordList.length), locale, 1)],
          ["avgSentenceLength", num(wordList.length / Math.max(1, sentenceList.length), locale, 1)],
          ["longestWord", longest || "0"]
        ],
        rowsHead: ["word", "count"],
        rows: topCounts(wordList.map((word) => word.toLocaleLowerCase()).filter((word) => word.length > 3), 1, 10)
      };
    }
  },
  {
    slug: "sentence-counter",
    icon: "Pilcrow",
    group: "count",
    sample: COUNT_SAMPLE,
    preview: "stat",
    options: [{ id: "formula", type: "select", choices: ["flesch", "atesman"], value: "flesch", valueTr: "atesman" }],
    run: (input, options, { locale }) => {
      const sentenceList = sentences(input);
      const wordList = words(input);
      const lengths = sentenceList.map((sentence) => words(sentence).length);
      const syllables = wordList.reduce((sum, word) => sum + (options.formula === "atesman" ? syllablesTr(word) : syllablesEn(word)), 0);
      const perSentence = wordList.length / Math.max(1, sentenceList.length);
      const perWord = syllables / Math.max(1, wordList.length);
      const score = options.formula === "atesman" ? 198.825 - 40.175 * perWord - 2.61 * perSentence : 206.835 - 1.015 * perSentence - 84.6 * perWord;
      return {
        kind: "stats",
        metrics: [
          ["sentences", num(sentenceList.length, locale)],
          ["avgSentenceLength", num(perSentence, locale, 1)],
          ["readability", wordList.length ? num(score, locale, 1) : "0"],
          ["longestSentence", num(Math.max(0, ...lengths), locale)],
          ["shortestSentence", num(lengths.length ? Math.min(...lengths) : 0, locale)]
        ]
      };
    }
  },
  {
    slug: "paragraph-counter",
    icon: "BookText",
    group: "count",
    sample: COUNT_SAMPLE,
    preview: "stat",
    run: (input, _options, { locale }) => {
      const list = paragraphs(input);
      const counts = list.map((paragraph) => words(paragraph).length);
      const total = counts.reduce((sum, count) => sum + count, 0);
      return {
        kind: "stats",
        metrics: [
          ["paragraphs", num(list.length, locale)],
          ["avgWordsPerParagraph", num(total / Math.max(1, list.length), locale, 1)],
          ["longestParagraph", num(Math.max(0, ...counts), locale)],
          ["shortestParagraph", num(counts.length ? Math.min(...counts) : 0, locale)]
        ],
        rowsHead: ["paragraph", "words"],
        rows: list.slice(0, 50).map((paragraph, index) => {
          const opening = words(paragraph).slice(0, 6).join(" ");
          return [`${index + 1}. ${opening}...`, counts[index]] as [string, number];
        })
      };
    }
  },
  {
    slug: "line-counter",
    icon: "Rows3",
    group: "count",
    sample: say("first line\n\nthird line is the longest one\nlast", "ilk satır\n\nüçüncü satır en uzun olanı\nson"),
    preview: "stat",
    run: (input, _options, { locale }) => {
      const lines = input === "" ? [] : splitLines(input);
      const blank = lines.filter((line) => line.trim() === "").length;
      const lengths = lines.map((line) => graphemes(line).length);
      return {
        kind: "stats",
        metrics: [
          ["lines", num(lines.length, locale)],
          ["nonBlankLines", num(lines.length - blank, locale)],
          ["blankLines", num(blank, locale)],
          ["longestLine", num(Math.max(0, ...lengths), locale)],
          ["avgLineLength", num(lengths.reduce((sum, length) => sum + length, 0) / Math.max(1, lines.length), locale, 1)]
        ]
      };
    }
  },
  {
    slug: "duplicate-word-finder",
    icon: "Repeat",
    group: "count",
    sample: say(
      "The the report is ready. The report covers the budget and the the plan for the budget.",
      "Rapor rapor hazır. Rapor bütçeyi ve planı anlatıyor, bütçe ve plan ve ve takvim."
    ),
    preview: "table",
    options: [
      { id: "minLength", type: "number", value: 3, min: 1, max: 30 },
      { id: "ignoreCase", type: "toggle", value: true }
    ],
    run: (input, options, { locale }) => {
      const all = words(input).map((word) => (options.ignoreCase ? word.toLocaleLowerCase() : word));
      const doubled: string[] = [];
      all.forEach((word, index) => {
        if (index > 0 && all[index - 1] === word) doubled.push(`${word} ${word}`);
      });
      const repeated = topCounts(all.filter((word) => graphemes(word).length >= Number(options.minLength)), 2, 30);
      return {
        kind: "stats",
        metrics: [
          ["repeatedWords", num(repeated.length, locale)],
          ["doubled", doubled.length ? doubled.join(", ") : "0"],
          ["words", num(all.length, locale)],
          ["uniqueWords", num(new Set(all).size, locale)]
        ],
        rowsHead: ["word", "count"],
        rows: repeated
      };
    }
  },
  {
    slug: "repeated-phrase-finder",
    icon: "Repeat2",
    group: "count",
    sample: say(
      "Ship small changes. We ship small changes every day because small changes are easy to review.",
      "Küçük değişiklikler yapın. Her gün küçük değişiklikler yapıyoruz çünkü küçük değişiklikler kolay incelenir."
    ),
    preview: "table",
    options: [
      { id: "size", type: "number", value: 2, min: 2, max: 8 },
      { id: "minCount", type: "number", value: 2, min: 2, max: 50 },
      { id: "ignoreCase", type: "toggle", value: true }
    ],
    run: (input, options, { locale }) => {
      const size = Math.max(2, Number(options.size));
      const phrases: string[] = [];
      for (const sentence of sentences(input)) {
        const list = words(sentence).map((word) => (options.ignoreCase ? word.toLocaleLowerCase() : word));
        for (let index = 0; index + size <= list.length; index += 1) phrases.push(list.slice(index, index + size).join(" "));
      }
      const repeated = topCounts(phrases, Math.max(2, Number(options.minCount)), 30);
      return {
        kind: "stats",
        metrics: [["repeatedPhrases", num(repeated.length, locale)], ["words", num(words(input).length, locale)]],
        rowsHead: ["phrase", "count"],
        rows: repeated
      };
    }
  },
  {
    slug: "bold-text-generator",
    icon: "Bold",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "transform",
    options: [styleOption(["bold", "sansBold", "boldItalic", "sansBoldItalic", "boldScript", "boldFraktur"])],
    run: (input, options) => stylize(input, String(options.style))
  },
  {
    slug: "italic-text-generator",
    icon: "Italic",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "transform",
    options: [styleOption(["italic", "sansItalic", "boldItalic", "sansBoldItalic"])],
    run: (input, options) => stylize(input, String(options.style))
  },
  {
    slug: "cursive-text-generator",
    icon: "PenLine",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "transform",
    options: [styleOption(["script", "boldScript"])],
    run: (input, options) => stylize(input, String(options.style))
  },
  {
    slug: "strikethrough-text",
    icon: "Strikethrough",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "transform",
    options: [styleOption(["strike", "shortStrike", "slash", "underline"])],
    run: (input, options) => stylize(input, String(options.style))
  },
  {
    slug: "upside-down-text",
    icon: "FlipVertical2",
    group: "fancy",
    sample: say("Hello, world!", "Merhaba dünya!"),
    preview: "transform",
    run: (input) => stylize(input, "upsideDown")
  },
  {
    slug: "small-caps-text",
    icon: "ALargeSmall",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "transform",
    run: (input) => stylize(input, "smallCaps")
  },
  {
    slug: "bubble-text",
    icon: "CircleDot",
    group: "fancy",
    sample: FANCY_SAMPLE,
    preview: "transform",
    options: [styleOption(["circled", "circledNegative", "squared", "squaredNegative"])],
    run: (input, options) => stylize(input, String(options.style))
  },
  {
    slug: "fancy-to-plain-text",
    icon: "Baseline",
    group: "fancy",
    sample: say(stylize("Wiener", "bold") + " " + stylize("Tools", "script"), stylize("Wiener", "bold") + " " + stylize("Tools", "script")),
    preview: "transform",
    run: (input) => toPlain(input)
  },
  {
    slug: "hex-encoder",
    icon: "Hexagon",
    group: "encode",
    sample: say("Wiener", "Çay"),
    preview: "transform",
    mono: true,
    options: [
      { id: "separator", type: "select", choices: ["space", "none", "colon", "prefix"], value: "space" },
      { id: "uppercase", type: "toggle", value: false }
    ],
    run: (input, options) => {
      const [prefix, separator] = ({ space: ["", " "], none: ["", ""], colon: ["", ":"], prefix: ["0x", " "] } as Record<string, [string, string]>)[
        String(options.separator)
      ] ?? ["", " "];
      return bytesOf(input)
        .map((byte) => {
          const digits = byte.toString(16).padStart(2, "0");
          return prefix + (options.uppercase ? digits.toUpperCase() : digits);
        })
        .join(separator);
    }
  },
  {
    slug: "hex-decoder",
    icon: "Hexagon",
    group: "encode",
    sample: say("57 69 65 6e 65 72", "c3 87 61 79"),
    preview: "transform",
    mono: true,
    run: (input) => {
      const clean = input.replace(/0x/gi, "").replace(/[^0-9a-f]/gi, "");
      if (clean.length % 2 !== 0) throw new Error("odd length");
      return textOf((clean.match(/../g) ?? []).map((pair) => parseInt(pair, 16)));
    }
  },
  {
    slug: "binary-converter",
    icon: "Binary",
    group: "encode",
    sample: say("Hi", "Selam"),
    preview: "transform",
    mono: true,
    options: [directionOption],
    run: (input, options) =>
      options.direction === "decode"
        ? textOf(binaryBytes(input))
        : bytesOf(input)
            .map((byte) => byte.toString(2).padStart(8, "0"))
            .join(" ")
  },
  {
    slug: "ascii-converter",
    icon: "Sigma",
    group: "encode",
    sample: say("Wiener", "Ağ"),
    preview: "transform",
    mono: true,
    options: [directionOption],
    run: (input, options) => (options.direction === "decode" ? textOf(bytesIn(input, 10)) : bytesOf(input).join(" "))
  },
  {
    slug: "octal-converter",
    icon: "Sigma",
    group: "encode",
    sample: say("Wiener", "Ağ"),
    preview: "transform",
    mono: true,
    options: [directionOption],
    run: (input, options) =>
      options.direction === "decode"
        ? textOf(bytesIn(input, 8))
        : bytesOf(input)
            .map((byte) => byte.toString(8).padStart(3, "0"))
            .join(" ")
  },
  {
    slug: "unicode-converter",
    icon: "Braces",
    group: "encode",
    sample: say("Café " + cp(0x1f600), "Çağrı " + cp(0x1f600)),
    preview: "transform",
    mono: true,
    options: [
      directionOption,
      { id: "format", type: "select", choices: ["js", "es6", "html", "css"], value: "js" },
      { id: "all", type: "toggle", value: false }
    ],
    run: (input, options) => {
      if (options.direction === "decode") return unicodeDecode(input);
      const format = ESCAPE_FORMATS[String(options.format)] ?? ESCAPE_FORMATS.js;
      return Array.from(input, (char) => {
        const code = char.codePointAt(0) ?? 0;
        return options.all || code > 126 ? format(code) : char;
      }).join("");
    }
  },
  {
    slug: "code-point-converter",
    icon: "Fingerprint",
    group: "encode",
    sample: say("Hi " + cp(0x1f44b), "Çay " + cp(0x2615)),
    preview: "transform",
    mono: true,
    options: [directionOption],
    run: (input, options) =>
      options.direction === "decode"
        ? Array.from(input.matchAll(/(?:U\+|0x)([0-9a-f]{1,6})/gi), (match) => cp(parseInt(match[1], 16))).join("")
        : Array.from(input, (char) => codePoint(char.codePointAt(0) ?? 0)).join(" ")
  },
  {
    slug: "base32-encoder",
    icon: "SquareAsterisk",
    group: "encode",
    sample: say("Wiener Tools", "Wiener Tools"),
    preview: "transform",
    mono: true,
    options: [directionOption, { id: "padding", type: "toggle", value: true }],
    run: (input, options): string | TextResult => {
      if (options.direction !== "decode") return base32Encode(bytesOf(input), Boolean(options.padding));
      const bytes = base32Decode(input);
      try {
        return textOf(bytes);
      } catch {
        return { kind: "text", text: hex(bytes), meta: [["format", "hex"]] };
      }
    }
  },
  {
    slug: "rot13",
    icon: "Undo2",
    group: "encode",
    sample: say("Hello, Wiener!", "Merhaba, Wiener!"),
    preview: "transform",
    mono: true,
    options: [{ id: "variant", type: "select", choices: ["rot13", "rot47"], value: "rot13" }],
    run: (input, options) =>
      options.variant === "rot47"
        ? input.replace(/[!-~]/g, (char) => String.fromCharCode(33 + ((char.charCodeAt(0) - 33 + 47) % 94)))
        : input.replace(/[a-z]/gi, (char) => {
            const base = char <= "Z" ? 65 : 97;
            return String.fromCharCode(((char.charCodeAt(0) - base + 13) % 26) + base);
          })
  },
  {
    slug: "html-entities",
    icon: "Code",
    group: "encode",
    sample: say("<b>Tom & Jerry</b>", "<b>Çay & simit</b>"),
    preview: "transform",
    mono: true,
    options: [{ id: "nonAscii", type: "toggle", value: false }],
    run: (input, options) =>
      Array.from(input, (char) => {
        const named: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
        if (named[char]) return named[char];
        const code = char.codePointAt(0) ?? 0;
        return options.nonAscii && code > 126 ? `&#x${code.toString(16)};` : char;
      }).join("")
  },
  {
    slug: "html-decode",
    icon: "Code",
    group: "encode",
    sample: say("Tom &amp; Jerry &lt;3 &quot;caf&#233;&quot;", "&Ccedil;ay &amp; simit &lt;3 &#287;"),
    preview: "transform",
    mono: true,
    run: (input) => decodeEntities(input)
  },
  {
    slug: "json-escape",
    icon: "FileJson",
    group: "encode",
    sample: say('Line one\nShe said "hi"\tdone', 'Birinci satır\n"Merhaba" dedi\tbitti'),
    preview: "transform",
    mono: true,
    options: [
      { id: "quotes", type: "toggle", value: true },
      { id: "asciiOnly", type: "toggle", value: false }
    ],
    run: (input, options) => {
      let json = JSON.stringify(input);
      if (options.asciiOnly) {
        let out = "";
        for (let index = 0; index < json.length; index += 1) {
          const code = json.charCodeAt(index);
          out += code > 126 ? "\\u" + code.toString(16).padStart(4, "0") : json[index];
        }
        json = out;
      }
      return options.quotes ? json : json.slice(1, -1);
    }
  },
  {
    slug: "json-unescape",
    icon: "FileJson",
    group: "encode",
    sample: say('"Line one\\nShe said \\"hi\\""', '"Birinci satır\\n\\"Merhaba\\" dedi"'),
    preview: "transform",
    mono: true,
    run: (input) => {
      const text = input.trim();
      const literal = (text.startsWith('"') && text.endsWith('"') && text.length > 1 ? text : `"${text}"`)
        .replace(/\n/g, "\\n")
        .replace(/\t/g, "\\t");
      const value: unknown = JSON.parse(literal);
      if (typeof value !== "string") throw new Error("not a string");
      return value;
    }
  },
  {
    slug: "unicode-inspector",
    icon: "ScanSearch",
    group: "encode",
    sample: say("Aé" + cp(0x200b) + cp(0x1f600), "Iı" + cp(0x200b) + cp(0x1f600)),
    preview: "table",
    run: (input, _options, { label }) => ({
      kind: "table",
      head: [label("col.char"), label("col.codePoint"), label("col.utf8"), label("col.category")],
      rows: Array.from(input)
        .slice(0, 1000)
        .map((char) => {
          const category = generalCategory(char);
          return [
            visibleChar(char, category),
            codePoint(char.codePointAt(0) ?? 0),
            hex(bytesOf(char)).toUpperCase(),
            `${label("cat." + category[0])} (${category})`
          ];
        })
    })
  },
  {
    slug: "regex-escape",
    icon: "Regex",
    group: "encode",
    sample: say("price (USD) $9.99?", "fiyat (TL) $9.99?"),
    preview: "transform",
    mono: true,
    options: [{ id: "slashes", type: "toggle", value: false }],
    run: (input, options) => {
      const escaped = escapeRegex(input);
      return options.slashes ? escaped.replace(/\//g, "\\/") : escaped;
    }
  }
];
