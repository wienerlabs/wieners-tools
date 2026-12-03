export type PhotoOverlay =
  | "badge"
  | "crop"
  | "resize"
  | "rotate"
  | "pixel"
  | "adjust"
  | "filters"
  | "watermark"
  | "blur"
  | "collage"
  | "split"
  | "palette"
  | "picker"
  | "mockup"
  | "upscale"
  | "restore"
  | "cutout"
  | "focus"
  | "boxes"
  | "convert"
  | "exif"
  | "ocr"
  | "faces"
  | "og"
  | "effect";

export type PageOp =
  | "merge"
  | "split"
  | "rotate"
  | "reorder"
  | "number"
  | "watermark"
  | "sign"
  | "form"
  | "lock"
  | "unlock"
  | "repair"
  | "text"
  | "toImage"
  | "fromImages"
  | "meta"
  | "compress";

export type Tone = "ok" | "warn" | "bad" | "info";

export type PreviewSpec =
  | { kind: "transform"; input: string; output: string; mono?: boolean }
  | { kind: "lines"; before: string[]; after: string[] }
  | { kind: "stat"; value: string; label: string; detail?: string }
  | { kind: "sizes"; format: string; from: string; to: string; saved: string }
  | { kind: "photo"; overlay: PhotoOverlay; text?: string; detail?: string; filter?: string; colors?: string[]; rows?: Array<[string, string]> }
  | { kind: "pages"; op: PageOp; label?: string }
  | { kind: "calc"; rows: Array<[string, string]>; result: [string, string] }
  | { kind: "code"; lines: string[]; label?: string }
  | { kind: "convert"; from: string; to: string; input: string[]; output: string[] }
  | { kind: "swatches"; colors: Array<{ hex: string; label?: string }> }
  | { kind: "css"; demo: "gradient" | "shadow" | "radius"; style: Record<string, string>; label?: string }
  | { kind: "bezier"; points: [number, number, number, number]; label: string }
  | { kind: "contrast"; fg: string; bg: string; ratio: string; grade: string; sample: string }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "wave"; seed: number; label?: string; from?: string; to?: string }
  | { kind: "frames"; mode: "trim" | "gif" | "compress" | "mute" | "audio" | "download"; label?: string }
  | { kind: "qr"; svg: string; caption: string }
  | { kind: "meter"; value: number; label: string; detail: string; sample: string; tone: Tone }
  | { kind: "request"; method: string; url: string; status: string; body: string[] }
  | { kind: "diff"; lines: Array<{ type: "same" | "add" | "del"; text: string }> }
  | { kind: "regex"; pattern: string; text: string; ranges: Array<[number, number]> }
  | { kind: "digits"; value: string; label: string; ring?: number }
  | { kind: "chips"; items: Array<{ text: string; tone?: Tone }> }
  | { kind: "messages"; items: Array<{ dir: "in" | "out"; text: string }> }
  | { kind: "diagram"; nodes: string[] }
  | { kind: "icons"; sizes: number[] }
  | { kind: "kv"; title?: string; rows: Array<[string, string]> }
  | { kind: "ascii"; lines: string[] }
  | { kind: "color"; hex: string; rows: Array<[string, string]> }
  | { kind: "routes"; items: Array<[string, string]> }
  | { kind: "doc"; blocks: Array<{ tag: "h" | "p" | "li" | "quote" | "code"; text: string }> }
  | { kind: "barcode"; svg: string; caption: string }
  | { kind: "effect"; src: string; before?: string; cutout: boolean };

export type PreviewKind = PreviewSpec["kind"];
