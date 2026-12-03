"use client";

import { DEV_SPECS } from "@/lib/tools/packs/dev";
import { NET_SPECS } from "@/lib/tools/packs/net";
import { TextEngineView, type EngineProps } from "./text-engine-view";

const SPECS = [...DEV_SPECS, ...NET_SPECS];

export default function DevEngine(props: EngineProps) {
  return <TextEngineView {...props} specs={SPECS} />;
}
