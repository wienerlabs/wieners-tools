"use client";

import { CALC_SPECS } from "@/lib/tools/packs/calc";
import { TextEngineView, type EngineProps } from "./text-engine-view";

export default function CalcEngine(props: EngineProps) {
  return <TextEngineView {...props} specs={CALC_SPECS} />;
}
