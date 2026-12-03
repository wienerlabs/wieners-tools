import type { Metric, OptionValue, Options, PackOption, PreviewStyle, RunContext, TextResult, TextSpec } from "./types";

const cp = (...codes: number[]) => String.fromCodePoint(...codes);
const TIMES = cp(0xd7);
const DAY = 86400000;
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TEN = BigInt(10);
const THOUSAND = BigInt(1000);

const n = (value: OptionValue) => {
  const parsed = typeof value === "number" ? value : parseNumber(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
};

export function parseNumber(text: string) {
  const clean = text.trim().replace(/\s/g, "");
  if (!clean) return Number.NaN;
  const lastComma = clean.lastIndexOf(",");
  const lastDot = clean.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    return lastComma > lastDot ? Number(clean.replace(/\./g, "").replace(",", ".")) : Number(clean.replace(/,/g, ""));
  }
  if (lastComma > -1) {
    const parts = clean.split(",");
    return parts.length === 2 && parts[1].length !== 3 ? Number(clean.replace(",", ".")) : Number(clean.replace(/,/g, ""));
  }
  return Number(clean);
}

const fmt = (value: number, locale: string, digits = 2) =>
  Number.isFinite(value) ? new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value) : "-";
const money = (value: number, locale: string) =>
  Number.isFinite(value) ? new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) : "-";
const pct = (value: number, locale: string, digits = 2) =>
  Number.isFinite(value) ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format(value / 100) : "-";
const stats = (metrics: Metric[], table?: { head: string[]; rows: string[][] }): TextResult => ({
  kind: "stats",
  metrics,
  ...(table ? { table } : {})
});

const num = (id: string, value: number, min = 0, max = 1e12, step = 1, valueTr?: number): PackOption => ({
  id,
  type: "number",
  value,
  min,
  max,
  step,
  ...(valueTr !== undefined ? { valueTr } : {})
});
const sel = (id: string, choices: string[], value = choices[0], valueTr?: string): PackOption => ({
  id,
  type: "select",
  choices,
  value,
  ...(valueTr !== undefined ? { valueTr } : {})
});
const date = (id: string, value: string): PackOption => ({ id, type: "date", value });
const time = (id: string, value: string): PackOption => ({ id, type: "time", value });
const toggle = (id: string, value: boolean): PackOption => ({ id, type: "toggle", value });

function calc(
  slug: string,
  icon: string,
  group: string,
  options: PackOption[],
  run: (options: Options, context: RunContext) => TextResult,
  preview: PreviewStyle = "calc"
): TextSpec {
  return { slug, icon, group, sample: "", input: false, options, preview, run: (_input, values, context) => run(values, context) };
}

function amortize(principal: number, monthlyRate: number, months: number) {
  const payment = monthlyRate === 0 ? principal / months : (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
  const rows: Array<{ month: number; interest: number; principal: number; balance: number }> = [];
  let balance = principal;
  for (let month = 1; month <= months; month += 1) {
    const interest = balance * monthlyRate;
    const part = Math.min(balance, payment - interest);
    balance = Math.max(0, balance - part);
    rows.push({ month, interest, principal: part, balance });
  }
  return { payment, rows };
}

function parseDate(value: OptionValue) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error("date");
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function today() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

const dateOr = (value: OptionValue) => (String(value) ? parseDate(value) : today());
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
const isWeekend = (value: Date) => value.getUTCDay() === 0 || value.getUTCDay() === 6;
const longDate = (value: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(value);

function calendarDiff(from: Date, to: Date) {
  let years = to.getUTCFullYear() - from.getUTCFullYear();
  let months = to.getUTCMonth() - from.getUTCMonth();
  let days = to.getUTCDate() - from.getUTCDate();
  if (days < 0) {
    months -= 1;
    days += daysInMonth(to.getUTCFullYear(), to.getUTCMonth() - 1);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

function businessDays(from: Date, to: Date, includeEnd: boolean) {
  let count = 0;
  const step = from <= to ? 1 : -1;
  const end = includeEnd ? to.getTime() + step * DAY : to.getTime();
  for (let at = from.getTime(); step > 0 ? at < end : at > end; at += step * DAY) {
    if (!isWeekend(new Date(at))) count += 1;
  }
  return count;
}

export function isoWeek(value: Date) {
  const day = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  return { week: Math.ceil(((day.getTime() - yearStart) / DAY + 1) / 7), year: day.getUTCFullYear() };
}

function zonedTime(value: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).formatToParts(value);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
}

const offsetMinutes = (value: Date, zone: string) => Math.round((zonedTime(value, zone) - value.getTime()) / 60000);

export function wallTimeToUtc(day: Date, clock: string, zone: string) {
  const [hours = 0, minutes = 0] = clock.split(":").map(Number);
  const guess = day.getTime() + (hours * 60 + minutes) * 60000;
  const first = offsetMinutes(new Date(guess), zone);
  const second = offsetMinutes(new Date(guess - first * 60000), zone);
  return new Date(guess - second * 60000);
}

const offsetLabel = (minutes: number) => {
  const sign = minutes < 0 ? "-" : "+";
  const absolute = Math.abs(minutes);
  return `UTC${sign}${String(Math.floor(absolute / 60)).padStart(2, "0")}:${String(absolute % 60).padStart(2, "0")}`;
};

const FALLBACK_ZONES = [
  "UTC", "Europe/Istanbul", "Europe/London", "Europe/Berlin", "Europe/Paris", "Europe/Moscow", "Asia/Dubai", "Asia/Kolkata",
  "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney", "America/New_York", "America/Chicago", "America/Denver",
  "America/Los_Angeles", "America/Sao_Paulo"
];
const ZONES: string[] =
  typeof Intl.supportedValuesOf === "function" ? Array.from(new Set(["UTC", ...Intl.supportedValuesOf("timeZone")])) : FALLBACK_ZONES;
const WORLD = ["Europe/London", "Europe/Istanbul", "Asia/Dubai", "Asia/Tokyo", "America/New_York", "America/Los_Angeles"];

function parseDuration(text: string) {
  let total = 0;
  for (const line of text.split(/\n|\+|,/)) {
    const clock = line.trim().match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (clock) {
      total += Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3] ?? 0);
      continue;
    }
    for (const match of line.matchAll(/(\d+(?:[.,]\d+)?)\s*(gün|g|days?|d|saat|sa|hours?|hrs?|h|dakika|dk|minutes?|mins?|m|saniye|sn|seconds?|secs?|s)\b/gi)) {
      const amount = Number(match[1].replace(",", "."));
      const unit = match[2].toLowerCase();
      if (/^(gün|g|d|day|days)$/.test(unit)) total += amount * 86400;
      else if (/^(saat|sa|h|hour|hours|hr|hrs)$/.test(unit)) total += amount * 3600;
      else if (/^(dakika|dk|m|min|mins|minute|minutes)$/.test(unit)) total += amount * 60;
      else total += amount;
    }
  }
  return Math.round(total);
}

const clockText = (seconds: number) => {
  const sign = seconds < 0 ? "-" : "";
  const absolute = Math.abs(seconds);
  const hours = Math.floor(absolute / 3600);
  const minutes = Math.floor((absolute % 3600) / 60);
  return `${sign}${hours}:${String(minutes).padStart(2, "0")}:${String(Math.round(absolute % 60)).padStart(2, "0")}`;
};

function isoDuration(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const day = days ? `${days}D` : "";
  const clock = `${hours ? `${hours}H` : ""}${minutes ? `${minutes}M` : ""}${rest ? `${rest}S` : ""}`;
  return day || clock ? `P${day}${clock ? `T${clock}` : ""}` : "PT0S";
}

const numbers = (text: string) =>
  (text.match(/-?\d+(?:[.,]\d+)*/g) ?? []).map((token) => parseNumber(token)).filter((value) => Number.isFinite(value));

function quantile(sorted: number[], q: number) {
  if (sorted.length === 0) return Number.NaN;
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const next = sorted[base + 1] ?? sorted[base];
  return sorted[base] + (position - base) * (next - sorted[base]);
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < ZERO ? -a : a;
  let y = b < ZERO ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x;
}

function factorize(value: number) {
  const factors: Array<[number, number]> = [];
  let rest = value;
  for (let divisor = 2; divisor * divisor <= rest; divisor += divisor === 2 ? 1 : 2) {
    let power = 0;
    while (rest % divisor === 0) {
      rest /= divisor;
      power += 1;
    }
    if (power) factors.push([divisor, power]);
  }
  if (rest > 1) factors.push([rest, 1]);
  return factors;
}

function isPrime(value: number) {
  if (!Number.isInteger(value) || value < 2) return false;
  if (value % 2 === 0) return value === 2;
  for (let divisor = 3; divisor * divisor <= value; divisor += 2) if (value % divisor === 0) return false;
  return true;
}

type Fraction = { num: bigint; den: bigint };

function parseFraction(text: string): Fraction {
  const clean = text.trim();
  const mixed = clean.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = BigInt(mixed[1]);
    const part = BigInt(mixed[2]);
    const den = BigInt(mixed[3]);
    return reduce({ num: whole * den + (whole < ZERO || mixed[1].startsWith("-") ? -part : part), den });
  }
  const simple = clean.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (simple) return reduce({ num: BigInt(simple[1]), den: BigInt(simple[2]) });
  const decimal = clean.replace(",", ".").match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (decimal) {
    const digits = decimal[3] ?? "";
    const den = TEN ** BigInt(digits.length);
    const value = BigInt(decimal[2] + digits) * (decimal[1] ? -ONE : ONE);
    return reduce({ num: value, den });
  }
  throw new Error("fraction");
}

function reduce({ num: top, den }: Fraction): Fraction {
  if (den === ZERO) throw new Error("division by zero");
  const divisor = gcd(top, den) || ONE;
  const sign = den < ZERO ? -ONE : ONE;
  return { num: (top / divisor) * sign, den: (den / divisor) * sign };
}

const fractionText = ({ num: top, den }: Fraction) => (den === ONE ? String(top) : `${top}/${den}`);

function mixedText({ num: top, den }: Fraction) {
  const whole = top / den;
  const rest = (top < ZERO ? -top : top) % den;
  if (rest === ZERO) return String(whole);
  return whole === ZERO ? `${top < ZERO ? "-" : ""}${rest}/${den}` : `${whole} ${rest}/${den}`;
}

const ROMAN: Array<[number, string]> = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"],
  [5, "V"], [4, "IV"], [1, "I"]
];

export function toRoman(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 3999) throw new Error("range");
  let rest = value;
  let out = "";
  for (const [amount, symbol] of ROMAN) {
    while (rest >= amount) {
      out += symbol;
      rest -= amount;
    }
  }
  return out;
}

export function fromRoman(text: string) {
  const clean = text.trim().toUpperCase();
  if (!/^[MDCLXVI]+$/.test(clean)) throw new Error("roman");
  const values: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let total = 0;
  for (let index = 0; index < clean.length; index += 1) {
    const current = values[clean[index]];
    const next = values[clean[index + 1]] ?? 0;
    total += current < next ? -current : current;
  }
  if (toRoman(total) !== clean) throw new Error("roman");
  return total;
}

const TR_ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TR_TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const TR_SCALES = ["", "bin", "milyon", "milyar", "trilyon", "katrilyon", "kentilyon"];
const EN_ONES = [
  "", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
  "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"
];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = ["", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion"];

function groupsOf(value: bigint) {
  const groups: number[] = [];
  let rest = value;
  do {
    groups.push(Number(rest % THOUSAND));
    rest /= THOUSAND;
  } while (rest > ZERO);
  return groups;
}

function trHundreds(value: number) {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  return [hundreds ? `${hundreds === 1 ? "" : TR_ONES[hundreds] + " "}yüz` : "", TR_TENS[Math.floor(rest / 10)], TR_ONES[rest % 10]]
    .filter(Boolean)
    .join(" ");
}

function enHundreds(value: number) {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  const tail = rest < 20 ? EN_ONES[rest] : `${EN_TENS[Math.floor(rest / 10)]}${rest % 10 ? "-" + EN_ONES[rest % 10] : ""}`;
  return [hundreds ? `${EN_ONES[hundreds]} hundred` : "", tail].filter(Boolean).join(" ");
}

export function integerWords(value: bigint, language: string) {
  if (value === ZERO) return language === "tr" ? "sıfır" : "zero";
  const negative = value < ZERO;
  const groups = groupsOf(negative ? -value : value);
  if (groups.length > TR_SCALES.length) throw new Error("too large");
  const words = groups
    .map((group, index) => {
      if (group === 0) return "";
      if (language === "tr") {
        if (index === 1 && group === 1) return "bin";
        return [trHundreds(group), TR_SCALES[index]].filter(Boolean).join(" ");
      }
      return [enHundreds(group), EN_SCALES[index]].filter(Boolean).join(" ");
    })
    .filter(Boolean)
    .reverse()
    .join(" ");
  return (negative ? (language === "tr" ? "eksi " : "minus ") : "") + words;
}

function splitDecimal(text: string) {
  const value = parseNumber(text);
  if (!Number.isFinite(value)) throw new Error("number");
  const fixed = Math.abs(value).toFixed(10).replace(/0+$/, "").replace(/\.$/, "");
  const [whole, decimals = ""] = fixed.split(".");
  return { negative: value < 0, whole: BigInt(whole), decimals };
}

const CURRENCIES: Record<string, { tr: [string, string]; en: [string, string, string, string] }> = {
  TRY: { tr: ["lira", "kuruş"], en: ["Turkish lira", "Turkish lira", "kuruş", "kuruş"] },
  USD: { tr: ["dolar", "sent"], en: ["dollar", "dollars", "cent", "cents"] },
  EUR: { tr: ["avro", "sent"], en: ["euro", "euros", "cent", "cents"] },
  GBP: { tr: ["sterlin", "peni"], en: ["pound", "pounds", "penny", "pence"] }
};

type Unit = [string, number];

const UNITS: Record<string, Unit[]> = {
  length: [["mm", 0.001], ["cm", 0.01], ["m", 1], ["km", 1000], ["in", 0.0254], ["ft", 0.3048], ["yd", 0.9144], ["mi", 1609.344], ["nmi", 1852]],
  weight: [["mg", 1e-6], ["g", 0.001], ["kg", 1], ["t", 1000], ["oz", 0.028349523125], ["lb", 0.45359237], ["st", 6.35029318]],
  speed: [["ms", 1], ["kmh", 1 / 3.6], ["mph", 0.44704], ["kn", 1852 / 3600], ["fts", 0.3048]],
  area: [
    ["mm2", 1e-6], ["cm2", 1e-4], ["m2", 1], ["donum", 1000], ["ha", 1e4], ["km2", 1e6], ["in2", 0.00064516], ["ft2", 0.09290304],
    ["yd2", 0.83612736], ["ac", 4046.8564224], ["mi2", 2589988.110336]
  ],
  volume: [
    ["ml", 0.001], ["l", 1], ["m3", 1000], ["tsp", 0.00492892159375], ["tbsp", 0.01478676478125], ["floz", 0.0295735295625],
    ["cup", 0.2365882365], ["pt", 0.473176473], ["qt", 0.946352946], ["gal", 3.785411784], ["ukgal", 4.54609]
  ],
  data: [
    ["bit", 0.125], ["B", 1], ["KB", 1e3], ["MB", 1e6], ["GB", 1e9], ["TB", 1e12], ["KiB", 1024], ["MiB", 1024 ** 2], ["GiB", 1024 ** 3],
    ["TiB", 1024 ** 4]
  ],
  temperature: [["c", 1], ["f", 1], ["k", 1]]
};

const UNIT_ALIASES: Record<string, string> = {
  mm: "mm", cm: "cm", m: "m", km: "km", in: "in", inch: "in", inches: "in", ft: "ft", feet: "ft", foot: "ft", yd: "yd", mi: "mi",
  mile: "mi", miles: "mi", nmi: "nmi", mg: "mg", g: "g", gr: "g", kg: "kg", t: "t", ton: "t", oz: "oz", lb: "lb", lbs: "lb", st: "st",
  "m/s": "ms", ms: "ms", "km/h": "kmh", kmh: "kmh", kph: "kmh", mph: "mph", kn: "kn", knot: "kn", knots: "kn", "ft/s": "fts",
  mm2: "mm2", cm2: "cm2", m2: "m2", ha: "ha", km2: "km2", dönüm: "donum", donum: "donum", in2: "in2", ft2: "ft2", sqft: "ft2", yd2: "yd2",
  ac: "ac", acre: "ac", acres: "ac", mi2: "mi2", ml: "ml", l: "l", lt: "l", litre: "l", liter: "l", m3: "m3", tsp: "tsp", tbsp: "tbsp",
  floz: "floz", cup: "cup", cups: "cup", pt: "pt", qt: "qt", gal: "gal", gallon: "gal", ukgal: "ukgal", bit: "bit", b: "B", kb: "KB",
  mb: "MB", gb: "GB", tb: "TB", kib: "KiB", mib: "MiB", gib: "GiB", tib: "TiB", c: "c", "°c": "c", f: "f", "°f": "f", k: "k"
};

function toCelsius(value: number, unit: string) {
  if (unit === "f") return ((value - 32) * 5) / 9;
  if (unit === "k") return value - 273.15;
  return value;
}

function fromCelsius(value: number, unit: string) {
  if (unit === "f") return (value * 9) / 5 + 32;
  if (unit === "k") return value + 273.15;
  return value;
}

function convertAll(quantity: string, value: number, from: string, locale: string): Array<[string, string]> {
  const units = UNITS[quantity];
  if (quantity === "temperature") {
    const celsius = toCelsius(value, from);
    return units.map(([unit]) => [`unit.${unit}`, fmt(fromCelsius(celsius, unit), locale, 4)]);
  }
  const factor = units.find(([unit]) => unit === from)?.[1] ?? 1;
  const base = value * factor;
  return units.map(([unit, size]) => [`unit.${unit}`, fmt(base / size, locale, 6)]);
}

function findUnit(token: string): [string, string] | null {
  const key = UNIT_ALIASES[token] ?? UNIT_ALIASES[token.toLowerCase()];
  if (!key) return null;
  for (const [quantity, units] of Object.entries(UNITS)) if (units.some(([unit]) => unit === key)) return [quantity, key];
  return null;
}

function converter(slug: string, icon: string, quantity: string, value: number, from: string, fromTr = from): TextSpec {
  return calc(
    slug,
    icon,
    "units",
    [num("value", value, -1e15, 1e15, 0.01), sel("from", UNITS[quantity].map(([unit]) => `${unit}`), from, fromTr)],
    (options, { locale }) => ({ kind: "variants", rows: convertAll(quantity, n(options.value), String(options.from), locale) }),
    "kv"
  );
}

const ratioText = (a: number, b: number) => {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0) return `${a}:${b}`;
  const divisor = Number(gcd(BigInt(a), BigInt(b)));
  return `${a / divisor}:${b / divisor}`;
};

const ACTIVITY: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, veryActive: 1.9 };

function parseClock(text: string) {
  const parts = String(text).trim().split(":").map(Number);
  if (parts.some((part) => !Number.isFinite(part))) throw new Error("time");
  return parts.reduce((total, part) => total * 60 + part, 0);
}

export const CALC_SPECS: TextSpec[] = [
  calc(
    "loan-calculator",
    "Landmark",
    "finance",
    [num("amount", 25000, 0, 1e12, 100, 500000), num("rate", 7, 0, 500, 0.01, 40), num("years", 5, 0.1, 50, 0.5)],
    (options, { locale, label }) => {
      const months = Math.max(1, Math.round(n(options.years) * 12));
      const { payment, rows } = amortize(n(options.amount), n(options.rate) / 1200, months);
      return stats(
        [
          ["monthlyPayment", money(payment, locale)],
          ["totalInterest", money(payment * months - n(options.amount), locale)],
          ["totalPayment", money(payment * months, locale)]
        ],
        {
          head: ["month", "payment", "principalPart", "interest", "balance"].map(label),
          rows: rows.map((row) => [String(row.month), money(payment, locale), money(row.principal, locale), money(row.interest, locale), money(row.balance, locale)])
        }
      );
    }
  ),
  calc(
    "mortgage-calculator",
    "House",
    "finance",
    [
      num("price", 400000, 0, 1e13, 1000, 5000000),
      num("downPayment", 20, 0, 100, 1),
      num("rate", 6.5, 0, 200, 0.01, 38),
      num("years", 30, 1, 50, 1, 10)
    ],
    (options, { locale, label }) => {
      const loan = n(options.price) * (1 - n(options.downPayment) / 100);
      const months = Math.max(1, Math.round(n(options.years) * 12));
      const { payment, rows } = amortize(loan, n(options.rate) / 1200, months);
      const years = Array.from({ length: Math.ceil(months / 12) }, (_, year) => {
        const slice = rows.slice(year * 12, year * 12 + 12);
        return [
          String(year + 1),
          money(slice.reduce((sum, row) => sum + row.principal, 0), locale),
          money(slice.reduce((sum, row) => sum + row.interest, 0), locale),
          money(slice[slice.length - 1]?.balance ?? 0, locale)
        ];
      });
      return stats(
        [
          ["monthlyPayment", money(payment, locale)],
          ["loanAmount", money(loan, locale)],
          ["totalInterest", money(payment * months - loan, locale)],
          ["totalPayment", money(payment * months + n(options.price) - loan, locale)]
        ],
        { head: ["year", "principalPart", "interest", "balance"].map(label), rows: years }
      );
    }
  ),
  calc(
    "compound-interest",
    "TrendingUp",
    "finance",
    [
      num("principal", 10000, 0, 1e13, 100),
      num("monthly", 200, 0, 1e12, 10),
      num("rate", 7, 0, 500, 0.01, 30),
      num("years", 10, 1, 100, 1),
      sel("compounding", ["monthly", "quarterly", "yearly"])
    ],
    (options, { locale, label }) => {
      const periods = ({ monthly: 12, quarterly: 4, yearly: 1 } as Record<string, number>)[String(options.compounding)] ?? 12;
      const every = 12 / periods;
      let balance = n(options.principal);
      let contributed = balance;
      const table: string[][] = [];
      for (let month = 1; month <= n(options.years) * 12; month += 1) {
        balance += n(options.monthly);
        contributed += n(options.monthly);
        if (month % every === 0) balance *= 1 + n(options.rate) / 100 / periods;
        if (month % 12 === 0) table.push([String(month / 12), money(contributed, locale), money(balance - contributed, locale), money(balance, locale)]);
      }
      return stats(
        [
          ["futureValue", money(balance, locale)],
          ["totalContributions", money(contributed, locale)],
          ["interestEarned", money(balance - contributed, locale)]
        ],
        { head: ["year", "totalContributions", "interestEarned", "balance"].map(label), rows: table }
      );
    }
  ),
  calc(
    "simple-interest",
    "Percent",
    "finance",
    [num("principal", 10000, 0, 1e13, 100), num("rate", 10, 0, 500, 0.01, 40), num("years", 3, 0, 100, 0.5)],
    (options, { locale }) => {
      const interest = (n(options.principal) * n(options.rate) * n(options.years)) / 100;
      return stats([
        ["interest", money(interest, locale)],
        ["total", money(n(options.principal) + interest, locale)],
        ["monthlyInterest", money(interest / Math.max(1, n(options.years) * 12), locale)]
      ]);
    }
  ),
  calc(
    "cagr-calculator",
    "ChartLine",
    "finance",
    [num("startValue", 1000, 0, 1e15, 1), num("endValue", 2500, 0, 1e15, 1), num("years", 5, 0.1, 200, 0.5)],
    (options, { locale }) => {
      const growth = n(options.endValue) / n(options.startValue);
      return stats([
        ["cagr", pct(((growth ** (1 / n(options.years))) - 1) * 100, locale)],
        ["totalGrowth", pct((growth - 1) * 100, locale)],
        ["multiple", `${fmt(growth, locale)}${TIMES}`]
      ]);
    }
  ),
  calc(
    "sip-calculator",
    "PiggyBank",
    "finance",
    [num("monthly", 1000, 0, 1e12, 10, 5000), num("rate", 12, 0, 200, 0.1, 30), num("years", 10, 1, 60, 1)],
    (options, { locale }) => {
      const months = n(options.years) * 12;
      const rate = n(options.rate) / 1200;
      const value = rate === 0 ? n(options.monthly) * months : n(options.monthly) * (((1 + rate) ** months - 1) / rate) * (1 + rate);
      const invested = n(options.monthly) * months;
      return stats([
        ["futureValue", money(value, locale)],
        ["invested", money(invested, locale)],
        ["gains", money(value - invested, locale)]
      ]);
    }
  ),
  calc(
    "inflation-calculator",
    "TrendingDown",
    "finance",
    [num("amount", 1000, 0, 1e13, 10), num("rate", 3, -50, 1000, 0.1, 40), num("years", 10, 1, 100, 1)],
    (options, { locale }) => {
      const factor = (1 + n(options.rate) / 100) ** n(options.years);
      return stats([
        ["futureCost", money(n(options.amount) * factor, locale)],
        ["purchasingPower", money(n(options.amount) / factor, locale)],
        ["priceIncrease", pct((factor - 1) * 100, locale)]
      ]);
    }
  ),
  calc(
    "savings-goal",
    "Target",
    "finance",
    [num("goal", 20000, 1, 1e13, 100), num("current", 2000, 0, 1e13, 100), num("monthly", 500, 0, 1e12, 10), num("rate", 4, 0, 200, 0.1, 35)],
    (options, { locale, label }) => {
      let balance = n(options.current);
      let months = 0;
      while (balance < n(options.goal) && months < 1200) {
        balance = balance * (1 + n(options.rate) / 1200) + n(options.monthly);
        months += 1;
      }
      const reached = balance >= n(options.goal);
      const contributed = n(options.current) + n(options.monthly) * months;
      return stats([
        ["timeToGoal", reached ? `${Math.floor(months / 12)} ${label("yearsShort")} ${months % 12} ${label("monthsShort")}` : label("notReached")],
        ["totalContributions", money(contributed, locale)],
        ["interestEarned", money(Math.max(0, balance - contributed), locale)]
      ]);
    }
  ),
  calc(
    "rule-of-72",
    "Hourglass",
    "finance",
    [num("rate", 8, 0.01, 1000, 0.1, 40)],
    (options, { locale }) =>
      stats([
        ["yearsToDouble", fmt(72 / n(options.rate), locale, 1)],
        ["exactYears", fmt(Math.log(2) / Math.log(1 + n(options.rate) / 100), locale, 2)],
        ["yearsToTriple", fmt(Math.log(3) / Math.log(1 + n(options.rate) / 100), locale, 2)]
      ])
  ),
  calc(
    "roi-calculator",
    "BadgePercent",
    "finance",
    [num("invested", 10000, 0.01, 1e13, 100), num("returned", 13500, 0, 1e13, 100), num("years", 2, 0, 100, 0.5)],
    (options, { locale }) => {
      const gain = n(options.returned) - n(options.invested);
      const ratio = n(options.returned) / n(options.invested);
      return stats([
        ["roi", pct((gain / n(options.invested)) * 100, locale)],
        ["gain", money(gain, locale)],
        ["annualized", n(options.years) > 0 ? pct((ratio ** (1 / n(options.years)) - 1) * 100, locale) : "-"]
      ]);
    }
  ),
  calc(
    "vat-calculator",
    "Receipt",
    "finance",
    [num("amount", 1000, 0, 1e13, 1), num("rate", 20, 0, 100, 0.5), sel("mode", ["add", "remove"])],
    (options, { locale }) => {
      const rate = n(options.rate) / 100;
      const net = options.mode === "remove" ? n(options.amount) / (1 + rate) : n(options.amount);
      return stats([
        [options.mode === "remove" ? "net" : "gross", money(options.mode === "remove" ? net : net * (1 + rate), locale)],
        ["tax", money(net * rate, locale)],
        [options.mode === "remove" ? "gross" : "net", money(options.mode === "remove" ? n(options.amount) : net, locale)]
      ]);
    }
  ),
  calc(
    "discount-calculator",
    "Tag",
    "finance",
    [num("price", 250, 0, 1e13, 1), num("discount", 20, 0, 100, 1), num("extraDiscount", 10, 0, 100, 1)],
    (options, { locale }) => {
      const final = n(options.price) * (1 - n(options.discount) / 100) * (1 - n(options.extraDiscount) / 100);
      return stats([
        ["finalPrice", money(final, locale)],
        ["savings", money(n(options.price) - final, locale)],
        ["effectiveDiscount", pct((1 - final / n(options.price)) * 100, locale)]
      ]);
    }
  ),
  calc(
    "tip-calculator",
    "HandCoins",
    "finance",
    [num("bill", 120, 0, 1e9, 1, 1500), num("tipPercent", 15, 0, 100, 1, 10), num("people", 3, 1, 1000, 1)],
    (options, { locale }) => {
      const tip = (n(options.bill) * n(options.tipPercent)) / 100;
      const total = n(options.bill) + tip;
      return stats([
        ["perPerson", money(total / Math.max(1, n(options.people)), locale)],
        ["tip", money(tip, locale)],
        ["total", money(total, locale)]
      ]);
    }
  ),
  calc(
    "split-bill",
    "Users",
    "finance",
    [num("bill", 480, 0, 1e9, 1, 2400), num("people", 4, 1, 1000, 1), num("tipPercent", 10, 0, 100, 1), toggle("roundUp", true)],
    (options, { locale }) => {
      const total = n(options.bill) * (1 + n(options.tipPercent) / 100);
      const share = total / Math.max(1, n(options.people));
      const rounded = options.roundUp ? Math.ceil(share) : share;
      return stats([
        ["perPerson", money(rounded, locale)],
        ["total", money(total, locale)],
        ["collected", money(rounded * Math.max(1, n(options.people)), locale)]
      ]);
    }
  ),
  calc(
    "salary-calculator",
    "Wallet",
    "finance",
    [
      num("amount", 25, 0, 1e12, 0.5, 250),
      sel("period", ["hourly", "daily", "weekly", "monthly", "yearly"]),
      num("hoursPerWeek", 40, 1, 168, 1, 45),
      num("weeksPerYear", 52, 1, 52, 1)
    ],
    (options, { locale }) => {
      const hours = n(options.hoursPerWeek);
      const weeks = n(options.weeksPerYear);
      const perHour: Record<string, number> = {
        hourly: 1,
        daily: hours / 5,
        weekly: hours,
        monthly: (hours * weeks) / 12,
        yearly: hours * weeks
      };
      const hourly = n(options.amount) / (perHour[String(options.period)] ?? 1);
      return stats([
        ["yearly", money(hourly * hours * weeks, locale)],
        ["monthly", money((hourly * hours * weeks) / 12, locale)],
        ["weekly", money(hourly * hours, locale)],
        ["daily", money((hourly * hours) / 5, locale)],
        ["hourly", money(hourly, locale)]
      ]);
    }
  ),
  calc(
    "freelance-rate-calculator",
    "Briefcase",
    "finance",
    [
      num("income", 80000, 0, 1e12, 1000, 1500000),
      num("expenses", 10000, 0, 1e12, 100, 150000),
      num("billableHours", 25, 1, 80, 1),
      num("weeksOff", 6, 0, 52, 1),
      num("taxRate", 25, 0, 90, 1, 27)
    ],
    (options, { locale }) => {
      const hours = n(options.billableHours) * Math.max(1, 52 - n(options.weeksOff));
      const gross = (n(options.income) + n(options.expenses)) / Math.max(0.01, 1 - n(options.taxRate) / 100);
      const hourly = gross / hours;
      return stats([
        ["hourlyRate", money(hourly, locale)],
        ["dayRate", money(hourly * 8, locale)],
        ["grossRevenue", money(gross, locale)],
        ["billableYear", fmt(hours, locale, 0)]
      ]);
    }
  ),
  {
    slug: "amount-in-words",
    icon: "PenLine",
    group: "finance",
    sample: { en: "1234.56", tr: "1234,56" },
    preview: "transform",
    options: [sel("language", ["en", "tr"], "en", "tr"), sel("currency", ["USD", "TRY", "EUR", "GBP"], "USD", "TRY")],
    run: (input, options) => {
      if (!input.trim()) return "";
      const value = parseNumber(input);
      if (!Number.isFinite(value) || value < 0) throw new Error("amount");
      const cents = Math.round(value * 100);
      const whole = BigInt(Math.floor(cents / 100));
      const fraction = cents % 100;
      const names = CURRENCIES[String(options.currency)] ?? CURRENCIES.USD;
      if (options.language === "tr") {
        const words = `${integerWords(whole, "tr")} ${names.tr[0]}`;
        return fraction ? `${words} ${integerWords(BigInt(fraction), "tr")} ${names.tr[1]}` : words;
      }
      const main = `${integerWords(whole, "en")} ${whole === ONE ? names.en[0] : names.en[1]}`;
      return fraction ? `${main} and ${integerWords(BigInt(fraction), "en")} ${fraction === 1 ? names.en[2] : names.en[3]}` : main;
    }
  },
  calc(
    "profit-margin",
    "CircleDollarSign",
    "business",
    [num("cost", 60, 0, 1e13, 1), num("price", 100, 0, 1e13, 1)],
    (options, { locale }) => {
      const profit = n(options.price) - n(options.cost);
      return stats([
        ["margin", pct((profit / n(options.price)) * 100, locale)],
        ["profit", money(profit, locale)],
        ["markup", pct((profit / n(options.cost)) * 100, locale)]
      ]);
    }
  ),
  calc(
    "markup-calculator",
    "ArrowUpRight",
    "business",
    [num("cost", 60, 0, 1e13, 1), num("markup", 50, 0, 10000, 1)],
    (options, { locale }) => {
      const price = n(options.cost) * (1 + n(options.markup) / 100);
      return stats([
        ["price", money(price, locale)],
        ["profit", money(price - n(options.cost), locale)],
        ["margin", pct(((price - n(options.cost)) / price) * 100, locale)]
      ]);
    }
  ),
  calc(
    "break-even-calculator",
    "Scale",
    "business",
    [num("fixedCosts", 10000, 0, 1e13, 100), num("unitPrice", 50, 0, 1e9, 1), num("unitCost", 30, 0, 1e9, 1)],
    (options, { locale }) => {
      const contribution = n(options.unitPrice) - n(options.unitCost);
      const units = contribution > 0 ? Math.ceil(n(options.fixedCosts) / contribution) : Number.NaN;
      return stats([
        ["breakEvenUnits", fmt(units, locale, 0)],
        ["breakEvenRevenue", money(units * n(options.unitPrice), locale)],
        ["contributionMargin", money(contribution, locale)]
      ]);
    }
  ),
  calc(
    "revenue-calculator",
    "ChartColumn",
    "business",
    [num("units", 120, 0, 1e12, 1), num("price", 49, 0, 1e9, 1), num("growth", 5, -100, 1000, 0.5), num("months", 12, 1, 120, 1)],
    (options, { locale, label }) => {
      const start = n(options.units) * n(options.price);
      const table = Array.from({ length: n(options.months) }, (_, index) => [
        String(index + 1),
        money(start * (1 + n(options.growth) / 100) ** index, locale)
      ]);
      const total = Array.from({ length: n(options.months) }, (_, index) => start * (1 + n(options.growth) / 100) ** index).reduce((a, b) => a + b, 0);
      return stats(
        [
          ["monthlyRevenue", money(start, locale)],
          ["finalMonth", money(start * (1 + n(options.growth) / 100) ** (n(options.months) - 1), locale)],
          ["totalRevenue", money(total, locale)]
        ],
        { head: ["month", "revenue"].map(label), rows: table }
      );
    }
  ),
  calc(
    "commission-calculator",
    "Handshake",
    "business",
    [num("sales", 50000, 0, 1e13, 100), num("rate", 5, 0, 100, 0.1), num("base", 2000, 0, 1e12, 100)],
    (options, { locale }) => {
      const commission = (n(options.sales) * n(options.rate)) / 100;
      return stats([
        ["commission", money(commission, locale)],
        ["totalEarnings", money(commission + n(options.base), locale)]
      ]);
    }
  ),
  calc(
    "roas-calculator",
    "Megaphone",
    "business",
    [num("revenue", 15000, 0, 1e13, 100), num("adSpend", 3000, 0.01, 1e13, 100)],
    (options, { locale }) =>
      stats([
        ["roas", `${fmt(n(options.revenue) / n(options.adSpend), locale)}${TIMES}`],
        ["roasPercent", pct((n(options.revenue) / n(options.adSpend)) * 100, locale, 0)],
        ["netReturn", money(n(options.revenue) - n(options.adSpend), locale)]
      ])
  ),
  calc(
    "conversion-rate",
    "MousePointerClick",
    "business",
    [num("visitors", 12000, 1, 1e13, 1), num("conversions", 360, 0, 1e13, 1)],
    (options, { locale }) =>
      stats([
        ["conversionRate", pct((n(options.conversions) / n(options.visitors)) * 100, locale)],
        ["visitorsPerConversion", fmt(n(options.visitors) / n(options.conversions), locale, 1)]
      ])
  ),
  calc(
    "ctr-calculator",
    "MousePointer2",
    "business",
    [num("impressions", 50000, 1, 1e13, 1), num("clicks", 900, 0, 1e13, 1)],
    (options, { locale }) => stats([["ctr", pct((n(options.clicks) / n(options.impressions)) * 100, locale)]])
  ),
  calc(
    "cpm-calculator",
    "Eye",
    "business",
    [num("cost", 250, 0, 1e13, 1), num("impressions", 100000, 1, 1e13, 1)],
    (options, { locale }) =>
      stats([
        ["cpm", money((n(options.cost) / n(options.impressions)) * 1000, locale)],
        ["costPerImpression", fmt(n(options.cost) / n(options.impressions), locale, 6)]
      ])
  ),
  calc(
    "cpc-calculator",
    "MousePointerClick",
    "business",
    [num("cost", 250, 0, 1e13, 1), num("clicks", 500, 1, 1e13, 1)],
    (options, { locale }) => stats([["cpc", money(n(options.cost) / n(options.clicks), locale)]])
  ),
  calc(
    "unit-price",
    "ShoppingCart",
    "business",
    [num("priceA", 4.5, 0, 1e9, 0.01, 45), num("sizeA", 500, 0.001, 1e9, 1), num("priceB", 7.9, 0, 1e9, 0.01, 79), num("sizeB", 1000, 0.001, 1e9, 1)],
    (options, { locale, label }) => {
      const a = (n(options.priceA) / n(options.sizeA)) * 100;
      const b = (n(options.priceB) / n(options.sizeB)) * 100;
      return stats([
        ["betterValue", a === b ? label("same") : a < b ? "A" : "B"],
        ["unitPriceA", money(a, locale)],
        ["unitPriceB", money(b, locale)],
        ["saving", pct((Math.abs(a - b) / Math.max(a, b)) * 100, locale)]
      ]);
    }
  ),
  calc(
    "fuel-cost-calculator",
    "Fuel",
    "everyday",
    [num("distance", 350, 0, 1e7, 1), num("consumption", 6.5, 0.1, 100, 0.1), num("fuelPrice", 1.8, 0, 1000, 0.01, 45), sel("system", ["metric", "us"])],
    (options, { locale }) => {
      const fuel = options.system === "us" ? n(options.distance) / n(options.consumption) : (n(options.distance) * n(options.consumption)) / 100;
      return stats([
        ["tripCost", money(fuel * n(options.fuelPrice), locale)],
        ["fuelNeeded", fmt(fuel, locale, 2)],
        ["costPerDistance", money((fuel * n(options.fuelPrice)) / Math.max(1, n(options.distance)), locale)]
      ]);
    }
  ),
  calc(
    "electricity-cost-calculator",
    "PlugZap",
    "everyday",
    [num("watts", 1500, 0, 1e7, 10), num("hoursPerDay", 3, 0, 24, 0.5), num("pricePerKwh", 0.25, 0, 100, 0.01, 3.5)],
    (options, { locale }) => {
      const kwh = (n(options.watts) * n(options.hoursPerDay)) / 1000;
      return stats([
        ["monthlyCost", money(kwh * 30 * n(options.pricePerKwh), locale)],
        ["dailyCost", money(kwh * n(options.pricePerKwh), locale)],
        ["yearlyCost", money(kwh * 365 * n(options.pricePerKwh), locale)],
        ["dailyKwh", fmt(kwh, locale, 2)]
      ]);
    }
  ),
  calc(
    "bmi-calculator",
    "Activity",
    "health",
    [sel("system", ["metric", "us"]), num("height", 175, 1, 300, 1), num("weight", 70, 1, 700, 0.5)],
    (options, { locale, label }) => {
      const meters = options.system === "us" ? n(options.height) * 0.0254 : n(options.height) / 100;
      const kilos = options.system === "us" ? n(options.weight) * 0.45359237 : n(options.weight);
      const bmi = kilos / meters ** 2;
      const category = bmi < 18.5 ? "bmi.under" : bmi < 25 ? "bmi.normal" : bmi < 30 ? "bmi.over" : "bmi.obese";
      const toUnit = (value: number) => (options.system === "us" ? value / 0.45359237 : value);
      return stats([
        ["bmi", fmt(bmi, locale, 1)],
        ["category", label(category)],
        ["healthyRange", `${fmt(toUnit(18.5 * meters ** 2), locale, 1)} - ${fmt(toUnit(24.9 * meters ** 2), locale, 1)}`]
      ]);
    }
  ),
  calc(
    "calorie-calculator",
    "Flame",
    "health",
    [
      sel("sex", ["male", "female"]),
      num("age", 30, 10, 120, 1),
      num("height", 175, 50, 260, 1),
      num("weight", 70, 20, 400, 0.5),
      sel("activity", Object.keys(ACTIVITY), "moderate")
    ],
    (options, { locale }) => {
      const bmr = 10 * n(options.weight) + 6.25 * n(options.height) - 5 * n(options.age) + (options.sex === "female" ? -161 : 5);
      const tdee = bmr * (ACTIVITY[String(options.activity)] ?? 1.55);
      return stats([
        ["maintenance", fmt(tdee, locale, 0)],
        ["bmr", fmt(bmr, locale, 0)],
        ["loseWeight", fmt(tdee - 500, locale, 0)],
        ["gainWeight", fmt(tdee + 500, locale, 0)]
      ]);
    }
  ),
  calc(
    "pace-calculator",
    "Footprints",
    "health",
    [num("distance", 10, 0.1, 1000, 0.1), { id: "duration", type: "text", value: "00:50:00" }, sel("distanceUnit", ["km", "mi"])],
    (options, { locale }) => {
      const seconds = parseClock(String(options.duration));
      const kilometers = options.distanceUnit === "mi" ? n(options.distance) * 1.609344 : n(options.distance);
      const perUnit = seconds / n(options.distance);
      const predict = (km: number) => clockText(Math.round(seconds * (km / kilometers) ** 1.06));
      return stats([
        ["pace", `${clockText(Math.round(perUnit)).replace(/^0:/, "")} / ${options.distanceUnit === "mi" ? "mi" : "km"}`],
        ["speed", `${fmt(n(options.distance) / (seconds / 3600), locale, 2)} ${options.distanceUnit === "mi" ? "mph" : "km/h"}`],
        ["predict5k", predict(5)],
        ["predict10k", predict(10)],
        ["predictHalf", predict(21.0975)],
        ["predictMarathon", predict(42.195)]
      ]);
    }
  ),
  calc(
    "percentage-calculator",
    "Percent",
    "math",
    [num("x", 20, -1e15, 1e15, 0.01), num("y", 150, -1e15, 1e15, 0.01)],
    (options, { locale }) =>
      stats([
        ["percentOf", fmt((n(options.x) / 100) * n(options.y), locale, 4)],
        ["whatPercent", pct((n(options.x) / n(options.y)) * 100, locale, 4)],
        ["change", pct(((n(options.y) - n(options.x)) / Math.abs(n(options.x))) * 100, locale, 4)]
      ])
  ),
  calc(
    "percentage-change",
    "ArrowUpDown",
    "math",
    [num("from", 80, -1e15, 1e15, 0.01), num("to", 100, -1e15, 1e15, 0.01)],
    (options, { locale }) => {
      const from = n(options.from);
      const to = n(options.to);
      return stats([
        ["change", pct(((to - from) / Math.abs(from)) * 100, locale)],
        ["difference", fmt(to - from, locale, 4)],
        ["percentDifference", pct((Math.abs(to - from) / ((Math.abs(to) + Math.abs(from)) / 2)) * 100, locale)]
      ]);
    }
  ),
  calc(
    "proportion-calculator",
    "Ratio",
    "math",
    [num("a", 3, -1e15, 1e15, 0.01), num("b", 4, -1e15, 1e15, 0.01), num("c", 9, -1e15, 1e15, 0.01)],
    (options, { locale }) =>
      stats([
        ["x", fmt((n(options.b) * n(options.c)) / n(options.a), locale, 6)],
        ["ratio", ratioText(n(options.a), n(options.b))],
        ["decimalRatio", fmt(n(options.a) / n(options.b), locale, 6)]
      ])
  ),
  {
    slug: "average-calculator",
    icon: "Sigma",
    group: "math",
    sample: { en: "12, 15, 18, 22, 30", tr: "12, 15, 18, 22, 30" },
    preview: "stat",
    run: (input, _options, { locale }) => {
      const values = numbers(input);
      const sorted = [...values].sort((a, b) => a - b);
      const sum = values.reduce((total, value) => total + value, 0);
      return stats([
        ["mean", fmt(sum / values.length, locale, 4)],
        ["count", fmt(values.length, locale, 0)],
        ["sum", fmt(sum, locale, 4)],
        ["median", fmt(quantile(sorted, 0.5), locale, 4)],
        ["min", fmt(sorted[0], locale, 4)],
        ["max", fmt(sorted[sorted.length - 1], locale, 4)]
      ]);
    }
  },
  {
    slug: "weighted-average",
    icon: "Scale",
    group: "math",
    sample: { en: "85 30\n90 50\n70 20", tr: "85 30\n90 50\n70 20" },
    preview: "stat",
    run: (input, _options, { locale }) => {
      const pairs = input
        .split("\n")
        .map((line) => numbers(line))
        .filter((pair) => pair.length >= 2);
      const weights = pairs.reduce((total, [, weight]) => total + weight, 0);
      const weighted = pairs.reduce((total, [value, weight]) => total + value * weight, 0);
      return stats([
        ["weightedAverage", fmt(weighted / weights, locale, 4)],
        ["totalWeight", fmt(weights, locale, 4)],
        ["count", fmt(pairs.length, locale, 0)]
      ]);
    }
  },
  {
    slug: "statistics-calculator",
    icon: "ChartNoAxesColumn",
    group: "math",
    sample: { en: "4, 8, 15, 16, 23, 42, 8", tr: "4, 8, 15, 16, 23, 42, 8" },
    preview: "kv",
    options: [sel("varianceType", ["sample", "population"])],
    run: (input, options, { locale }) => {
      const values = numbers(input);
      const sorted = [...values].sort((a, b) => a - b);
      const mean = values.reduce((total, value) => total + value, 0) / values.length;
      const squares = values.reduce((total, value) => total + (value - mean) ** 2, 0);
      const variance = squares / Math.max(1, values.length - (options.varianceType === "population" ? 0 : 1));
      const counts = new Map<number, number>();
      for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
      const top = Math.max(0, ...counts.values());
      const modes = top > 1 ? Array.from(counts).filter(([, count]) => count === top).map(([value]) => fmt(value, locale, 4)) : [];
      return stats([
        ["mean", fmt(mean, locale, 4)],
        ["median", fmt(quantile(sorted, 0.5), locale, 4)],
        ["stdDev", fmt(Math.sqrt(variance), locale, 4)],
        ["mode", modes.length ? modes.join(", ") : "-"],
        ["variance", fmt(variance, locale, 4)],
        ["q1", fmt(quantile(sorted, 0.25), locale, 4)],
        ["q3", fmt(quantile(sorted, 0.75), locale, 4)],
        ["range", fmt(sorted[sorted.length - 1] - sorted[0], locale, 4)],
        ["count", fmt(values.length, locale, 0)]
      ]);
    }
  },
  calc(
    "prime-checker",
    "Hash",
    "math",
    [num("number", 97, 1, 1e12, 1)],
    (options, { locale, label }) => {
      const value = Math.floor(n(options.number));
      let next = value + 1;
      while (!isPrime(next)) next += 1;
      let previous = value - 1;
      while (previous >= 2 && !isPrime(previous)) previous -= 1;
      return stats([
        ["isPrime", isPrime(value) ? label("yes") : label("no")],
        ["factorization", value > 1 ? factorize(value).map(([base, power]) => (power > 1 ? `${base}^${power}` : String(base))).join(` ${TIMES} `) : "-"],
        ["nextPrime", fmt(next, locale, 0)],
        ["previousPrime", previous >= 2 ? fmt(previous, locale, 0) : "-"]
      ]);
    }
  ),
  {
    slug: "gcd-lcm",
    icon: "Divide",
    group: "math",
    sample: { en: "12, 18, 30", tr: "12, 18, 30" },
    preview: "stat",
    run: (input) => {
      const values = (input.match(/\d+/g) ?? []).map((token) => BigInt(token)).filter((value) => value > ZERO);
      if (values.length === 0) return stats([["gcd", "-"], ["lcm", "-"]]);
      const divisor = values.reduce((a, b) => gcd(a, b));
      const multiple = values.reduce((a, b) => (a / gcd(a, b)) * b);
      return stats([
        ["gcd", divisor.toString()],
        ["lcm", multiple.toString()]
      ]);
    }
  },
  calc(
    "factorial-calculator",
    "Sigma",
    "math",
    [num("number", 20, 0, 500, 1)],
    (options, { locale }) => {
      let value = ONE;
      for (let index = BigInt(2); index <= BigInt(Math.floor(n(options.number))); index += ONE) value *= index;
      const text = value.toString();
      return stats([
        ["factorial", text],
        ["digits", fmt(text.length, locale, 0)],
        ["trailingZeros", fmt(text.length - text.replace(/0+$/, "").length, locale, 0)]
      ]);
    }
  ),
  calc(
    "exponent-calculator",
    "Superscript",
    "math",
    [num("base", 2, -1e9, 1e9, 0.01), num("exponent", 10, -1000, 1000, 0.01)],
    (options, { locale }) => {
      const power = n(options.base) ** n(options.exponent);
      return stats([
        ["power", fmt(power, locale, 10)],
        ["root", fmt(n(options.base) ** (1 / n(options.exponent)), locale, 10)],
        ["scientific", Number.isFinite(power) ? power.toExponential(6) : "-"]
      ]);
    }
  ),
  calc(
    "logarithm-calculator",
    "Pi",
    "math",
    [num("number", 1000, 0, 1e300, 0.01), num("base", 10, 0, 1e9, 0.01)],
    (options, { locale }) =>
      stats([
        ["logBase", fmt(Math.log(n(options.number)) / Math.log(n(options.base)), locale, 10)],
        ["ln", fmt(Math.log(n(options.number)), locale, 10)],
        ["log2", fmt(Math.log2(n(options.number)), locale, 10)],
        ["log10", fmt(Math.log10(n(options.number)), locale, 10)]
      ])
  ),
  calc(
    "modulo-calculator",
    "Percent",
    "math",
    [num("dividend", -7, -1e15, 1e15, 1), num("divisor", 3, -1e15, 1e15, 1)],
    (options, { locale }) => {
      const a = n(options.dividend);
      const b = n(options.divisor);
      return stats([
        ["modulo", fmt(((a % b) + b) % b, locale, 10)],
        ["remainder", fmt(a % b, locale, 10)],
        ["truncatedQuotient", fmt(Math.trunc(a / b), locale, 0)],
        ["flooredQuotient", fmt(Math.floor(a / b), locale, 0)]
      ]);
    }
  ),
  calc(
    "quadratic-solver",
    "Sigma",
    "math",
    [num("a", 1, -1e9, 1e9, 0.01), num("b", -3, -1e9, 1e9, 0.01), num("c", 2, -1e9, 1e9, 0.01)],
    (options, { locale }) => {
      const a = n(options.a);
      const b = n(options.b);
      const c = n(options.c);
      if (a === 0) return stats([["roots", b === 0 ? "-" : fmt(-c / b, locale, 6)], ["discriminant", "-"]]);
      const discriminant = b * b - 4 * a * c;
      const real = -b / (2 * a);
      const spread = Math.sqrt(Math.abs(discriminant)) / (2 * a);
      const roots =
        discriminant >= 0
          ? `${fmt(real + spread, locale, 6)} ; ${fmt(real - spread, locale, 6)}`
          : `${fmt(real, locale, 6)} ${String.fromCharCode(177)} ${fmt(Math.abs(spread), locale, 6)}i`;
      return stats([
        ["roots", roots],
        ["discriminant", fmt(discriminant, locale, 6)],
        ["vertex", `(${fmt(real, locale, 4)}, ${fmt(c - (b * b) / (4 * a), locale, 4)})`]
      ]);
    }
  ),
  calc(
    "fraction-calculator",
    "Divide",
    "math",
    [{ id: "first", type: "text", value: "1/2" }, sel("operation", ["add", "subtract", "multiply", "divide"]), { id: "second", type: "text", value: "3/4" }],
    (options, { locale }) => {
      const a = parseFraction(String(options.first));
      const b = parseFraction(String(options.second));
      const result =
        options.operation === "subtract"
          ? reduce({ num: a.num * b.den - b.num * a.den, den: a.den * b.den })
          : options.operation === "multiply"
            ? reduce({ num: a.num * b.num, den: a.den * b.den })
            : options.operation === "divide"
              ? reduce({ num: a.num * b.den, den: a.den * b.num })
              : reduce({ num: a.num * b.den + b.num * a.den, den: a.den * b.den });
      return stats([
        ["result", fractionText(result)],
        ["mixed", mixedText(result)],
        ["decimal", fmt(Number(result.num) / Number(result.den), locale, 10)]
      ]);
    }
  ),
  {
    slug: "roman-numerals",
    icon: "Columns3",
    group: "math",
    sample: { en: "2026", tr: "2026" },
    preview: "transform",
    mono: true,
    run: (input) => {
      const text = input.trim();
      if (!text) return "";
      return /^\d+$/.test(text) ? toRoman(Number(text)) : String(fromRoman(text));
    }
  },
  {
    slug: "number-base-converter",
    icon: "Binary",
    group: "math",
    sample: { en: "255", tr: "255" },
    preview: "kv",
    mono: true,
    options: [num("fromBase", 10, 2, 36, 1)],
    run: (input, options) => {
      const base = BigInt(Math.min(36, Math.max(2, Math.floor(n(options.fromBase)))));
      const clean = input.trim().toLowerCase().replace(/^0[xbo]/, "").replace(/[\s_]/g, "");
      if (!clean) return { kind: "variants", rows: [] };
      const negative = clean.startsWith("-");
      let value = ZERO;
      for (const char of negative ? clean.slice(1) : clean) {
        const parsed = parseInt(char, 36);
        if (Number.isNaN(parsed) || BigInt(parsed) >= base) throw new Error(char);
        value = value * base + BigInt(parsed);
      }
      if (negative) value = -value;
      return {
        kind: "variants",
        rows: [
          ["base.2", value.toString(2)],
          ["base.8", value.toString(8)],
          ["base.10", value.toString(10)],
          ["base.16", value.toString(16).toUpperCase()],
          ["base.36", value.toString(36).toUpperCase()]
        ]
      };
    }
  },
  {
    slug: "number-to-words",
    icon: "Type",
    group: "math",
    sample: { en: "1234567", tr: "1234567" },
    preview: "transform",
    options: [sel("language", ["en", "tr"], "en", "tr")],
    run: (input, options) => {
      if (!input.trim()) return "";
      const { negative, whole, decimals } = splitDecimal(input);
      const language = String(options.language);
      const words = integerWords(negative ? -whole : whole, language);
      if (!decimals) return words;
      if (language === "tr") return `${words} virgül ${decimals.match(/^0+/)?.[0].split("").map(() => "sıfır").join(" ") ?? ""} ${integerWords(BigInt(decimals), "tr")}`.replace(/\s+/g, " ");
      return `${words} point ${decimals.split("").map((digit) => integerWords(BigInt(digit), "en")).join(" ")}`;
    }
  },
  calc(
    "age-calculator",
    "Cake",
    "dates",
    [date("birthDate", "1990-05-15"), date("onDate", "")],
    (options, { locale, label }) => {
      const birth = parseDate(options.birthDate);
      const on = dateOr(options.onDate);
      const { years, months, days } = calendarDiff(birth, on);
      const nextBirthday = new Date(Date.UTC(on.getUTCFullYear(), birth.getUTCMonth(), birth.getUTCDate()));
      if (nextBirthday < on) nextBirthday.setUTCFullYear(on.getUTCFullYear() + 1);
      return stats([
        ["age", `${years} ${label("yearsShort")} ${months} ${label("monthsShort")} ${days} ${label("daysShort")}`],
        ["totalDays", fmt((on.getTime() - birth.getTime()) / DAY, locale, 0)],
        ["nextBirthday", fmt((nextBirthday.getTime() - on.getTime()) / DAY, locale, 0)],
        ["bornOn", new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(birth)]
      ]);
    }
  ),
  calc(
    "date-difference",
    "CalendarRange",
    "dates",
    [date("startDate", "2026-01-01"), date("endDate", "2026-12-31"), toggle("includeEnd", false)],
    (options, { locale, label }) => {
      const start = parseDate(options.startDate);
      const end = parseDate(options.endDate);
      const days = Math.round((end.getTime() - start.getTime()) / DAY) + (options.includeEnd ? 1 : 0);
      const { years, months, days: rest } = calendarDiff(start, end);
      return stats([
        ["days", fmt(days, locale, 0)],
        ["weeks", `${fmt(Math.floor(Math.abs(days) / 7), locale, 0)} ${label("weeksShort")} ${Math.abs(days) % 7} ${label("daysShort")}`],
        ["calendar", `${years} ${label("yearsShort")} ${months} ${label("monthsShort")} ${rest} ${label("daysShort")}`],
        ["businessDays", fmt(businessDays(start, end, Boolean(options.includeEnd)), locale, 0)]
      ]);
    }
  ),
  calc(
    "add-days",
    "CalendarPlus",
    "dates",
    [date("startDate", "2026-01-15"), num("days", 90, 0, 100000, 1), sel("operation", ["add", "subtract"]), toggle("businessOnly", false)],
    (options, { locale }) => {
      const start = parseDate(options.startDate);
      const direction = options.operation === "subtract" ? -1 : 1;
      let current = start.getTime();
      if (options.businessOnly) {
        let left = Math.floor(n(options.days));
        while (left > 0) {
          current += direction * DAY;
          if (!isWeekend(new Date(current))) left -= 1;
        }
      } else current += direction * Math.floor(n(options.days)) * DAY;
      const result = new Date(current);
      return stats([
        ["resultDate", longDate(result, locale)],
        ["isoDate", result.toISOString().slice(0, 10)],
        ["weekNumber", String(isoWeek(result).week)]
      ]);
    }
  ),
  calc(
    "working-days",
    "Briefcase",
    "dates",
    [date("startDate", "2026-03-02"), date("endDate", "2026-03-31"), toggle("includeEnd", true)],
    (options, { locale }) => {
      const start = parseDate(options.startDate);
      const end = parseDate(options.endDate);
      const total = Math.abs(Math.round((end.getTime() - start.getTime()) / DAY)) + (options.includeEnd ? 1 : 0);
      const working = businessDays(start, end, Boolean(options.includeEnd));
      return stats([
        ["businessDays", fmt(working, locale, 0)],
        ["weekendDays", fmt(total - working, locale, 0)],
        ["totalDays", fmt(total, locale, 0)]
      ]);
    }
  ),
  calc(
    "week-number",
    "CalendarDays",
    "dates",
    [date("date", "")],
    (options, { locale }) => {
      const day = dateOr(options.date);
      const { week, year } = isoWeek(day);
      const weekday = day.getUTCDay() || 7;
      const monday = new Date(day.getTime() - (weekday - 1) * DAY);
      const sunday = new Date(monday.getTime() + 6 * DAY);
      const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
      return stats([
        ["weekNumber", String(week)],
        ["isoWeekDate", `${year}-W${String(week).padStart(2, "0")}-${weekday}`],
        ["weekRange", `${short.format(monday)} - ${short.format(sunday)}`],
        ["dayOfYear", fmt((day.getTime() - Date.UTC(day.getUTCFullYear(), 0, 1)) / DAY + 1, locale, 0)],
        ["quarter", `Q${Math.floor(day.getUTCMonth() / 3) + 1}`]
      ]);
    }
  ),
  {
    slug: "duration-calculator",
    icon: "Timer",
    group: "dates",
    sample: { en: "1h 30m\n2:20:00\n45m", tr: "1 sa 30 dk\n2:20:00\n45 dk" },
    preview: "stat",
    run: (input, _options, { locale }) => {
      const seconds = parseDuration(input);
      return stats([
        ["total", clockText(seconds)],
        ["totalMinutes", fmt(seconds / 60, locale, 2)],
        ["totalSeconds", fmt(seconds, locale, 0)],
        ["iso", isoDuration(seconds)]
      ]);
    }
  },
  calc(
    "time-calculator",
    "Clock",
    "dates",
    [time("start", "09:30"), num("hours", 2, 0, 100000, 1), num("minutes", 45, 0, 59, 1), sel("operation", ["add", "subtract"])],
    (options, { label }) => {
      const start = parseClock(String(options.start)) * 60;
      const delta = (n(options.hours) * 60 + n(options.minutes)) * 60 * (options.operation === "subtract" ? -1 : 1);
      const total = start + delta;
      const dayShift = Math.floor(total / 86400);
      const within = ((total % 86400) + 86400) % 86400;
      return stats([
        ["resultTime", clockText(within).replace(/:\d{2}$/, "").padStart(5, "0")],
        ["dayShift", dayShift === 0 ? label("sameDay") : `${dayShift > 0 ? "+" : ""}${dayShift}`],
        ["duration", clockText(Math.abs(delta)).replace(/:\d{2}$/, "")]
      ]);
    }
  ),
  calc(
    "relative-time",
    "History",
    "dates",
    [date("date", "2027-01-01"), time("time", "00:00")],
    (options, { locale }) => {
      const target = new Date(parseDate(options.date).getTime() + parseClock(String(options.time)) * 60000);
      const diff = target.getTime() - Date.now();
      const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
        ["year", 365 * DAY],
        ["month", 30 * DAY],
        ["week", 7 * DAY],
        ["day", DAY],
        ["hour", 3600000],
        ["minute", 60000],
        ["second", 1000]
      ];
      const [unit, size] = units.find(([, value]) => Math.abs(diff) >= value) ?? ["second", 1000];
      const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
      return stats([
        ["relative", relative.format(Math.round(diff / size), unit)],
        ["inDays", relative.format(Math.round(diff / DAY), "day")],
        ["inHours", relative.format(Math.round(diff / 3600000), "hour")]
      ]);
    }
  ),
  calc(
    "iso-8601-formatter",
    "CalendarClock",
    "dates",
    [date("date", "2026-12-03"), time("time", "14:30"), sel("zone", ZONES, "UTC", "Europe/Istanbul")],
    (options, { locale }) => {
      const moment = wallTimeToUtc(parseDate(options.date), String(options.time), String(options.zone));
      const offset = offsetMinutes(moment, String(options.zone));
      const local = new Date(moment.getTime() + offset * 60000).toISOString().slice(0, 19);
      return stats([
        ["iso", `${local}${offset === 0 ? "Z" : offsetLabel(offset).slice(3)}`],
        ["isoUtc", moment.toISOString()],
        ["rfc2822", moment.toUTCString()],
        ["unixSeconds", String(Math.floor(moment.getTime() / 1000))],
        ["localized", new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "short", timeZone: String(options.zone) }).format(moment)]
      ]);
    }
  ),
  calc(
    "timezone-converter",
    "Globe",
    "dates",
    [
      date("date", "2026-12-03"),
      time("time", "09:00"),
      sel("fromZone", ZONES, "America/New_York", "Europe/Istanbul"),
      sel("toZone", ZONES, "Europe/London", "America/New_York")
    ],
    (options, { locale, label }) => {
      const moment = wallTimeToUtc(parseDate(options.date), String(options.time), String(options.fromZone));
      const show = (zone: string) =>
        new Intl.DateTimeFormat(locale, { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: zone }).format(moment);
      const difference = offsetMinutes(moment, String(options.toZone)) - offsetMinutes(moment, String(options.fromZone));
      return stats(
        [
          ["targetTime", show(String(options.toZone))],
          ["difference", `${difference >= 0 ? "+" : "-"}${clockText(Math.abs(difference) * 60).replace(/:\d{2}$/, "")}`],
          ["targetOffset", offsetLabel(offsetMinutes(moment, String(options.toZone)))]
        ],
        { head: ["zone", "localTime", "offset"].map(label), rows: WORLD.map((zone) => [zone, show(zone), offsetLabel(offsetMinutes(moment, zone))]) }
      );
    }
  ),
  {
    slug: "unit-converter",
    icon: "ArrowLeftRight",
    group: "units",
    sample: { en: "5 km", tr: "5 km" },
    preview: "kv",
    run: (input, _options, { locale }) => {
      if (!input.trim()) return { kind: "variants", rows: [] };
      const match = input.trim().match(/^(-?[\d.,]+)\s*(\S+)/);
      if (!match) throw new Error("unit");
      const found = findUnit(match[2]);
      if (!found) throw new Error(match[2]);
      return { kind: "variants", rows: convertAll(found[0], parseNumber(match[1]), found[1], locale) };
    }
  },
  converter("length-converter", "Ruler", "length", 10, "km"),
  converter("weight-converter", "Weight", "weight", 70, "kg"),
  converter("temperature-converter", "Thermometer", "temperature", 100, "f", "c"),
  converter("speed-converter", "Gauge", "speed", 100, "kmh"),
  converter("area-converter", "Grid2x2", "area", 1, "ha", "donum"),
  converter("volume-converter", "Beaker", "volume", 1, "gal", "l"),
  converter("bytes-converter", "HardDrive", "data", 1, "GiB"),
  calc(
    "aspect-ratio",
    "RectangleHorizontal",
    "design",
    [num("width", 1920, 1, 100000, 1), num("height", 1080, 1, 100000, 1), num("newWidth", 1280, 1, 100000, 1)],
    (options, { locale }) =>
      stats([
        ["newHeight", fmt((n(options.newWidth) * n(options.height)) / n(options.width), locale, 2)],
        ["ratio", ratioText(Math.round(n(options.width)), Math.round(n(options.height)))],
        ["decimalRatio", fmt(n(options.width) / n(options.height), locale, 4)]
      ])
  ),
  calc(
    "dpi-calculator",
    "Printer",
    "design",
    [num("widthPx", 3000, 1, 1e6, 1), num("heightPx", 2000, 1, 1e6, 1), num("dpi", 300, 1, 4800, 1)],
    (options, { locale }) => {
      const inchesW = n(options.widthPx) / n(options.dpi);
      const inchesH = n(options.heightPx) / n(options.dpi);
      return stats([
        ["printCm", `${fmt(inchesW * 2.54, locale, 1)} ${TIMES} ${fmt(inchesH * 2.54, locale, 1)} cm`],
        ["printInches", `${fmt(inchesW, locale, 2)} ${TIMES} ${fmt(inchesH, locale, 2)} in`],
        ["megapixels", fmt((n(options.widthPx) * n(options.heightPx)) / 1e6, locale, 1)]
      ]);
    }
  ),
  calc(
    "resolution-calculator",
    "Monitor",
    "design",
    [num("width", 3840, 1, 1e6, 1), num("height", 2160, 1, 1e6, 1), num("diagonal", 27, 1, 1000, 0.1)],
    (options, { locale }) => {
      const pixels = Math.hypot(n(options.width), n(options.height));
      const ppi = pixels / n(options.diagonal);
      return stats([
        ["ppi", fmt(ppi, locale, 1)],
        ["megapixels", fmt((n(options.width) * n(options.height)) / 1e6, locale, 2)],
        ["ratio", ratioText(Math.round(n(options.width)), Math.round(n(options.height)))],
        ["pixelPitch", `${fmt(25.4 / ppi, locale, 4)} mm`]
      ]);
    }
  ),
  calc(
    "px-to-rem",
    "Type",
    "design",
    [num("px", 24, -10000, 10000, 1), num("rootSize", 16, 1, 100, 1)],
    (options, { locale }) =>
      stats([
        ["rem", `${fmt(n(options.px) / n(options.rootSize), locale, 4)}rem`],
        ["pt", `${fmt(n(options.px) * 0.75, locale, 2)}pt`],
        ["percent", pct((n(options.px) / n(options.rootSize)) * 100, locale)]
      ])
  ),
  calc(
    "viewport-calculator",
    "Proportions",
    "design",
    [num("value", 50, -1000, 1000, 0.5), sel("unit", ["vw", "vh", "vmin", "vmax"]), num("viewportWidth", 1440, 1, 10000, 1), num("viewportHeight", 900, 1, 10000, 1)],
    (options, { locale }) => {
      const width = n(options.viewportWidth);
      const height = n(options.viewportHeight);
      const basis = ({ vw: width, vh: height, vmin: Math.min(width, height), vmax: Math.max(width, height) } as Record<string, number>)[String(options.unit)] ?? width;
      return stats([
        ["pixels", `${fmt((n(options.value) / 100) * basis, locale, 2)}px`],
        ["basis", `${fmt(basis, locale, 0)}px`]
      ]);
    }
  ),
  calc(
    "grid-calculator",
    "Grid3x3",
    "design",
    [num("size", 37, 0, 100000, 1), num("grid", 8, 1, 1000, 1)],
    (options, { locale }) => {
      const grid = n(options.grid);
      const size = n(options.size);
      return stats([
        ["nearest", fmt(Math.round(size / grid) * grid, locale, 2)],
        ["gridDown", fmt(Math.floor(size / grid) * grid, locale, 2)],
        ["gridUp", fmt(Math.ceil(size / grid) * grid, locale, 2)],
        ["steps", Array.from({ length: 6 }, (_, index) => fmt((index + 1) * grid, locale, 2)).join(", ")]
      ]);
    }
  ),
  calc(
    "golden-ratio",
    "Shell",
    "design",
    [num("size", 960, 0, 1e9, 1), num("baseFont", 16, 1, 200, 1)],
    (options, { locale, label }) => {
      const phi = (1 + Math.sqrt(5)) / 2;
      return stats(
        [
          ["larger", fmt(n(options.size) / phi, locale, 2)],
          ["smaller", fmt(n(options.size) - n(options.size) / phi, locale, 2)],
          ["timesPhi", fmt(n(options.size) * phi, locale, 2)]
        ],
        {
          head: ["step", "fontSize"].map(label),
          rows: Array.from({ length: 6 }, (_, index) => [String(index - 1), `${fmt(n(options.baseFont) * phi ** (index - 1), locale, 2)}px`])
        }
      );
    }
  )
];
