"use client";

import { TEXT_SPECS } from "@/lib/tools/packs/text";
import { TextEngineView, type EngineProps } from "./text-engine-view";

export default function TextEngine(props: EngineProps) {
  return <TextEngineView {...props} specs={TEXT_SPECS} />;
}
