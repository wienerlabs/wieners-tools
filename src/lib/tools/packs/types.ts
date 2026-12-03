export type Localized = string | { en: string; tr: string };

export type OptionValue = string | number | boolean;
export type Options = Record<string, OptionValue>;

type OptionBase = { id: string; valueTr?: OptionValue };

export type PackOption =
  | (OptionBase & { type: "select"; choices: string[]; value: string })
  | (OptionBase & { type: "toggle"; value: boolean })
  | (OptionBase & { type: "text"; value: string; valueTr?: string })
  | (OptionBase & { type: "number"; value: number; min: number; max: number; step?: number })
  | (OptionBase & { type: "date"; value: string })
  | (OptionBase & { type: "time"; value: string })
  | (OptionBase & { type: "color"; value: string });

export type Metric = [string, string | number];

export type TextResult =
  | { kind: "text"; text: string; meta?: Metric[] }
  | { kind: "variants"; rows: Array<[string, string]> }
  | {
      kind: "stats";
      metrics: Metric[];
      rows?: Array<[string, number]>;
      rowsHead?: [string, string];
      table?: { head: string[]; rows: string[][] };
    }
  | { kind: "html"; html: string }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "swatches"; colors: string[] }
  | { kind: "qr"; data: string }
  | { kind: "barcode"; bars: Array<{ data: string; text: string }>; label: string };

export type RunContext = { locale: string; random: () => number; label: (key: string) => string };

export type PreviewStyle =
  | "transform"
  | "lines"
  | "chips"
  | "stat"
  | "kv"
  | "code"
  | "table"
  | "doc"
  | "convert"
  | "calc"
  | "swatches"
  | "qr"
  | "barcode";

export type TextSpec = {
  slug: string;
  icon: string;
  group: string;
  sample: Localized;
  input?: boolean;
  options?: PackOption[];
  run: (input: string, options: Options, context: RunContext) => string | TextResult;
  preview: PreviewStyle;
  mono?: boolean;
  random?: boolean;
  showSpaces?: boolean;
  convert?: [string, string];
  file?: string;
};

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

export type ImageSpec = {
  slug: string;
  icon: string;
  group: string;
  options?: PackOption[];
  alpha?: boolean;
  apply: (image: Pixels, options: Options, context: RunContext) => Pixels;
};
