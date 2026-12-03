import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileKind, textKind } from "./detect.ts";
import { matchesAccept } from "./handoff.ts";
import { contrastRatio, ipv4Block, regexRanges, slugify } from "./previews/compute.ts";

test("textKind recognises what people paste", () => {
  assert.equal(textKind('{"tool":"wiener","count":96}'), "json");
  assert.equal(textKind("[1, 2, 3]"), "json");
  assert.equal(textKind("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiJ9.abc"), "jwt");
  assert.equal(textKind("https://wienerlabs.xyz/?a=1"), "url");
  assert.equal(textKind("#ff8800"), "color");
  assert.equal(textKind("rgb(10, 20, 30)"), "color");
  assert.equal(textKind("1767225600"), "timestamp");
  assert.equal(textKind("*/5 * * * *"), "cron");
  assert.equal(textKind("select * from users"), "sql");
  assert.equal(textKind("V2llbmVyIFRvb2xzIGlzIGhlcmU="), "base64");
  assert.equal(textKind("curl -X POST https://api.dev"), "curl");
  assert.equal(textKind("a,b\n1,2\n3,4"), "csv");
  assert.equal(textKind("name: wiener\ntools: 96"), "yaml");
  assert.equal(textKind("Merhaba dünya, bu bir deneme."), "text");
});

test("textKind does not mistake broken JSON or prose for data", () => {
  assert.equal(textKind("{not json"), "text");
  assert.equal(textKind("Hello world"), "text");
  assert.equal(textKind("12345"), "text");
});

test("fileKind reads the type and falls back to the extension", () => {
  assert.equal(fileKind(new File([""], "photo.jpg", { type: "image/jpeg" })), "image");
  assert.equal(fileKind(new File([""], "IMG_0001.HEIC")), "image");
  assert.equal(fileKind(new File([""], "logo.svg", { type: "image/svg+xml" })), "svg");
  assert.equal(fileKind(new File([""], "doc.pdf")), "pdf");
  assert.equal(fileKind(new File([""], "clip.mov")), "video");
  assert.equal(fileKind(new File([""], "voice.m4a")), "audio");
  assert.equal(fileKind(new File([""], "data.csv")), "csv");
  assert.equal(fileKind(new File([""], "config.yml")), "yaml");
  assert.equal(fileKind(new File([""], "archive.zip", { type: "application/zip" })), "file");
});

test("matchesAccept follows the input accept rules", () => {
  const png = new File([""], "a.png", { type: "image/png" });
  const pdf = new File([""], "a.PDF");
  assert.equal(matchesAccept(png, "image/*"), true);
  assert.equal(matchesAccept(png, ".pdf,application/pdf"), false);
  assert.equal(matchesAccept(pdf, ".pdf,application/pdf"), true);
  assert.equal(matchesAccept(png, ""), false);
  assert.equal(matchesAccept(new File([""], "x.svg", { type: "image/svg+xml" }), ".svg,image/svg+xml"), true);
});

test("preview helpers compute real values", () => {
  assert.equal(contrastRatio("#000000", "#ffffff").toFixed(1), "21.0");
  assert.equal(contrastRatio("#ffffff", "#000000").toFixed(1), "21.0");
  assert.equal(slugify("Wiener Tools'a Hoş Geldin!"), "wiener-tools-a-hos-geldin");
  assert.deepEqual(ipv4Block("10.0.0.0/24"), { network: "10.0.0.0", broadcast: "10.0.0.255", mask: "255.255.255.0", hosts: 254 });
  assert.deepEqual(regexRanges("\\d{4}-\\d{2}", "g", "due 2026-03 or 2026-04"), [
    [4, 11],
    [15, 22]
  ]);
});

test("every listed tool has a card preview", () => {
  const registry = readFileSync(new URL("./tools/registry.ts", import.meta.url), "utf8");
  const core = readFileSync(new URL("./previews/core.ts", import.meta.url), "utf8");
  const listed = Array.from(registry.matchAll(/slug: "([^"]+)",\s*category: "[^"]+",\s*icon: "[^"]+",\s*status: "(\w+)"/g))
    .filter((match) => match[2] !== "soon")
    .map((match) => match[1]);
  assert.ok(listed.length > 90);
  const missing = listed.filter((slug) => !new RegExp(`^\\s*(?:"${slug}"|${slug}):`, "m").test(core));
  assert.deepEqual(missing, []);
});
