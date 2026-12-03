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
import { IMAGE_SPECS } from "./tools/packs/image.ts";
import { imagePackEN, imagePackTR } from "./tools/packs/image-i18n.ts";
import {
  DEV_SPECS,
  compareSemver,
  formatCss,
  formatHtml,
  jsonToTypescript,
  locateJsonError,
  minifyCss,
  minifyHtml,
  minifySql,
  parseCsv,
  parseSemver,
  queryJson,
  satisfies,
  validateXml
} from "./tools/packs/dev.ts";
import { NET_SPECS, compressIpv6, parseChmod, rangeToCidrs, splitSubnet, symbolicChmod } from "./tools/packs/net.ts";
import { devPackEN, devPackTR } from "./tools/packs/dev-i18n.ts";

const SPECS = [...TEXT_SPECS, ...MARKDOWN_SPECS, ...CALC_SPECS, ...GENERATE_SPECS, ...DEV_SPECS, ...NET_SPECS];
const BUNDLES = {
  en: { ...textPackEN, ...calcPackEN, ...generatePackEN, ...devPackEN },
  tr: { ...textPackTR, ...calcPackTR, ...generatePackTR, ...devPackTR }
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

function sample(width = 24, height = 16) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      data[index] = (x * 11) % 256;
      data[index + 1] = (y * 17) % 256;
      data[index + 2] = ((x + y) * 7) % 256;
      data[index + 3] = 255;
    }
  }
  return { data, width, height };
}

const image = (slug: string, overrides: Record<string, string | number | boolean> = {}, source = sample()) => {
  const spec = IMAGE_SPECS.find((item) => item.slug === slug);
  assert.ok(spec, slug);
  return spec.apply({ ...source, data: new Uint8ClampedArray(source.data) }, { ...defaultOptions(spec, "en"), ...overrides }, { locale: "en", random: Math.random, label: (key) => key });
};

test("every image effect runs, keeps a valid buffer and is labelled in both languages", () => {
  for (const spec of IMAGE_SPECS) {
    const result = image(spec.slug);
    assert.equal(result.data.length, result.width * result.height * 4, spec.slug);
    for (const [locale, bundle] of Object.entries({ en: imagePackEN, tr: imagePackTR })) {
      const copy = bundle[spec.slug];
      assert.ok(copy?.name && copy.description, `${locale} ${spec.slug}`);
      for (const option of spec.options ?? []) assert.ok(copy.options?.[option.id], `${locale} ${spec.slug} ${option.id}`);
    }
  }
});

test("image effects keep their pixel contracts", () => {
  const source = sample();
  assert.deepEqual(Array.from(image("invert-image", {}, image("invert-image", {}, source)).data), Array.from(source.data));
  const gray = image("grayscale-image");
  for (let index = 0; index < gray.data.length; index += 4) assert.ok(gray.data[index] === gray.data[index + 1] && gray.data[index + 1] === gray.data[index + 2]);
  assert.ok(Array.from(image("threshold-image").data).every((value) => value === 0 || value === 255));
  const circle = image("circle-crop");
  assert.equal(circle.width, circle.height);
  assert.equal(circle.data[3], 0);
  assert.equal(circle.data[(Math.floor(circle.height / 2) * circle.width + Math.floor(circle.width / 2)) * 4 + 3], 255);
  const rounded = image("rounded-corners", { radius: 50 });
  assert.equal(rounded.data[3], 0);
  const bordered = image("image-border", { padding: 25 });
  assert.equal(bordered.width, source.width + 2 * Math.round(source.height * 0.25));
  const flat = { width: 4, height: 1, data: new Uint8ClampedArray([255, 255, 255, 255, 250, 250, 250, 255, 20, 40, 60, 255, 0, 200, 0, 255]) };
  const cutout = image("remove-white-background", { tolerance: 5, softness: 1 }, flat);
  assert.deepEqual([cutout.data[3], cutout.data[7], cutout.data[11]], [0, 0, 255]);
  const keyed = image("green-screen-remover", {}, flat);
  assert.equal(keyed.data[15], 0);
  assert.equal(image("blur-image", { radius: 0 }).data.length, source.data.length);
});

test("metadata is stripped without touching pixels", async () => {
  const { stripJpeg, stripPng, stripWebp } = await import("./strip-metadata.ts");
  const segment = (marker: number, body: number[]) => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
  const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
  const jpeg = Uint8Array.from([
    0xff, 0xd8, ...segment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0]), ...segment(0xe1, exif), ...segment(0xfe, [104, 105]),
    ...segment(0xdb, [0, 1, 2]), 0xff, 0xda, 0, 2, 9, 9, 9, 0xff, 0xd9
  ]);
  const cleanJpeg = stripJpeg(jpeg);
  assert.deepEqual(cleanJpeg.removed.map((item) => item.kind), ["EXIF or XMP", "Comment"]);
  assert.ok(!Array.from(cleanJpeg.bytes).includes(104));
  assert.deepEqual(Array.from(cleanJpeg.bytes.slice(-6)), [0xff, 0xda, 0, 2, 9, 9, 9, 0xff, 0xd9].slice(-6));
  assert.equal(cleanJpeg.bytes[cleanJpeg.bytes.indexOf(0x12) + 8], 6);

  const chunk = (type: string, data: number[]) => [0, 0, 0, data.length, ...Array.from(type, (char) => char.charCodeAt(0)), ...data, 1, 2, 3, 4];
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk("IHDR", [1, 2]), ...chunk("tEXt", [65, 66]), ...chunk("IDAT", [7]), ...chunk("IEND", [])]);
  const cleanPng = stripPng(png);
  assert.deepEqual(cleanPng.removed.map((item) => item.kind), ["tEXt"]);
  assert.equal(cleanPng.bytes.length, png.length - 14);

  const riff = (type: string, data: number[]) => [...Array.from(type, (char) => char.charCodeAt(0)), data.length, 0, 0, 0, ...data, ...(data.length % 2 ? [0] : [])];
  const body = [...riff("VP8X", [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ...riff("VP8L", [1, 2, 3]), ...riff("EXIF", [9, 9])];
  const webp = Uint8Array.from([0x52, 0x49, 0x46, 0x46, (body.length + 4) & 255, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, ...body]);
  const cleanWebp = stripWebp(webp);
  assert.deepEqual(cleanWebp.removed.map((item) => item.kind), ["EXIF"]);
  assert.equal(cleanWebp.bytes[20] & 0x0c, 0);
  assert.equal(cleanWebp.bytes[4] + 8, cleanWebp.bytes.length);
});

test("JSON tools report error positions, query paths and infer types", () => {
  assert.deepEqual(locateJsonError('{"a": [1, 2,]}'), { offset: 12, message: "Trailing comma before ]" });
  assert.equal(locateJsonError('{"a": 1}'), null);
  const doc = { store: { book: [{ title: "A", price: 8 }, { title: "B", price: 12 }] } };
  assert.deepEqual(queryJson(doc, "$.store.book[*].title"), ["A", "B"]);
  assert.deepEqual(queryJson(doc, "$..price"), [8, 12]);
  assert.deepEqual(queryJson(doc, "$.store.book[?(@.price < 10)].title"), ["A"]);
  assert.deepEqual(queryJson(doc, "$.store.book[-1].title"), ["B"]);
  const types = jsonToTypescript({ id: 1, tags: ["x"], items: [{ a: 1 }, { a: 2, b: "x" }] }, "User", false);
  assert.match(types, /export interface User \{\n  id: number;\n  tags: string\[\];\n  items: Item\[\];\n\}/);
  assert.match(types, /export interface Item \{\n  a: number;\n  b\?: string;\n\}/);
  const nested = '{"user":{"name":"Ada","tags":["a","b"],"meta":{"ok":true}}}';
  assert.match(text("json-flatten", nested), /"user\.tags\[1\]": "b"/);
  assert.deepEqual(JSON.parse(text("json-unflatten", text("json-flatten", nested))), JSON.parse(nested));
});

test("semver follows the spec precedence and npm ranges", () => {
  const order = ["1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0"];
  for (let index = 1; index < order.length; index += 1) {
    assert.ok(compareSemver(parseSemver(order[index - 1]), parseSemver(order[index])) < 0, order[index]);
  }
  assert.equal(compareSemver(parseSemver("1.0.0+a"), parseSemver("1.0.0+b")), 0);
  const cases: Array<[string, string, boolean]> = [
    ["1.4.2", "^1.2.0", true],
    ["2.0.0", "^1.2.0", false],
    ["0.2.5", "^0.2.3", true],
    ["0.3.0", "^0.2.3", false],
    ["0.0.4", "^0.0.3", false],
    ["1.2.9", "~1.2.3", true],
    ["1.3.0", "~1.2.3", false],
    ["1.5.0", ">=1.0.0 <2.0.0", true],
    ["1.9.9", "1.x", true],
    ["2.3.4", "1.2.3 - 2.3.4", true],
    ["2.1.0", "^1.0.0 || ^2.0.0", true],
    ["1.3.0-beta", "^1.2.0", false],
    ["1.2.0-rc.1", "^1.2.0-beta", true]
  ];
  for (const [version, range, expected] of cases) assert.equal(satisfies(parseSemver(version), range), expected, `${version} ${range}`);
});

test("minifiers and formatters keep strings, quoted comments and meaningful whitespace", () => {
  assert.equal(
    minifySql("-- don't touch\nSELECT  *\n  FROM users /* it's */ WHERE name = 'a  -- b' AND x = 5 - -1 AND n = 'it''s'"),
    "SELECT * FROM users WHERE name='a  -- b' AND x=5 - -1 AND n='it''s'"
  );
  assert.equal(
    minifyCss("/* don't */ .list :first-child { width : calc(100% + 10px) ; background:url(data:image/png;base64,AAA=) }"),
    ".list :first-child{width:calc(100% + 10px);background:url(data:image/png;base64,AAA=)}"
  );
  assert.match(formatCss(".a{background:url(data:image/png;base64,AAA=);color:red}"), /background: url\(data:image\/png;base64,AAA=\);\n  color: red;/);
  assert.equal(minifyHtml('<ul>\n  <li><b>a</b>\n  <i>b</i></li>\n</ul>\n<input value="a   b">'), '<ul><li><b>a</b> <i>b</i></li></ul><input value="a   b">');
  assert.equal(formatHtml("<div><p>Hi <b>there</b></p><ul><li>a</li></ul></div>"), "<div>\n  <p>Hi <b>there</b></p>\n  <ul>\n    <li>a</li>\n  </ul>\n</div>");
  assert.deepEqual(validateXml("<a><b></a>"), { ok: false, line: 1, column: 7, message: "Expected </b> but found </a>" });
  assert.deepEqual(validateXml('<root><item id="1"/><item id="2"></item></root>'), { ok: true, root: "root", elements: 3, depth: 2 });
});

test("CSV and JSON become typed, escaped SQL", () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","He said ""hi"""\n'), [["a", "b"], ["x, y", 'He said "hi"']]);
  const sql = text("csv-to-sql", "id,name,active\n1,Ada,true\n2,O'Brien,false");
  assert.match(sql, /CREATE TABLE "users" \(\n  "id" INTEGER,\n  "name" TEXT,\n  "active" BOOLEAN\n\);/);
  assert.match(sql, /VALUES \(2, 'O''Brien', FALSE\);/);
  assert.equal(text("sql-in-clause", "1\n2\nAda\nO'Brien\n2"), "IN (1, 2, 'Ada', 'O''Brien')");
});

test("web and git helpers clean links and build messages", () => {
  assert.equal(text("url-cleaner", "https://x.com/a?utm_source=t&id=5&fbclid=abc#top"), "https://x.com/a?id=5#top");
  assert.equal(text("conventional-commit", ""), "feat(auth): add passkey sign in\n\nCloses #42");
  assert.equal(
    text("conventional-commit", "Body", { breaking: true, issues: "WT-7, 9" }),
    "feat(auth)!: add passkey sign in\n\nBody\n\nBREAKING CHANGE: add passkey sign in\nCloses WT-7, #9"
  );
  assert.equal(text("git-branch-name", "Fix login redirect on Safari!"), "feature/WT-128-fix-login-redirect-on-safari");
});

test("network helpers follow RFC 4632 and RFC 5952", () => {
  assert.deepEqual(rangeToCidrs("192.168.1.10", "192.168.1.70"), [
    "192.168.1.10/31",
    "192.168.1.12/30",
    "192.168.1.16/28",
    "192.168.1.32/27",
    "192.168.1.64/30",
    "192.168.1.68/31",
    "192.168.1.70/32"
  ]);
  assert.deepEqual(rangeToCidrs("0.0.0.0", "255.255.255.255"), ["0.0.0.0/0"]);
  const { rows, count } = splitSubnet("10.0.0.0/24", 26);
  assert.equal(count, 4);
  assert.deepEqual(rows[1], ["10.0.0.64/26", "10.0.0.65", "10.0.0.126", "10.0.0.127", "62"]);
  assert.equal(compressIpv6([0x2001, 0xdb8, 0, 0, 1, 0, 0, 1]), "2001:db8::1:0:0:1");
  assert.equal(compressIpv6([0x2001, 0xdb8, 0, 1, 1, 1, 1, 1]), "2001:db8:0:1:1:1:1:1");
  assert.equal(compressIpv6([0, 0, 0, 0, 0, 0, 0, 1]), "::1");
  assert.equal(compressIpv6([0, 0, 0, 0, 0, 0, 0, 0]), "::");
  const v6 = run("ipv6-calculator", "2001:db8:85a3::8a2e:370:7334/64");
  assert.ok(v6.kind === "stats");
  assert.deepEqual(Object.fromEntries(v6.metrics).network, "2001:db8:85a3::/64");
  assert.deepEqual(parseChmod("rwsr-xr-t"), { special: 5, modes: [7, 5, 5] });
  assert.equal(symbolicChmod(4, [6, 4, 4]), "rwSr--r--");
  assert.equal(symbolicChmod(0, [7, 5, 5]), "rwxr-xr-x");
});
