"use client";

import { GENERATE_SPECS } from "@/lib/tools/packs/generate";
import { TextEngineView, type EngineProps } from "./text-engine-view";

export default function GenerateEngine(props: EngineProps) {
  return <TextEngineView {...props} specs={GENERATE_SPECS} />;
}
