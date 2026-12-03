import type { CategoryId, EngineId, ToolDefinition } from "../types";
import type { TextSpec } from "./types";
import { TEXT_SPECS } from "./text";
import { MARKDOWN_SPECS } from "./markdown";
import { CALC_SPECS } from "./calc";
import { GENERATE_SPECS } from "./generate";

type Pack = { engine: EngineId; category: CategoryId; specs: TextSpec[] };

const PACKS: Pack[] = [
  { engine: "text", category: "text", specs: TEXT_SPECS },
  { engine: "markdown", category: "text", specs: MARKDOWN_SPECS },
  { engine: "calc", category: "calculators", specs: CALC_SPECS },
  { engine: "generate", category: "generation", specs: GENERATE_SPECS }
];

const FEATURED = [
  "word-counter",
  "text-cleaner",
  "find-replace",
  "fancy-text-generator",
  "markdown-editor",
  "remove-duplicate-lines",
  "sort-lines",
  "extract-emails",
  "vat-calculator",
  "loan-calculator",
  "percentage-calculator",
  "unit-converter",
  "date-difference",
  "age-calculator",
  "bmi-calculator",
  "compound-interest"
];

const entries = PACKS.flatMap((pack) => pack.specs.map((spec) => ({ pack, spec })));
const rank = (slug: string) => (FEATURED.includes(slug) ? FEATURED.indexOf(slug) : FEATURED.length);
const specs = new Map(entries.map(({ spec }) => [spec.slug, spec]));

export const packTools: ToolDefinition[] = [...entries]
  .sort((a, b) => rank(a.spec.slug) - rank(b.spec.slug))
  .map(({ pack, spec }) => ({
    slug: spec.slug,
    category: pack.category,
    icon: spec.icon,
    status: "ready",
    accept: "",
    badges: ["new", "clientside"],
    engine: pack.engine,
    group: spec.group
  }));

export function packSpec(slug: string): TextSpec | undefined {
  return specs.get(slug);
}
