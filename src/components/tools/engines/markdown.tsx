"use client";

import { MARKDOWN_SPECS, sanitizeHtml } from "@/lib/tools/packs/markdown";
import { TextEngineView, type EngineProps } from "./text-engine-view";

export default function MarkdownEngine(props: EngineProps) {
  return <TextEngineView {...props} specs={MARKDOWN_SPECS} renderHtml={sanitizeHtml} />;
}
