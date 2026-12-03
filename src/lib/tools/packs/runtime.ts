import type { Localized, Options, PackOption, TextResult, TextSpec } from "./types";

export function localize(value: Localized, locale: string) {
  return typeof value === "string" ? value : locale === "tr" ? value.tr : value.en;
}

export function optionDefault(option: PackOption, locale: string) {
  return locale === "tr" && option.valueTr !== undefined ? option.valueTr : option.value;
}

export function defaultOptions(spec: TextSpec, locale: string): Options {
  return Object.fromEntries((spec.options ?? []).map((option) => [option.id, optionDefault(option, locale)]));
}

export function normalizeResult(result: string | TextResult): TextResult {
  return typeof result === "string" ? { kind: "text", text: result } : result;
}

export function resultText(result: TextResult) {
  switch (result.kind) {
    case "text":
      return result.text;
    case "variants":
      return result.rows.map(([, value]) => value).join("\n");
    case "stats":
      return [...result.metrics, ...(result.rows ?? [])].map(([key, value]) => `${key}\t${value}`).join("\n");
    case "html":
      return result.html;
    case "table":
      return [result.head, ...result.rows].map((row) => row.join("\t")).join("\n");
  }
}
