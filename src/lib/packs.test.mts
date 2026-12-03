import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { textKind } from "./detect.ts";
import { MARKDOWN_SPECS, formatMarkdown } from "./tools/packs/markdown.ts";
import { defaultOptions, localize, normalizeResult, resultText } from "./tools/packs/runtime.ts";
import { FANCY_STYLES, TEXT_SPECS, stylize, toPlain } from "./tools/packs/text.ts";
import { textPackEN, textPackTR } from "./tools/packs/text-i18n.ts";
import { CALC_SPECS } from "./tools/packs/calc.ts";
import { calcPackEN, calcPackTR } from "./tools/packs/calc-i18n.ts";
import { GENERATE_SPECS, barcodeBars } from "./tools/packs/generate.ts";
import { generatePackEN, generatePackTR } from "./tools/packs/generate-i18n.ts";
import { barcodeSvg } from "./tools/packs/barcode-svg.ts";

const SPECS = [...TEXT_SPECS, ...MARKDOWN_SPECS, ...CALC_SPECS, ...GENERATE_SPECS];
const BUNDLES = {
  en: { ...textPackEN, ...calcPackEN, ...generatePackEN },
  tr: { ...textPackTR, ...calcPackTR, ...generatePackTR }
};

function run(slug: string, input: string, overrides: Record<string, string | number | boolean> = {}, locale = "en") {
  const spec = SPECS.find((item) => item.slug === slug);
  assert.ok(spec, slug);
  const options = { ...defaultOptions(spec, locale), ...overrides };
  return normalizeResult(spec.run(input, options, { locale, random: Math.random, label: (key) => key }));
}

const text = (slug: string, input: string, overrides: Record<string, string | number | boolean> = {}) =>
  resultText(run(slug, input, overrides));

test("pack slugs are unique and never shadow a core tool", () => {
  const registry = readFileSync(new URL("./tools/registry.ts", import.meta.url), "utf8");
  const core = new Set(Array.from(registry.matchAll(/slug: "([^"]+)"/g), (match) => match[1]));
  const slugs = SPECS.map((spec) => spec.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.deepEqual(slugs.filter((slug) => core.has(slug)), []);
});

test("every pack tool runs on its own sample in both languages", () => {
  for (const locale of ["en", "tr"]) {
    for (const spec of SPECS) {
      const result = normalizeResult(
        spec.run(localize(spec.sample, locale), defaultOptions(spec, locale), { locale, random: Math.random, label: (key) => key })
      );
      assert.notEqual(resultText(result).trim(), "", `${locale} ${spec.slug}`);
      assert.doesNotThrow(() => spec.run("", defaultOptions(spec, locale), { locale, random: Math.random, label: (key) => key }), spec.slug);
    }
  }
});

test("every pack tool has English and Turkish copy with option and metric labels", () => {
  for (const [locale, bundle] of Object.entries(BUNDLES)) {
    for (const spec of SPECS) {
      const copy = bundle[spec.slug];
      assert.ok(copy, `${locale} ${spec.slug}`);
      assert.ok(copy.name && copy.short && copy.description && copy.keywords.length > 0, `${locale} ${spec.slug}`);
      for (const option of spec.options ?? []) assert.ok(copy.options?.[option.id], `${locale} ${spec.slug} ${option.id}`);
      const result = normalizeResult(
        spec.run(localize(spec.sample, locale), defaultOptions(spec, locale), { locale, random: Math.random, label: (key) => key })
      );
      const keys =
        result.kind === "stats"
          ? [...result.metrics.map(([key]) => key), ...(result.rowsHead ?? [])]
          : result.kind === "text"
            ? (result.meta ?? []).map(([key]) => key)
            : result.kind === "variants"
              ? result.rows.map(([key]) => key)
              : [];
      for (const key of keys) assert.ok(copy.options?.[key], `${locale} ${spec.slug} label ${key}`);
    }
  }
});

test("encoders round-trip text with Turkish letters and emoji", () => {
  const sample = "Çağrı İzmir'de " + String.fromCodePoint(0x1f600) + ' "quote" & <tag>\nline2';
  for (const slug of ["binary-converter", "ascii-converter", "octal-converter", "unicode-converter", "code-point-converter", "base32-encoder"]) {
    assert.equal(text(slug, text(slug, sample), { direction: "decode" }), sample, slug);
  }
  for (const format of ["js", "es6", "html", "css"]) {
    assert.equal(text("unicode-converter", text("unicode-converter", sample, { format }), { direction: "decode" }), sample, format);
  }
  assert.equal(text("hex-decoder", text("hex-encoder", sample, { separator: "prefix", uppercase: true })), sample);
  assert.equal(text("json-unescape", text("json-escape", sample, { asciiOnly: true })), sample);
  assert.equal(text("html-decode", text("html-entities", sample, { nonAscii: true })), sample);
  assert.equal(text("rot13", text("rot13", sample, { variant: "rot47" }), { variant: "rot47" }), sample);
  assert.equal(text("morse-code", "SOS"), "... --- ...");
  assert.equal(text("morse-code", "... --- ... / .-- .. . -. . .-.", { direction: "decode" }), "SOS WIENER");
});

test("fancy styles map back to plain text", () => {
  for (const style of FANCY_STYLES.filter((name) => !["smallCaps", "upsideDown"].includes(name))) {
    assert.equal(toPlain(stylize("Hello World", style)).toLowerCase(), "hello world", style);
  }
  assert.equal(stylize("Ab1", "bold"), String.fromCodePoint(0x1d400, 0x1d41b, 0x1d7cf));
  assert.equal(stylize("B", "script"), String.fromCodePoint(0x212c));
});

test("Turkish casing and collation follow the language rules", () => {
  assert.equal(text("uppercase", "istanbul ılık", { turkish: true }), "İSTANBUL ILIK");
  assert.equal(text("lowercase", "IŞIK İZİ", { turkish: true }), "ışık izi");
  assert.equal(text("lowercase", "İstanbul"), "istanbul");
  assert.equal(text("camel-case", "kullanıcı profil ayarları", { ascii: true }), "kullaniciProfilAyarlari");
  assert.equal(resultText(run("sort-lines", "zeytin\nçilek\ncevize\nüzüm", {}, "tr")), "cevize\nçilek\nüzüm\nzeytin");
  assert.equal(text("sort-lines", "item10\nitem2\nitem1", { order: "natural" }), "item1\nitem2\nitem10");
});

test("line, find and extract tools keep their contracts", () => {
  assert.equal(text("remove-duplicate-lines", "a\nb\nA\na "), "a\nb\nA");
  assert.equal(text("find-replace", "Price $5 and $5", { find: "$5", replace: "$6" }), "Price $6 and $6");
  assert.equal(text("find-replace", "2026-03-14", { find: "(\\d+)-(\\d+)", replace: "$2/$1", regex: true }), "03/2026-14");
  assert.equal(text("find-replace", "cat catalog Cat", { find: "cat", replace: "dog", wholeWord: true }), "dog catalog dog");
  assert.throws(() => run("find-replace", "x", { find: "(", regex: true }));
  assert.equal(text("find-replace", "Kedi pencerede", { find: "(\\p{L}+) (pencerede)", replace: "$2 $1", regex: true }), "pencerede Kedi");
  assert.equal(text("find-replace", "a-b", { find: "\\-", replace: "+", regex: true }), "a+b");
  assert.equal(text("line-numbers", text("line-numbers", "a\nb", { start: 9, pad: true }), { action: "remove" }), "a\nb");
  assert.equal(text("extract-emails", "Mail ADA@x.io or ada@x.io, not @ada"), "ada@x.io");
  assert.equal(text("extract-mentions", "hi @ada and ops@example.com"), "@ada");
  assert.equal(text("extract-phone-numbers", "Call +90 212 555 01 23 on 2026-03-14"), "+90 212 555 01 23");
  assert.equal(text("text-redactor", "card 4111 1111 1111 1112 stays", { style: "label" }), "card 4111 1111 1111 1112 stays");
  assert.equal(text("text-redactor", "card 4111 1111 1111 1111 hidden", { style: "label" }), "card [CARD] hidden");
  assert.equal(text("strip-html-tags", "<p>a &amp; b</p><script>x()</script><p>c</p>"), "a & b\nc");
});

test("markdown tools produce GitHub style anchors and safe structure", () => {
  assert.equal(text("markdown-toc", "# T\n\n## Sık sorulanlar\n\n## Setup\n\n## Setup"), "- [Sık sorulanlar](#sık-sorulanlar)\n- [Setup](#setup)\n- [Setup](#setup-1)");
  assert.equal(formatMarkdown("Title\n===\n* a\n+ b\n\n\n\ntext   ", "-"), "# Title\n\n- a\n- b\n\ntext\n");
  assert.equal(formatMarkdown("```\n*  keep   \n```", "-"), "```\n*  keep   \n```\n");
  const links = run("markdown-link-extractor", "[a](https://x.io) ![i](/i.png)\n\n[r]: https://r.io");
  assert.equal(links.kind, "table");
  assert.deepEqual(links.kind === "table" ? links.rows.map((row) => row[2]) : [], ["https://x.io", "/i.png", "https://r.io"]);
});

test("textKind recognises pasted HTML and Markdown", () => {
  assert.equal(textKind("<p>Hello <b>world</b></p>"), "html");
  assert.equal(textKind("# Title\n\nSome **bold** text"), "markdown");
  assert.equal(textKind("Read [the docs](https://x.io) first"), "markdown");
  assert.equal(textKind("Just a plain sentence."), "text");
  assert.equal(textKind("five plain words right here"), "text");
  assert.equal(textKind("0 9 * * MON-FRI"), "cron");
  assert.equal(textKind("*/15 0 1,15 * *"), "cron");
});

const metric = (slug: string, overrides: Record<string, string | number | boolean>, key: string, locale = "en") => {
  const result = run(slug, "", overrides, locale);
  assert.equal(result.kind, "stats", slug);
  return result.kind === "stats" ? String(result.metrics.find(([name]) => name === key)?.[1]) : "";
};

test("money calculators match textbook values", () => {
  assert.equal(metric("loan-calculator", { amount: 100000, rate: 6, years: 30 }, "monthlyPayment"), "599.55");
  assert.equal(metric("vat-calculator", { amount: 1000, rate: 20, mode: "add" }, "gross"), "1,200.00");
  assert.equal(metric("vat-calculator", { amount: 1200, rate: 20, mode: "remove" }, "net"), "1,000.00");
  assert.equal(metric("vat-calculator", { amount: 1200, rate: 20, mode: "remove" }, "tax"), "200.00");
  assert.equal(metric("simple-interest", { principal: 1000, rate: 10, years: 2 }, "interest"), "200.00");
  assert.equal(metric("break-even-calculator", { fixedCosts: 10000, unitPrice: 50, unitCost: 30 }, "breakEvenUnits"), "500");
  assert.equal(metric("profit-margin", { cost: 60, price: 100 }, "margin"), "40%");
});

test("numbers are written out in Turkish and English", () => {
  assert.equal(text("number-to-words", "1000", { language: "tr" }), "bin");
  assert.equal(text("number-to-words", "1001100", { language: "tr" }), "bir milyon bin yüz");
  assert.equal(text("number-to-words", "21", { language: "en" }), "twenty-one");
  assert.equal(text("amount-in-words", "1234,56", { language: "tr", currency: "TRY" }), "bin iki yüz otuz dört lira elli altı kuruş");
  assert.equal(text("amount-in-words", "1.01", { language: "en", currency: "USD" }), "one dollar and one cent");
  for (const value of [1, 4, 9, 14, 40, 90, 400, 1994, 2026, 3999]) assert.equal(text("roman-numerals", text("roman-numerals", String(value))), String(value));
  assert.throws(() => run("roman-numerals", "IIII"));
});

test("dates, weeks and time zones follow ISO and the zone database", () => {
  assert.equal(metric("week-number", { date: "2026-12-03" }, "weekNumber"), "49");
  assert.equal(metric("week-number", { date: "2021-01-03" }, "isoWeekDate"), "2020-W53-7");
  assert.equal(metric("working-days", { startDate: "2026-03-02", endDate: "2026-03-31", includeEnd: true }, "businessDays"), "22");
  assert.equal(metric("date-difference", { startDate: "2024-02-28", endDate: "2024-03-01" }, "days"), "2");
  assert.equal(metric("timezone-converter", { date: "2026-12-03", time: "09:00", fromZone: "Europe/Istanbul", toZone: "America/New_York" }, "difference"), "-8:00");
  assert.equal(metric("timezone-converter", { date: "2026-07-03", time: "09:00", fromZone: "Europe/Istanbul", toZone: "America/New_York" }, "difference"), "-7:00");
  assert.equal(resultText(run("duration-calculator", "1h 30m\n45m\n0:30")).split("\n")[0], "total\t2:45:00");
  assert.equal(resultText(run("duration-calculator", "1 sa 15 dk", {}, "tr")).split("\n")[0], "total\t1:15:00");
});

test("unit conversion and number parsing", () => {
  const rows = (slug: string, input: string, overrides: Record<string, string | number | boolean> = {}) => {
    const result = run(slug, input, overrides);
    return result.kind === "variants" ? Object.fromEntries(result.rows) : {};
  };
  assert.equal(rows("temperature-converter", "", { value: 100, from: "f" })["unit.c"], "37.7778");
  assert.equal(rows("unit-converter", "1 mi")["unit.km"], "1.609344");
  assert.equal(rows("unit-converter", "2 dönüm")["unit.m2"], "2,000");
  assert.equal(rows("number-base-converter", "ff", { fromBase: 16 })["base.10"], "255");
  assert.equal(metric("average-calculator", {}, "mean"), "-");
  assert.equal(resultText(run("average-calculator", "1.234,5\n10")).split("\n")[0], "mean\t622.25");
});

test("generators respect ranges and encode codes correctly", () => {
  const numbers = text("random-number", "", { min: 1, max: 10, count: 10, unique: true, sorted: true }).split("\n").map(Number);
  assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.throws(() => run("random-number", "", { min: 1, max: 3, count: 5, unique: true }));
  assert.match(text("secret-generator", "", { bytes: "32", format: "hex", count: 1 }), /^[0-9a-f]{64}$/);
  assert.match(text("nanoid-generator", "", { size: 21, count: 1, alphabet: "urlSafe" }), /^[\w-]{21}$/);
  assert.equal(text("random-string", "", { length: 40, count: 1, lowercase: false, uppercase: false, digits: true, symbols: false }).replace(/\d/g, ""), "");
  assert.equal(text("wifi-qr", "", { ssid: "Cafe;Bar", password: "p:a\\ss", encryption: "WPA", hidden: true }), "WIFI:T:WPA;S:Cafe\\;Bar;P:p\\:a\\\\ss;H:true;;");
  assert.equal(text("wifi-qr", "", { ssid: "Open", password: "x", encryption: "nopass", hidden: false }), "WIFI:T:nopass;S:Open;;");
  const card = text("vcard-qr", "", { fullName: "Ada King Lovelace", organization: "", jobTitle: "", phone: "+44 (20) 7946", email: "", website: "" });
  assert.equal(card, "BEGIN:VCARD\r\nVERSION:3.0\r\nN:Lovelace;Ada King;;;\r\nFN:Ada King Lovelace\r\nTEL;TYPE=CELL:+44207946\r\nEND:VCARD");
  assert.equal(text("ean-barcode", "590123412345"), "5901234123457");
  assert.equal(text("upc-barcode", "03600029145"), "036000291452");
  assert.throws(() => run("barcode-generator", "12345", { format: "EAN13" }));
  const svg = barcodeSvg(barcodeBars("<A&B>", "CODE128"));
  assert.ok(svg.includes("&lt;A&amp;B&gt;") && !svg.includes("<A&B>"));
});
