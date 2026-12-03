import type { Localized, Options, PackOption, TextResult } from "./types";

export function localize(value: Localized, locale: string) {
  return typeof value === "string" ? value : locale === "tr" ? value.tr : value.en;
}

export function optionDefault(option: PackOption, locale: string) {
  return locale === "tr" && option.valueTr !== undefined ? option.valueTr : option.value;
}

export function defaultOptions(spec: { options?: PackOption[] }, locale: string): Options {
  return Object.fromEntries((spec.options ?? []).map((option) => [option.id, optionDefault(option, locale)]));
}

export function normalizeResult(result: string | TextResult): TextResult {
  return typeof result === "string" ? { kind: "text", text: result } : result;
}

export function resultText(result: TextResult, label: (key: string) => string = (key) => key) {
  switch (result.kind) {
    case "text":
      return result.text;
    case "variants":
      return result.rows.map(([, value]) => value).join("\n");
    case "stats":
      return [
        ...[...result.metrics, ...(result.rows ?? [])].map(([key, value]) => `${label(key)}\t${value}`),
        ...(result.table ? ["", result.table.head.join("\t"), ...result.table.rows.map((row) => row.join("\t"))] : [])
      ].join("\n");
    case "html":
      return result.html;
    case "table":
      return [result.head, ...result.rows].map((row) => row.join("\t")).join("\n");
    case "swatches":
      return result.colors.join("\n");
    case "qr":
      return result.data;
    case "barcode":
      return result.label;
  }
}
