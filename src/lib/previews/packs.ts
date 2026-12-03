import type { Locale } from "@/lib/i18n";
import type { PreviewSpec } from "./types";
import type { TextResult } from "@/lib/tools/packs/types";
import { packSpec } from "@/lib/tools/packs";
import { markdownBlocks } from "@/lib/tools/packs/markdown";
import { defaultOptions, localize, normalizeResult, resultText } from "@/lib/tools/packs/runtime";
import { getToolI18n } from "@/lib/tools/i18n";
import { content } from "@/lib/content";
import { qrSvg, seeded } from "./compute";
import { barcodeSvg } from "@/lib/tools/packs/barcode-svg";

function qrCaption(data: string) {
  const wifi = data.match(/^WIFI:.*?S:((?:\\.|[^;])*);/);
  if (wifi) return `Wi-Fi ${wifi[1].replace(/\\(.)/g, "$1")}`;
  const card = data.match(/\nFN:([^\r\n]*)/);
  return card ? card[1] : data.slice(0, 24);
}

const DOT = String.fromCharCode(0xb7);
const TAB = String.fromCharCode(0x2192);
const RETURN = String.fromCharCode(0x21b5);

const LINE_LIMIT = 4;
const DETAIL_LIMIT = 34;

function linesOf(text: string, spaces = false) {
  return text.split("\n").map((line) => {
    const shown = spaces ? line.replace(/ /g, DOT).replace(/\t/g, TAB) : line;
    return shown === "" ? RETURN : shown;
  });
}

const lowerFirst = (text: string, locale: string) => text.charAt(0).toLocaleLowerCase(locale) + text.slice(1);

function metricRows(result: TextResult, label: (key: string) => string): Array<[string, string]> {
  if (result.kind === "stats") return result.metrics.map(([key, value]) => [label(key), String(value)]);
  if (result.kind === "variants") return result.rows.map(([key, value]) => [label(key), value]);
  return [];
}

const CUTOUT = new Set(["rounded-corners", "circle-crop", "image-border", "remove-white-background", "green-screen-remover"]);
const WITH_BEFORE = new Set(["remove-white-background", "green-screen-remover"]);

export function imagePreview(slug: string): PreviewSpec {
  return {
    kind: "effect",
    src: `/previews/effects/${slug}.webp`,
    before: WITH_BEFORE.has(slug) ? `/previews/effects/${slug}-before.webp` : undefined,
    cutout: CUTOUT.has(slug)
  };
}

export async function packPreview(slug: string, locale: Locale): Promise<PreviewSpec | null> {
  const spec = packSpec(slug);
  if (!spec) return null;
  const i18n = getToolI18n(slug, locale);
  const label = (key: string) => i18n.options?.[key] ?? key;
  const sample = localize(spec.sample, locale);
  const options = defaultOptions(spec, locale);
  const result = normalizeResult(spec.run(sample, options, { locale, random: seeded(7), label }));
  const output = resultText(result);

  switch (spec.preview) {
    case "transform":
      return { kind: "transform", input: linesOf(sample, spec.showSpaces).join(" "), output: linesOf(output).join(" "), mono: spec.mono };
    case "lines":
      return { kind: "lines", before: linesOf(sample, spec.showSpaces).slice(0, LINE_LIMIT), after: linesOf(output).slice(0, LINE_LIMIT) };
    case "convert":
      return {
        kind: "convert",
        from: spec.convert?.[0] ?? "",
        to: spec.convert?.[1] ?? "",
        input: sample.split("\n").filter(Boolean),
        output: output.split("\n").filter(Boolean)
      };
    case "chips":
      return { kind: "chips", items: output.split("\n").filter(Boolean).slice(0, 5).map((text) => ({ text })) };
    case "code":
      return { kind: "code", lines: output.split("\n").slice(0, 6) };
    case "stat": {
      const [first, ...rest] = metricRows(result, label);
      if (!first) return null;
      const parts = rest.slice(0, 2).map(([name, value]) => `${value} ${lowerFirst(name, locale)}`);
      const detail = parts.join(` ${DOT} `).length > DETAIL_LIMIT ? parts.slice(0, 1).join("") : parts.join(` ${DOT} `);
      return { kind: "stat", value: first[1], label: first[0], detail };
    }
    case "kv":
      return { kind: "kv", rows: metricRows(result, label).slice(0, 4) };
    case "table":
      if (result.kind === "table") return { kind: "table", head: result.head, rows: result.rows.slice(0, LINE_LIMIT) };
      if (result.kind === "stats" && result.rowsHead && result.rows?.length) {
        return {
          kind: "table",
          head: result.rowsHead.map(label),
          rows: result.rows.slice(0, LINE_LIMIT).map(([term, count]) => [term, String(count)])
        };
      }
      return null;
    case "doc":
      return { kind: "doc", blocks: markdownBlocks(sample).slice(0, 5) };
    case "swatches":
      return result.kind === "swatches" ? { kind: "swatches", colors: result.colors.slice(0, 5).map((color) => ({ hex: color })) } : null;
    case "qr":
      return result.kind === "qr" ? { kind: "qr", svg: await qrSvg(result.data), caption: qrCaption(result.data) } : null;
    case "barcode":
      return result.kind === "barcode" ? { kind: "barcode", svg: barcodeSvg(result.bars, false), caption: result.label } : null;
    case "calc": {
      const [first] = metricRows(result, label);
      if (!first) return null;
      const engine = content[locale].engine;
      const rows = (spec.options ?? []).slice(0, 3).map((option): [string, string] => {
        const value = options[option.id];
        if (option.type === "select") return [label(option.id), i18n.options?.[`${option.id}:${value}`] ?? String(value)];
        if (option.type === "toggle") return [label(option.id), value ? engine.on : engine.off];
        if (option.type === "number") return [label(option.id), new Intl.NumberFormat(locale).format(Number(value))];
        return [label(option.id), String(value)];
      });
      return { kind: "calc", rows, result: first };
    }
  }
}
