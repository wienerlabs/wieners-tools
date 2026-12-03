import type { Locale } from "@/lib/i18n";
import type { ToolDefinition } from "@/lib/tools/types";
import { corePreview } from "./core";
import { imagePreview, packPreview } from "./packs";
import type { PreviewSpec } from "./types";

export async function getPreview(tool: ToolDefinition, locale: Locale): Promise<PreviewSpec | null> {
  if (tool.engine === "image") return imagePreview(tool.slug);
  return tool.engine ? packPreview(tool.slug, locale) : corePreview(tool.slug, locale);
}
