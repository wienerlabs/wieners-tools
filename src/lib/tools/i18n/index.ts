import type { Locale } from "@/lib/i18n";
import type { ToolI18n, ToolI18nBundle } from "../types";
import { toolsTR } from "./tr";
import { toolsEN } from "./en";
import { toolsDE } from "./de";
import { toolsAR } from "./ar";
import { textPackEN, textPackTR } from "../packs/text-i18n";
import { calcPackEN, calcPackTR } from "../packs/calc-i18n";

const english: ToolI18nBundle = { ...toolsEN, ...textPackEN, ...calcPackEN };

const bundles: Record<Locale, ToolI18nBundle> = {
  tr: { ...toolsTR, ...textPackTR, ...calcPackTR },
  en: english,
  de: toolsDE,
  ar: toolsAR
};

export function getToolI18n(slug: string, locale: Locale): ToolI18n {
  const bundle = bundles[locale];
  return (
    bundle[slug] ?? english[slug] ?? {
      name: slug,
      short: slug,
      description: slug,
      keywords: []
    }
  );
}

export function getBundle(locale: Locale): ToolI18nBundle {
  return bundles[locale];
}
