import type { Locale } from "@/lib/i18n";
import type { ToolDefinition } from "@/lib/tools/types";
import { corePreview } from "./core";
import type { PreviewSpec } from "./types";

export async function getPreview(tool: ToolDefinition, locale: Locale): Promise<PreviewSpec | null> {
  return corePreview(tool.slug, locale);
}
