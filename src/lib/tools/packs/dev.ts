import type { Metric, Options, OptionValue, PackOption, PreviewStyle, RunContext, TextResult, TextSpec } from "./types";

const say = (en: string, tr: string) => ({ en, tr });
const text = (id: string, value: string, valueTr?: string): PackOption => ({ id, type: "text", value, ...(valueTr !== undefined ? { valueTr } : {}) });
const num = (id: string, value: number, min: number, max: number, step = 1): PackOption => ({ id, type: "number", value, min, max, step });
const sel = (id: string, choices: string[], value = choices[0]): PackOption => ({ id, type: "select", choices, value });
const toggle = (id: string, value: boolean): PackOption => ({ id, type: "toggle", value });
const bytes = (value: string) => new TextEncoder().encode(value).length;
const n = (value: OptionValue) => Number(value) || 0;

function spec(
  slug: string,
  icon: string,
  group: string,
  sample: string | { en: string; tr: string },
  preview: PreviewStyle,
  run: (input: string, options: Options, context: RunContext) => string | TextResult,
  extra: Partial<TextSpec> = {}
): TextSpec {
  const guarded = (input: string, options: Options, context: RunContext) => (extra.input !== false && input.trim() === "" ? "" : run(input, options, context));
  return { slug, icon, group, sample, preview, run: guarded, ...extra };
}

export function locateJsonError(source: string): { offset: number; message: string } | null {
  let index = 0;
  const fail = (message: string): never => {
    throw Object.assign(new Error(message), { offset: index });
  };
  const space = () => {
    while (index < source.length && /\s/.test(source[index])) index += 1;
  };
  const value = (): void => {
    space();
    const char = source[index];
    if (char === "{") {
      index += 1;
      space();
      if (source[index] === "}") {
        index += 1;
        return;
      }
      for (;;) {
        space();
        if (source[index] !== '"') fail(source[index] === "}" ? "Trailing comma before }" : "Expected a quoted property name");
        string();
        space();
        if (source[index] !== ":") fail("Expected : after the property name");
        index += 1;
        value();
        space();
        if (source[index] === ",") {
          index += 1;
          continue;
        }
        if (source[index] === "}") {
          index += 1;
          return;
        }
        fail("Expected , or }");
      }
    }
    if (char === "[") {
      index += 1;
      space();
      if (source[index] === "]") {
        index += 1;
        return;
      }
      for (;;) {
        space();
        if (source[index] === "]") fail("Trailing comma before ]");
        value();
        space();
        if (source[index] === ",") {
          index += 1;
          continue;
        }
        if (source[index] === "]") {
          index += 1;
          return;
        }
        fail("Expected , or ]");
      }
    }
    if (char === '"') return string();
    const literalMatch = source.slice(index).match(/^(true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
    if (literalMatch) {
      index += literalMatch[0].length;
      return;
    }
    fail(index >= source.length ? "Unexpected end of input" : `Unexpected character ${JSON.stringify(char)}`);
  };
  const string = () => {
    index += 1;
    while (index < source.length) {
      const char = source[index];
      if (char === '"') {
        index += 1;
        return;
      }
      if (char === "\\") {
        const escape = source[index + 1];
        if (escape === "u") {
          if (!/^[0-9a-fA-F]{4}$/.test(source.slice(index + 2, index + 6))) fail("Invalid unicode escape");
          index += 6;
          continue;
        }
        if (!'"\\/bfnrt'.includes(escape ?? "")) fail("Invalid escape sequence");
        index += 2;
        continue;
      }
      if (char.charCodeAt(0) < 32) fail("Unescaped control character in a string");
      index += 1;
    }
    fail("Unterminated string");
  };
  try {
    value();
    space();
    if (index < source.length) fail("Unexpected content after the JSON value");
    return null;
  } catch (error) {
    return { offset: (error as { offset?: number }).offset ?? index, message: (error as Error).message };
  }
}

function jsonError(source: string, error: unknown) {
  const located = locateJsonError(source);
  const message = located?.message ?? (error instanceof Error ? error.message : String(error));
  if (!located) return { message, line: 0, column: 0 };
  const before = source.slice(0, located.offset);
  return { message, line: before.split("\n").length, column: located.offset - before.lastIndexOf("\n") };
}

function parseJson(source: string): unknown {
  try {
    return JSON.parse(source);
  } catch (error) {
    const { line, column, message } = jsonError(source, error);
    throw new Error(line ? `${line}:${column} ${message}` : message);
  }
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function sortDeep(value: Json, descending: boolean): Json {
  if (Array.isArray(value)) return value.map((item) => sortDeep(item, descending));
  if (value && typeof value === "object") {
    const keys = Object.keys(value).sort();
    if (descending) keys.reverse();
    return Object.fromEntries(keys.map((key) => [key, sortDeep(value[key], descending)]));
  }
  return value;
}

function flatten(value: Json, dots: boolean, prefix = "", out: Record<string, Json> = {}) {
  if (Array.isArray(value)) {
    if (value.length === 0 && prefix) out[prefix] = [];
    value.forEach((item, index) => flatten(item, dots, dots ? `${prefix}${prefix ? "." : ""}${index}` : `${prefix}[${index}]`, out));
  } else if (value && typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length === 0 && prefix) out[prefix] = {};
    for (const key of keys) flatten(value[key], dots, prefix ? `${prefix}.${key}` : key, out);
  } else out[prefix || "$"] = value;
  return out;
}

function unflatten(flat: Record<string, Json>) {
  const root: { value?: Json } = {};
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.match(/[^.[\]]+|\[\d+\]/g) ?? [];
    let cursor: Record<string, Json> | Json[] = root as Record<string, Json>;
    let key: string | number = "value";
    for (const part of parts) {
      const next: string | number = /^\[\d+\]$/.test(part) ? Number(part.slice(1, -1)) : /^\d+$/.test(part) ? Number(part) : part;
      const container = (cursor as Record<string, Json>)[key as string];
      if (container === undefined || container === null || typeof container !== "object") {
        (cursor as Record<string, Json>)[key as string] = typeof next === "number" ? [] : {};
      }
      cursor = (cursor as Record<string, Json>)[key as string] as Record<string, Json> | Json[];
      key = next;
    }
    (cursor as Record<string, Json>)[key as string] = value;
  }
  return root.value ?? {};
}

type PathStep =
  | { kind: "name"; names: string[] }
  | { kind: "index"; indices: number[] }
  | { kind: "wildcard" }
  | { kind: "slice"; start?: number; end?: number; step: number }
  | { kind: "deep"; name: string | null }
  | { kind: "filter"; expression: string };

function parsePath(path: string): PathStep[] {
  const steps: PathStep[] = [];
  let rest = path.trim().replace(/^\$/, "");
  while (rest) {
    let match: RegExpMatchArray | null;
    if ((match = rest.match(/^\.\.(\*|[A-Za-z_$][\w$-]*)?/))) {
      steps.push({ kind: "deep", name: match[1] && match[1] !== "*" ? match[1] : null });
    } else if ((match = rest.match(/^\.(\*|[A-Za-z_$][\w$-]*)/))) {
      steps.push(match[1] === "*" ? { kind: "wildcard" } : { kind: "name", names: [match[1]] });
    } else if ((match = rest.match(/^\[\s*\?\s*\((.*?)\)\s*\]/))) {
      steps.push({ kind: "filter", expression: match[1] });
    } else if ((match = rest.match(/^\[\s*\*\s*\]/))) {
      steps.push({ kind: "wildcard" });
    } else if ((match = rest.match(/^\[\s*(-?\d*)\s*:\s*(-?\d*)\s*(?::\s*(-?\d+))?\s*\]/))) {
      steps.push({
        kind: "slice",
        start: match[1] ? Number(match[1]) : undefined,
        end: match[2] ? Number(match[2]) : undefined,
        step: match[3] ? Number(match[3]) || 1 : 1
      });
    } else if ((match = rest.match(/^\[\s*(-?\d+(?:\s*,\s*-?\d+)*)\s*\]/))) {
      steps.push({ kind: "index", indices: match[1].split(",").map((part) => Number(part.trim())) });
    } else if ((match = rest.match(/^\[\s*((?:'[^']*'|"[^"]*")(?:\s*,\s*(?:'[^']*'|"[^"]*"))*)\s*\]/))) {
      steps.push({ kind: "name", names: Array.from(match[1].matchAll(/'([^']*)'|"([^"]*)"/g), (item) => item[1] ?? item[2]) });
    } else throw new Error(`Cannot read the path near "${rest.slice(0, 12)}"`);
    rest = rest.slice(match[0].length);
  }
  return steps;
}

function readField(item: Json, path: string): Json | undefined {
  let cursor: Json | undefined = item;
  for (const part of path.split(".").filter(Boolean)) {
    if (cursor && typeof cursor === "object" && !Array.isArray(cursor)) cursor = cursor[part];
    else if (Array.isArray(cursor) && /^\d+$/.test(part)) cursor = cursor[Number(part)];
    else return undefined;
  }
  return cursor;
}

function literal(raw: string): Json {
  const value = raw.trim();
  if (/^(['"]).*\1$/.test(value)) return value.slice(1, -1);
  if (value === "true" || value === "false") return value === "true";
  if (value === "null") return null;
  return Number(value);
}

function testCondition(item: Json, condition: string): boolean {
  const comparison = condition.match(/^\s*@\.?([\w.$-]*)\s*(==|!=|<=|>=|<|>|=~)\s*(.+?)\s*$/);
  if (!comparison) {
    const exists = condition.match(/^\s*@\.?([\w.$-]+)\s*$/);
    return exists ? readField(item, exists[1]) !== undefined : false;
  }
  const left = readField(item, comparison[1]);
  if (comparison[2] === "=~") {
    const pattern = comparison[3].match(/^\/(.*)\/([a-z]*)$/);
    return pattern ? new RegExp(pattern[1], pattern[2]).test(String(left ?? "")) : false;
  }
  const right = literal(comparison[3]);
  switch (comparison[2]) {
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case "<":
      return typeof left === "number" && typeof right === "number" && left < right;
    case "<=":
      return typeof left === "number" && typeof right === "number" && left <= right;
    case ">":
      return typeof left === "number" && typeof right === "number" && left > right;
    default:
      return typeof left === "number" && typeof right === "number" && left >= right;
  }
}

function testFilter(item: Json, expression: string) {
  return expression.split("||").some((group) => group.split("&&").every((condition) => testCondition(item, condition)));
}

const children = (value: Json): Json[] =>
  Array.isArray(value) ? value : value && typeof value === "object" ? Object.values(value) : [];

function descendants(value: Json): Json[] {
  const out: Json[] = [value];
  for (const child of children(value)) out.push(...descendants(child));
  return out;
}

export function queryJson(root: Json, path: string): Json[] {
  let current: Json[] = [root];
  for (const step of parsePath(path)) {
    const next: Json[] = [];
    for (const node of current) {
      if (step.kind === "name") {
        for (const name of step.names) if (node && typeof node === "object" && !Array.isArray(node) && name in node) next.push(node[name]);
      } else if (step.kind === "index") {
        if (Array.isArray(node)) for (const index of step.indices) {
          const item = node[index < 0 ? node.length + index : index];
          if (item !== undefined) next.push(item);
        }
      } else if (step.kind === "wildcard") next.push(...children(node));
      else if (step.kind === "slice") {
        if (Array.isArray(node)) {
          const length = node.length;
          const normalize = (value: number | undefined, fallback: number) =>
            value === undefined ? fallback : value < 0 ? Math.max(0, length + value) : Math.min(length, value);
          const start = normalize(step.start, 0);
          const end = normalize(step.end, length);
          for (let index = start; index < end; index += Math.max(1, step.step)) next.push(node[index]);
        }
      } else if (step.kind === "deep") {
        for (const item of descendants(node)) {
          if (step.name === null) next.push(...children(item));
          else if (item && typeof item === "object" && !Array.isArray(item) && step.name in item) next.push(item[step.name]);
        }
      } else next.push(...children(node).filter((item) => testFilter(item, step.expression)));
    }
    current = next;
  }
  return current;
}

const pascal = (value: string) =>
  value
    .replace(/[^A-Za-z0-9]+(.)?/g, (_, char: string | undefined) => (char ? char.toUpperCase() : ""))
    .replace(/^./, (char) => char.toUpperCase())
    .replace(/^(\d)/, "_$1") || "Item";

const singular = (value: string) => (value.endsWith("ies") ? `${value.slice(0, -3)}y` : value.endsWith("s") && !value.endsWith("ss") ? value.slice(0, -1) : value);
const safeKey = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key));

export function jsonToTypescript(value: Json, rootName: string, useType: boolean) {
  const declarations: string[] = [];
  const used = new Set<string>();
  const unique = (name: string) => {
    let candidate = name;
    let counter = 2;
    while (used.has(candidate)) candidate = `${name}${counter++}`;
    used.add(candidate);
    return candidate;
  };
  const typeOf = (items: Json[], name: string): string => {
    const kinds = new Set<string>();
    const objects = items.filter((item): item is { [key: string]: Json } => !!item && typeof item === "object" && !Array.isArray(item));
    const arrays = items.filter((item): item is Json[] => Array.isArray(item));
    for (const item of items) {
      if (item === null) kinds.add("null");
      else if (typeof item !== "object") kinds.add(typeof item);
    }
    if (objects.length) kinds.add(declare(objects, name));
    if (arrays.length) {
      const inner = typeOf(arrays.flat(), singular(name));
      kinds.add(arrays.flat().length ? (inner.includes("|") ? `Array<${inner}>` : `${inner}[]`) : "unknown[]");
    }
    return Array.from(kinds).join(" | ") || "unknown";
  };
  const declare = (objects: Array<{ [key: string]: Json }>, name: string) => {
    const typeName = unique(pascal(name));
    const keys = Array.from(new Set(objects.flatMap((item) => Object.keys(item))));
    const fields = keys.map((key) => {
      const values = objects.filter((item) => key in item).map((item) => item[key]);
      const optional = values.length < objects.length ? "?" : "";
      return `  ${safeKey(key)}${optional}: ${typeOf(values, key)};`;
    });
    declarations.push(useType ? `export type ${typeName} = {\n${fields.join("\n")}\n};` : `export interface ${typeName} {\n${fields.join("\n")}\n}`);
    return typeName;
  };
  const root = typeOf([value], rootName || "Root");
  if (!declarations.length || !(value && typeof value === "object" && !Array.isArray(value))) declarations.push(`export type ${pascal(rootName || "Root")}Data = ${root};`);
  return declarations.reverse().join("\n\n");
}

const TRACKING = [
  /^utm_/i, /^fbclid$/i, /^gclid$/i, /^dclid$/i, /^gbraid$/i, /^wbraid$/i, /^msclkid$/i, /^mc_[ce]id$/i, /^igsh(id)?$/i, /^si$/i,
  /^ref_(src|url)$/i, /^_hs(enc|mi)$/i, /^mkt_tok$/i, /^yclid$/i, /^twclid$/i, /^ttclid$/i, /^li_fat_id$/i, /^s_cid$/i, /^spm$/i,
  /^vero_id$/i, /^oly_(anon|enc)_id$/i, /^rb_clickid$/i, /^_ga$/i, /^_gl$/i
];

function toUrl(value: string) {
  const trimmed = value.trim();
  return new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`);
}

type Request = { method: string; url: string; headers: Array<[string, string]>; body: string };

export function parseRequest(source: string): Request {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const first = (lines.shift() ?? "").trim();
  const match = first.match(/^([A-Z]+)\s+(\S+)/);
  const method = match ? match[1] : "GET";
  const url = match ? match[2] : first;
  const headers: Array<[string, string]> = [];
  while (lines.length && lines[0].trim() !== "") {
    const line = lines.shift() ?? "";
    const split = line.indexOf(":");
    if (split > 0) headers.push([line.slice(0, split).trim(), line.slice(split + 1).trim()]);
  }
  return { method, url, headers, body: lines.join("\n").trim() };
}

const quoteShell = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`;
const isJsonBody = (request: Request) =>
  request.body !== "" &&
  (request.headers.some(([name, value]) => name.toLowerCase() === "content-type" && value.includes("json")) || /^[[{]/.test(request.body));

function curl(request: Request) {
  const parts = [`curl -X ${request.method} ${quoteShell(request.url)}`];
  for (const [name, value] of request.headers) parts.push(`-H ${quoteShell(`${name}: ${value}`)}`);
  if (request.body) parts.push(`--data-raw ${quoteShell(request.body)}`);
  return parts.join(" \\\n  ");
}

function fetchCode(request: Request) {
  const init: string[] = [`  method: ${JSON.stringify(request.method)}`];
  if (request.headers.length) {
    init.push(`  headers: {\n${request.headers.map(([name, value]) => `    ${JSON.stringify(name)}: ${JSON.stringify(value)}`).join(",\n")}\n  }`);
  }
  if (request.body) {
    let body = JSON.stringify(request.body);
    if (isJsonBody(request)) {
      try {
        body = `JSON.stringify(${JSON.stringify(JSON.parse(request.body), null, 2).replace(/\n/g, "\n  ")})`;
      } catch {
        body = JSON.stringify(request.body);
      }
    }
    init.push(`  body: ${body}`);
  }
  return `const response = await fetch(${JSON.stringify(request.url)}, {\n${init.join(",\n")}\n});\nconst data = await response.json();`;
}

function axiosCode(request: Request) {
  const config: string[] = [`  method: ${JSON.stringify(request.method.toLowerCase())}`, `  url: ${JSON.stringify(request.url)}`];
  if (request.headers.length) {
    config.push(`  headers: {\n${request.headers.map(([name, value]) => `    ${JSON.stringify(name)}: ${JSON.stringify(value)}`).join(",\n")}\n  }`);
  }
  if (request.body) {
    let data = JSON.stringify(request.body);
    if (isJsonBody(request)) {
      try {
        data = JSON.stringify(JSON.parse(request.body), null, 2).replace(/\n/g, "\n  ");
      } catch {
        data = JSON.stringify(request.body);
      }
    }
    config.push(`  data: ${data}`);
  }
  return `import axios from "axios";\n\nconst { data } = await axios({\n${config.join(",\n")}\n});`;
}

function httpieCode(request: Request) {
  const parts = [`http ${request.method} ${quoteShell(request.url)}`, ...request.headers.map(([name, value]) => quoteShell(`${name}:${value}`))];
  const command = parts.join(" \\\n  ");
  return request.body ? `printf %s ${quoteShell(request.body)} | ${command}` : command;
}

function parseUserAgent(ua: string) {
  const find = (pattern: RegExp) => ua.match(pattern);
  let browser = "Unknown";
  let version = "";
  const checks: Array<[string, RegExp]> = [
    ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ["Opera", /(?:OPR|Opera)\/([\d.]+)/],
    ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
    ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/]
  ];
  for (const [name, pattern] of checks) {
    const match = find(pattern);
    if (match) {
      browser = name;
      version = match[1];
      break;
    }
  }
  const engine = /Gecko\/\d/.test(ua) && /Firefox/.test(ua) ? "Gecko" : /AppleWebKit/.test(ua) ? (/Chrome|Chromium|Edg|OPR/.test(ua) ? "Blink" : "WebKit") : "Unknown";
  const windows = find(/Windows NT ([\d.]+)/);
  const mac = find(/Mac OS X ([\d_]+)/);
  const ios = find(/(?:iPhone|iPad|iPod).*? OS ([\d_]+)/);
  const android = find(/Android ([\d.]+)/);
  const os = ios
    ? `iOS ${ios[1].replace(/_/g, ".")}`
    : android
      ? `Android ${android[1]}`
      : windows
        ? `Windows ${({ "10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7" } as Record<string, string>)[windows[1]] ?? windows[1]}`
        : mac
          ? `macOS ${mac[1].replace(/_/g, ".")}`
          : /CrOS/.test(ua)
            ? "ChromeOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Unknown";
  const device = /bot|crawler|spider|crawling/i.test(ua) ? "bot" : /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "tablet" : /Mobi|iPhone|iPod/.test(ua) ? "mobile" : "desktop";
  return { browser, version, engine, os, device };
}

const MIME: Record<string, string> = {
  html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json",
  xml: "application/xml", txt: "text/plain", md: "text/markdown", csv: "text/csv", tsv: "text/tab-separated-values", ics: "text/calendar",
  vcf: "text/vcard", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif",
  svg: "image/svg+xml", ico: "image/vnd.microsoft.icon", bmp: "image/bmp", tif: "image/tiff", tiff: "image/tiff", heic: "image/heic",
  heif: "image/heif", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", oga: "audio/ogg", m4a: "audio/mp4", aac: "audio/aac",
  flac: "audio/flac", opus: "audio/opus", weba: "audio/webm", mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime",
  avi: "video/x-msvideo", mkv: "video/x-matroska", ogv: "video/ogg", pdf: "application/pdf", zip: "application/zip",
  gz: "application/gzip", tar: "application/x-tar", "7z": "application/x-7z-compressed", rar: "application/vnd.rar",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text", ods: "application/vnd.oasis.opendocument.spreadsheet", rtf: "application/rtf",
  epub: "application/epub+zip", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", wasm: "application/wasm",
  webmanifest: "application/manifest+json", yaml: "application/yaml", yml: "application/yaml", toml: "application/toml",
  sql: "application/sql", sh: "application/x-sh", py: "text/x-python", ts: "text/typescript", jsx: "text/jsx", tsx: "text/tsx",
  apk: "application/vnd.android.package-archive", exe: "application/vnd.microsoft.portable-executable", dmg: "application/x-apple-diskimage",
  bin: "application/octet-stream"
};

const GITIGNORE: Record<string, string[]> = {
  node: ["node_modules/", "npm-debug.log*", "yarn-debug.log*", "yarn-error.log*", "pnpm-debug.log*", ".npm/", "coverage/", "dist/", "build/"],
  nextjs: [".next/", "out/", "next-env.d.ts", ".vercel/", "*.tsbuildinfo"],
  python: ["__pycache__/", "*.py[cod]", ".venv/", "venv/", ".pytest_cache/", ".mypy_cache/", ".ruff_cache/", "*.egg-info/", "dist/", "build/", ".ipynb_checkpoints/"],
  go: ["bin/", "*.exe", "*.test", "*.out", "go.work", "go.work.sum"],
  rust: ["target/", "**/*.rs.bk"],
  java: ["*.class", "target/", "build/", ".gradle/", "*.log"],
  env: [".env", ".env.*", "!.env.example"],
  macos: [".DS_Store", ".AppleDouble", ".LSOverride", "._*"],
  windows: ["Thumbs.db", "ehthumbs.db", "Desktop.ini", "$RECYCLE.BIN/"],
  linux: ["*~", ".directory", ".Trash-*"],
  vscode: [".vscode/*", "!.vscode/settings.json", "!.vscode/extensions.json"],
  jetbrains: [".idea/", "*.iml"]
};

type Semver = { major: number; minor: number; patch: number; pre: string[]; build: string };
const SEMVER =
  /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export function parseSemver(value: string): Semver {
  const match = value.trim().match(SEMVER);
  if (!match) throw new Error(`Not a semantic version: ${value}`);
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), pre: match[4] ? match[4].split(".") : [], build: match[5] ?? "" };
}

export function compareSemver(a: Semver, b: Semver): number {
  for (const key of ["major", "minor", "patch"] as const) if (a[key] !== b[key]) return a[key] > b[key] ? 1 : -1;
  if (!a.pre.length || !b.pre.length) return a.pre.length === b.pre.length ? 0 : a.pre.length ? -1 : 1;
  for (let index = 0; index < Math.max(a.pre.length, b.pre.length); index += 1) {
    const left = a.pre[index];
    const right = b.pre[index];
    if (left === undefined) return -1;
    if (right === undefined) return 1;
    if (left === right) continue;
    const leftNumber = /^\d+$/.test(left);
    const rightNumber = /^\d+$/.test(right);
    if (leftNumber && rightNumber) return Number(left) > Number(right) ? 1 : -1;
    if (leftNumber !== rightNumber) return leftNumber ? -1 : 1;
    return left > right ? 1 : -1;
  }
  return 0;
}

const formatSemver = (value: Semver) => `${value.major}.${value.minor}.${value.patch}${value.pre.length ? `-${value.pre.join(".")}` : ""}`;

function partialVersion(raw: string) {
  const parts = raw.replace(/^v/, "").split("-")[0].split(".");
  const read = (part?: string) => (part === undefined || /^[xX*]$/.test(part) ? null : Number(part));
  return { major: read(parts[0]), minor: read(parts[1]), patch: read(parts[2]), pre: raw.includes("-") ? raw.slice(raw.indexOf("-") + 1).split(".") : [] };
}

type Comparator = { op: string; version: Semver };
const version = (major: number, minor: number, patch: number, pre: string[] = []): Semver => ({ major, minor, patch, pre, build: "" });

function expand(token: string): Comparator[] {
  const match = token.match(/^(\^|~|>=|<=|>|<|=)?\s*(.+)$/);
  if (!match) return [];
  const op = match[1] ?? "";
  const p = partialVersion(match[2]);
  if (p.major === null) return [{ op: ">=", version: version(0, 0, 0) }];
  const M = p.major;
  const m = p.minor;
  const pp = p.patch;
  if (op === "^") {
    const from = version(M, m ?? 0, pp ?? 0, p.pre);
    const to = M > 0 || m === null ? version(M + 1, 0, 0) : m > 0 || pp === null ? version(0, m + 1, 0) : version(0, 0, pp + 1);
    return [{ op: ">=", version: from }, { op: "<", version: to }];
  }
  if (op === "~") {
    const from = version(M, m ?? 0, pp ?? 0, p.pre);
    return [{ op: ">=", version: from }, { op: "<", version: m === null ? version(M + 1, 0, 0) : version(M, m + 1, 0) }];
  }
  if (m === null || pp === null) {
    const from = version(M, m ?? 0, 0);
    const to = m === null ? version(M + 1, 0, 0) : version(M, m + 1, 0);
    if (op === "" || op === "=") return [{ op: ">=", version: from }, { op: "<", version: to }];
    if (op === ">") return [{ op: ">=", version: to }];
    if (op === "<=") return [{ op: "<", version: to }];
    return [{ op, version: from }];
  }
  return [{ op: op || "=", version: version(M, m, pp, p.pre) }];
}

export function satisfies(value: Semver, range: string): boolean {
  return range.split("||").some((set) => {
    const hyphen = set.trim().match(/^(\S+)\s+-\s+(\S+)$/);
    const comparators = hyphen
      ? [...expand(`>=${hyphen[1]}`), ...expand(`<=${hyphen[2]}`)]
      : set
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .flatMap(expand);
    if (value.pre.length && !comparators.some((item) => item.version.pre.length && item.version.major === value.major && item.version.minor === value.minor && item.version.patch === value.patch)) {
      return false;
    }
    return comparators.every(({ op, version: target }) => {
      const order = compareSemver(value, target);
      return op === ">=" ? order >= 0 : op === ">" ? order > 0 : op === "<=" ? order <= 0 : op === "<" ? order < 0 : order === 0;
    });
  });
}

function bump(value: Semver, kind: string): Semver {
  if (kind === "major") return version(value.pre.length && !value.minor && !value.patch ? value.major : value.major + 1, 0, 0);
  if (kind === "minor") return version(value.major, value.pre.length && !value.patch ? value.minor : value.minor + 1, 0);
  if (kind === "patch") return version(value.major, value.minor, value.pre.length ? value.patch : value.patch + 1);
  const last = value.pre[value.pre.length - 1];
  return value.pre.length && /^\d+$/.test(last ?? "")
    ? version(value.major, value.minor, value.patch, [...value.pre.slice(0, -1), String(Number(last) + 1)])
    : version(value.major, value.minor, value.pre.length ? value.patch : value.patch + 1, [...value.pre, "0"]);
}

function squeezeCode(source: string, language: "sql" | "css", squeeze: (code: string) => string) {
  let out = "";
  let code = "";
  let index = 0;
  const keep = (end: number) => {
    out += squeeze(code) + source.slice(index, end);
    code = "";
    index = end;
  };
  while (index < source.length) {
    const char = source[index];
    if (language === "sql" && source.startsWith("--", index)) {
      const end = source.indexOf("\n", index);
      code += " ";
      index = end < 0 ? source.length : end;
    } else if (source.startsWith("/*", index)) {
      const end = source.indexOf("*/", index + 2);
      code += " ";
      index = end < 0 ? source.length : end + 2;
    } else if (char === "'" || char === '"' || (char === "`" && language === "sql")) {
      let end = index + 1;
      while (end < source.length && source[end] !== char) end += source[end] === "\\" ? 2 : 1;
      keep(Math.min(end + 1, source.length));
    } else if (language === "css" && /^url\(\s*[^\s'")]/i.test(source.slice(index, index + 6))) {
      const end = source.indexOf(")", index);
      keep(end < 0 ? source.length : end + 1);
    } else {
      code += char;
      index += 1;
    }
  }
  return (out + squeeze(code)).trim();
}

export function minifySql(source: string) {
  return squeezeCode(source, "sql", (code) => code.replace(/\s+/g, " ").replace(/\s*([(),;=<>])\s*/g, "$1"));
}

export function parseCsv(source: string): string[][] {
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = [",", ";", "\t", "|"].reduce((best, candidate) => (firstLine.split(candidate).length > firstLine.split(best).length ? candidate : best), ",");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += char;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((items) => items.some((item) => item.trim() !== ""));
}

const QUOTES: Record<string, [string, string]> = { postgres: ['"', '"'], mysql: ["`", "`"], sqlite: ['"', '"'], sqlserver: ["[", "]"] };
const identifier = (name: string, dialect: string) => {
  const [open, close] = QUOTES[dialect] ?? QUOTES.postgres;
  return `${open}${name.replace(new RegExp(`\\${close}`, "g"), close + close)}${close}`;
};
const sqlValue = (value: unknown): string => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  const textValue = typeof value === "object" ? JSON.stringify(value) : String(value);
  return `'${textValue.replace(/'/g, "''")}'`;
};

function inferType(values: string[]) {
  const filled = values.filter((value) => value !== "");
  if (filled.length && filled.every((value) => /^-?\d+$/.test(value) && !/^0\d/.test(value))) return "INTEGER";
  if (filled.length && filled.every((value) => /^-?\d+(\.\d+)?$/.test(value))) return "NUMERIC";
  if (filled.length && filled.every((value) => /^(true|false)$/i.test(value))) return "BOOLEAN";
  return "TEXT";
}

function insertStatements(table: string, columns: string[], rows: unknown[][], dialect: string) {
  const head = `INSERT INTO ${identifier(table, dialect)} (${columns.map((column) => identifier(column, dialect)).join(", ")}) VALUES`;
  return rows.map((row) => `${head} (${row.map(sqlValue).join(", ")});`).join("\n");
}

export function minifyCss(source: string) {
  return squeezeCode(source, "css", (code) =>
    code
      .replace(/\s+/g, " ")
      .replace(/\s*([{};,>~])\s*/g, "$1")
      .replace(/:\s+/g, ":")
      .replace(/\s+:(?=[^{};]*[;}])/g, ":")
      .replace(/;}/g, "}")
  );
}

export function formatCss(source: string, indent = "  ") {
  const compact = minifyCss(source);
  const tokens: string[] = [];
  let chunk = "";
  let quote: string | null = null;
  let parens = 0;
  for (let index = 0; index < compact.length; index += 1) {
    const char = compact[index];
    if (quote) {
      chunk += char;
      if (char === quote && compact[index - 1] !== "\\") quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
      chunk += char;
    } else if (char === "(" || char === ")") {
      parens = Math.max(0, parens + (char === "(" ? 1 : -1));
      chunk += char;
    } else if (parens === 0 && (char === "{" || char === "}" || char === ";")) {
      if (chunk.trim()) tokens.push(chunk.trim());
      tokens.push(char);
      chunk = "";
    } else chunk += char;
  }
  if (chunk.trim()) tokens.push(chunk.trim());
  const lines: string[] = [];
  let depth = 0;
  const pad = () => indent.repeat(depth);
  const declaration = (value: string) => {
    const colon = value.indexOf(":");
    return colon > 0 ? `${value.slice(0, colon).trim()}: ${value.slice(colon + 1).trim()}` : value;
  };
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const next = tokens[index + 1];
    if (token === "{" || token === ";") continue;
    if (token === "}") {
      depth = Math.max(0, depth - 1);
      lines.push(`${pad()}}`);
      if (depth === 0) lines.push("");
    } else if (next === "{") {
      lines.push(`${pad()}${token.split(",").map((part) => part.trim()).join(`,\n${pad()}`)} {`);
      depth += 1;
    } else lines.push(`${pad()}${depth > 0 && !token.startsWith("@") ? declaration(token) : token};`);
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const RAW_TAGS = /<(pre|textarea|script|style)\b[\s\S]*?<\/\1\s*>/gi;
const MARK = String.fromCharCode(0);
const MARKED = new RegExp(`${MARK}(\\d+)${MARK}`, "g");

function protect(source: string) {
  const saved: string[] = [];
  const masked = source.replace(RAW_TAGS, (block) => {
    saved.push(block);
    return `${MARK}${saved.length - 1}${MARK}`;
  });
  return { masked, restore: (value: string) => value.replace(MARKED, (_, index: string) => saved[Number(index)]) };
}

export function minifyHtml(source: string) {
  const { masked, restore } = protect(source);
  const result = masked
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
    .replace(/(<[^>]+>)|\s{2,}/g, (_, tag?: string) => tag ?? " ")
    .replace(/(<[^>]+>)\s+(?=(<[^>]+>))/g, (_, left: string, right: string) => (isInlineTag(left) && isInlineTag(right) ? `${left} ` : left))
    .trim();
  return restore(result);
}

const isInlineTag = (tag: string) => INLINE.has(/^<\/?([a-z][\w-]*)/i.exec(tag)?.[1].toLowerCase() ?? "");

const INLINE = new Set([
  "a", "abbr", "b", "bdi", "bdo", "br", "button", "cite", "code", "data", "dfn", "em", "i", "img", "input", "kbd", "label", "mark",
  "q", "s", "samp", "select", "small", "span", "strong", "sub", "sup", "time", "u", "var", "wbr"
]);
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

export function formatHtml(source: string, indentSize = 2) {
  const { masked, restore } = protect(source.trim());
  const tokens = masked.match(/<!--[\s\S]*?-->|<[^>]+>|[^<]+/g) ?? [];
  const entries: Array<{ depth: number; text: string; open?: string; inline?: boolean }> = [];
  let depth = 0;
  let current = "";
  const push = () => {
    if (current.trim()) entries.push({ depth, text: current.trim(), inline: true });
    current = "";
  };
  for (const token of tokens) {
    if (token.startsWith("<")) {
      const name = token.match(/^<\/?\s*([a-zA-Z][\w-]*)/)?.[1]?.toLowerCase() ?? "";
      const closing = token.startsWith("</");
      const selfClosing = VOID.has(name) || token.endsWith("/>") || token.startsWith("<!") || token.startsWith("<?");
      if (INLINE.has(name) || token.includes(MARK)) {
        current += token;
        continue;
      }
      push();
      if (closing) {
        depth = Math.max(0, depth - 1);
        const last = entries[entries.length - 1];
        const before = entries[entries.length - 2];
        if (last?.open === name) {
          last.text += token;
          last.open = undefined;
          continue;
        }
        if (last?.inline && before?.open === name) {
          before.text += last.text + token;
          before.open = undefined;
          entries.pop();
          continue;
        }
        entries.push({ depth, text: token });
      } else {
        entries.push({ depth, text: token, open: selfClosing ? undefined : name });
        if (!selfClosing) depth += 1;
      }
    } else if (token.includes(MARK)) {
      current += token;
    } else {
      const words = token.replace(/\s+/g, " ");
      if (words.trim()) current += current ? words : words.trimStart();
    }
  }
  push();
  return restore(entries.map((entry) => " ".repeat(entry.depth * indentSize) + entry.text).join("\n"));
}

type XmlToken = { kind: "open" | "close" | "self" | "text" | "other"; name?: string; raw: string; offset: number };

function xmlTokens(source: string): XmlToken[] {
  const tokens: XmlToken[] = [];
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<\/?[^>]*>|[^<]+/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    const raw = match[0];
    if (/^<\//.test(raw)) tokens.push({ kind: "close", name: raw.slice(2, -1).trim(), raw, offset: match.index });
    else if (/^<[A-Za-z_]/.test(raw)) tokens.push({ kind: raw.endsWith("/>") ? "self" : "open", name: raw.match(/^<([^\s/>]+)/)?.[1], raw, offset: match.index });
    else if (raw.startsWith("<")) tokens.push({ kind: "other", raw, offset: match.index });
    else tokens.push({ kind: "text", raw, offset: match.index });
  }
  return tokens;
}

export function formatXml(source: string, minify: boolean, indentSize = 2) {
  const tokens = xmlTokens(source.trim());
  if (minify) return tokens.map((token) => (token.kind === "text" ? token.raw.trim() : token.raw)).join("");
  const lines: string[] = [];
  let depth = 0;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const pad = " ".repeat(depth * indentSize);
    if (token.kind === "text") {
      if (token.raw.trim()) lines.push(pad + token.raw.trim());
    } else if (token.kind === "open") {
      const next = tokens[index + 1];
      const after = tokens[index + 2];
      if (next?.kind === "text" && after?.kind === "close" && after.name === token.name) {
        lines.push(`${pad}${token.raw}${next.raw.trim()}${after.raw}`);
        index += 2;
      } else if (next?.kind === "close" && next.name === token.name) {
        lines.push(`${pad}${token.raw}${next.raw}`);
        index += 1;
      } else {
        lines.push(pad + token.raw);
        depth += 1;
      }
    } else if (token.kind === "close") {
      depth = Math.max(0, depth - 1);
      lines.push(" ".repeat(depth * indentSize) + token.raw);
    } else lines.push(pad + token.raw);
  }
  return lines.join("\n");
}

export function validateXml(source: string): { ok: true; root: string; elements: number; depth: number } | { ok: false; line: number; column: number; message: string } {
  const at = (offset: number) => {
    const before = source.slice(0, offset);
    return { line: before.split("\n").length, column: offset - before.lastIndexOf("\n") };
  };
  const stack: string[] = [];
  let root = "";
  let elements = 0;
  let deepest = 0;
  let closedRoot = false;
  for (const token of xmlTokens(source)) {
    const fail = (message: string) => ({ ok: false as const, ...at(token.offset), message });
    if (token.kind === "text") {
      if (token.raw.trim() && (stack.length === 0)) return fail("Text outside the root element");
      const entity = token.raw.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/);
      if (entity) return fail("Unescaped & or unknown entity");
      if (/</.test(token.raw)) return fail("Unescaped <");
      continue;
    }
    if (token.kind === "other") {
      if (token.raw.startsWith("<!--") && !token.raw.endsWith("-->")) return fail("Unclosed comment");
      continue;
    }
    if (token.kind === "close") {
      const expected = stack.pop();
      if (expected !== token.name) return fail(expected ? `Expected </${expected}> but found </${token.name}>` : `Unexpected </${token.name}>`);
      if (stack.length === 0) closedRoot = true;
      continue;
    }
    if (closedRoot || (stack.length === 0 && root)) return fail("More than one root element");
    const attributes = token.raw.replace(/^<[^\s/>]+/, "").replace(/\/?>$/, "");
    const names = new Set<string>();
    const cleaned = attributes.replace(/([^\s=]+)\s*=\s*("[^"]*"|'[^']*')/g, (_, name: string) => {
      if (names.has(name)) throw Object.assign(new Error(`Duplicate attribute ${name}`), { offset: token.offset });
      names.add(name);
      return "";
    });
    if (cleaned.trim()) return fail(`Malformed attribute near "${cleaned.trim().slice(0, 20)}"`);
    if (!root) root = token.name ?? "";
    elements += 1;
    if (token.kind === "open") {
      stack.push(token.name ?? "");
      deepest = Math.max(deepest, stack.length);
    } else deepest = Math.max(deepest, stack.length + 1);
    if (token.kind === "self" && stack.length === 0) closedRoot = true;
  }
  if (stack.length) return { ok: false, ...at(source.length), message: `Unclosed <${stack[stack.length - 1]}>` };
  if (!root) return { ok: false, line: 1, column: 1, message: "No root element" };
  return { ok: true, root, elements, depth: deepest };
}

function userRegex(pattern: string, flags: string) {
  const unique = Array.from(new Set(`${flags}g`.replace(/[^dgimsuvy]/g, ""))).join("");
  try {
    return new RegExp(pattern, unique.includes("u") ? unique : `${unique}u`);
  } catch {
    return new RegExp(pattern, unique);
  }
}

const CITIES: Record<string, string[]> = {
  en: ["London", "New York", "Berlin", "Toronto", "Sydney", "Dublin", "Austin", "Lisbon", "Amsterdam", "Chicago"],
  tr: ["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Eskişehir", "Trabzon", "Konya", "Gaziantep", "Mersin"]
};
const FIRST: Record<string, string[]> = {
  en: ["Ada", "Grace", "Linus", "Margaret", "Ken", "Barbara", "Alan", "Hedy", "Dennis", "Frances"],
  tr: ["Ayşe", "Mehmet", "Zeynep", "Can", "Elif", "Emre", "Defne", "Kerem", "Ece", "Arda"]
};
const LAST: Record<string, string[]> = {
  en: ["Lovelace", "Hopper", "Torvalds", "Hamilton", "Thompson", "Liskov", "Turing", "Lamarr", "Ritchie", "Allen"],
  tr: ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Aydın", "Öztürk", "Arslan", "Doğan"]
};

const ascii = (value: string) =>
  value
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (char) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[char] ?? char);

export const DEV_SPECS: TextSpec[] = [
  spec("json-minifier", "Minimize2", "json", '{\n  "name": "Wiener Tools",\n  "tools": [1, 2, 3],\n  "free": true\n}', "transform", (input) => {
    const minified = JSON.stringify(parseJson(input));
    const before = bytes(input);
    const after = bytes(minified);
    return { kind: "text", text: minified, meta: [["before", before], ["after", after], ["saved", `${before ? Math.round((1 - after / before) * 100) : 0}%`]] };
  }, { mono: true, file: "data.min.json" }),
  spec("json-sort-keys", "ArrowDownAZ", "json", '{"zeta": 1, "alpha": {"gamma": true, "beta": [3, 2]}}', "code", (input, options) =>
    JSON.stringify(sortDeep(parseJson(input) as Json, options.order === "desc"), null, Math.max(0, Math.min(8, n(options.indent)))),
  { mono: true, file: "sorted.json", options: [sel("order", ["asc", "desc"]), num("indent", 2, 0, 8)] }),
  spec("json-flatten", "Layers", "json", '{"user": {"name": "Ada", "tags": ["admin", "dev"]}}', "code", (input, options) =>
    JSON.stringify(flatten(parseJson(input) as Json, options.arrays === "dots"), null, 2),
  { mono: true, options: [sel("arrays", ["brackets", "dots"])] }),
  spec("json-unflatten", "Layers", "json", '{"user.name": "Ada", "user.tags[0]": "admin", "user.tags[1]": "dev"}', "code", (input) => {
    const value = parseJson(input);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected an object of path keys");
    return JSON.stringify(unflatten(value as Record<string, Json>), null, 2);
  }, { mono: true }),
  spec("json-validator", "BadgeCheck", "json", '{\n  "name": "Wiener",\n  "tools": [1, 2,],\n}', "stat", (input, _options, { label, locale }) => {
    try {
      const value = JSON.parse(input) as Json;
      let keys = 0;
      const depth = (node: Json, level: number): number => {
        if (node && typeof node === "object") {
          if (!Array.isArray(node)) keys += Object.keys(node).length;
          return Math.max(level, ...children(node).map((child) => depth(child, level + 1)));
        }
        return level;
      };
      const levels = depth(value, 0);
      return {
        kind: "stats",
        metrics: [
          ["valid", label("verdict.valid")],
          ["type", Array.isArray(value) ? "array" : value === null ? "null" : typeof value],
          ["keys", new Intl.NumberFormat(locale).format(keys)],
          ["depth", levels],
          ["size", `${new Intl.NumberFormat(locale).format(bytes(input))} B`]
        ]
      };
    } catch (error) {
      const { line, column, message } = jsonError(input, error);
      return { kind: "stats", metrics: [["valid", label("verdict.invalid")], ["line", line || "-"], ["column", column || "-"], ["error", message]] };
    }
  }),
  spec("json-path", "Route", "json", '{"store": {"book": [{"title": "Sayings", "price": 8.95}, {"title": "Moby Dick", "price": 22.99}]}}', "code", (input, options) => {
    const results = queryJson(parseJson(input) as Json, String(options.path));
    return { kind: "text", text: JSON.stringify(results, null, 2), meta: [["matches", results.length]] };
  }, { mono: true, options: [text("path", "$.store.book[?(@.price < 10)].title")] }),
  spec("json-to-typescript", "FileType", "json", '{"id": 7, "name": "Ada", "roles": ["admin"], "address": {"city": "London", "zip": null}}', "code", (input, options) =>
    jsonToTypescript(parseJson(input) as Json, String(options.rootName) || "Root", options.style === "type"),
  { mono: true, file: "types.ts", options: [text("rootName", "User"), sel("style", ["interface", "type"])] }),
  spec("mock-data-generator", "DatabaseZap", "json", "", "code", (_input, options, { random }) => {
    const language = String(options.language);
    const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
    const rows = Array.from({ length: Math.max(1, Math.min(1000, n(options.count))) }, (_, index) => {
      const first = pick(FIRST[language] ?? FIRST.en);
      const last = pick(LAST[language] ?? LAST.en);
      const day = new Date(Date.UTC(2025, 0, 1) + Math.floor(random() * 700) * 86400000).toISOString().slice(0, 10);
      return { id: index + 1, name: `${first} ${last}`, email: `${ascii(first)}.${ascii(last)}@example.com`, city: pick(CITIES[language] ?? CITIES.en), signup: day, plan: pick(["free", "pro", "team"]), spend: Math.round(random() * 50000) / 100 };
    });
    if (options.format === "csv") {
      const columns = Object.keys(rows[0]);
      const cell = (value: unknown) => (/[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value));
      return [columns.join(","), ...rows.map((row) => columns.map((column) => cell(row[column as keyof typeof row])).join(","))].join("\n");
    }
    if (options.format === "sql") return insertStatements("users", Object.keys(rows[0]), rows.map((row) => Object.values(row)), "postgres");
    return JSON.stringify(rows, null, 2);
  }, { input: false, random: true, mono: true, options: [num("count", 5, 1, 1000), sel("format", ["json", "csv", "sql"]), sel("language", ["en", "tr"])] }),
  spec("url-parser", "Link2", "web", "https://user@tools.wienerlabs.xyz:8443/tr/tools/?q=json&sort=new#results", "table", (input, _options, { label }) => {
    const url = toUrl(input);
    const rows: string[][] = [
      [label("part.protocol"), url.protocol],
      [label("part.host"), url.hostname],
      [label("part.port"), url.port || "-"],
      [label("part.path"), url.pathname],
      [label("part.query"), url.search || "-"],
      [label("part.hash"), url.hash || "-"],
      [label("part.origin"), url.origin]
    ];
    if (url.username) rows.splice(1, 0, [label("part.user"), url.username]);
    for (const [key, value] of url.searchParams) rows.push([`?${key}`, value]);
    return { kind: "table", head: [label("col.part"), label("col.value")], rows };
  }),
  spec("url-cleaner", "Eraser", "web", "https://shop.example.com/item?id=42&utm_source=newsletter&utm_medium=email&fbclid=IwAR0abc\nhttps://youtu.be/dQw4w9WgXcQ?si=Xyz123", "transform", (input) => {
    let removed = 0;
    const lines = input.split("\n").map((line) => {
      if (!line.trim()) return line;
      try {
        const url = toUrl(line);
        for (const key of Array.from(url.searchParams.keys())) {
          if (TRACKING.some((pattern) => pattern.test(key))) {
            url.searchParams.delete(key);
            removed += 1;
          }
        }
        return url.toString().replace(/\?$/, "");
      } catch {
        return line;
      }
    });
    return { kind: "text", text: lines.join("\n"), meta: [["removedParams", removed]] };
  }, { mono: true }),
  spec("query-string-parser", "ListTree", "web", "?q=wiener%20tools&tags=json&tags=csv&page=2", "table", (input, _options, { label }) => {
    const query = input.trim().includes("?") ? input.trim().slice(input.trim().indexOf("?") + 1) : input.trim();
    const params = new URLSearchParams(query.split("#")[0]);
    return { kind: "table", head: [label("col.key"), label("col.value")], rows: Array.from(params, ([key, value]) => [key, value]) };
  }),
  spec("query-string-builder", "ListPlus", "web", "q=wiener tools\ntags=json\npage=2", "transform", (input, options) => {
    const params = new URLSearchParams();
    for (const line of input.split("\n")) {
      const split = line.indexOf("=");
      if (split > 0) params.append(line.slice(0, split).trim(), line.slice(split + 1).trim());
    }
    const query = params.toString();
    const base = String(options.base).trim();
    const built = options.plus ? query : query.replace(/\+/g, "%20");
    return base ? `${base}${base.includes("?") ? "&" : "?"}${built}` : `?${built}`;
  }, { mono: true, options: [text("base", "https://tools.wienerlabs.xyz/search"), toggle("plus", false)] }),
  spec("utm-builder", "Megaphone", "web", "", "transform", (_input, options) => {
    const url = toUrl(String(options.url));
    for (const key of ["source", "medium", "campaign", "term", "content"]) {
      const value = String(options[key]).trim();
      if (value) url.searchParams.set(`utm_${key}`, value);
    }
    return url.toString();
  }, {
    input: false,
    mono: true,
    options: [
      text("url", "https://tools.wienerlabs.xyz/"),
      text("source", "newsletter"),
      text("medium", "email"),
      text("campaign", "december_launch"),
      text("term", ""),
      text("content", "")
    ]
  }),
  spec("curl-generator", "Terminal", "web", 'POST https://api.example.com/users\nContent-Type: application/json\nAuthorization: Bearer TOKEN\n\n{"name": "Ada"}', "code", (input) => curl(parseRequest(input)), { mono: true }),
  spec("fetch-generator", "Braces", "web", 'POST https://api.example.com/users\nContent-Type: application/json\n\n{"name": "Ada"}', "code", (input) => fetchCode(parseRequest(input)), { mono: true }),
  spec("axios-generator", "Braces", "web", 'POST https://api.example.com/users\nContent-Type: application/json\n\n{"name": "Ada"}', "code", (input) => axiosCode(parseRequest(input)), { mono: true }),
  spec("httpie-generator", "Terminal", "web", "GET https://api.example.com/users?page=2\nAccept: application/json", "code", (input) => httpieCode(parseRequest(input)), { mono: true }),
  spec("user-agent-parser", "Monitor", "web", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", "kv", (input, _options, { label }) => {
    const parsed = parseUserAgent(input);
    return {
      kind: "stats",
      metrics: [
        ["browser", `${parsed.browser}${parsed.version ? ` ${parsed.version.split(".").slice(0, 2).join(".")}` : ""}`],
        ["os", parsed.os],
        ["engine", parsed.engine],
        ["device", label(`device.${parsed.device}`)]
      ]
    };
  }),
  spec("mime-lookup", "FileSearch", "web", "pdf\nwebp\ntext/csv\n.docx", "table", (input, _options, { label }) => {
    const rows = input
      .split(/[\n,]+/)
      .map((item) => item.trim().toLowerCase().replace(/^\*?\./, ""))
      .filter(Boolean)
      .flatMap((query) => {
        if (query.includes("/")) {
          const extensions = Object.entries(MIME).filter(([, type]) => type === query).map(([extension]) => `.${extension}`);
          return [[query, extensions.join(", ") || "-"]];
        }
        return [[`.${query}`, MIME[query] ?? "application/octet-stream"]];
      });
    return { kind: "table", head: [label("col.query"), label("col.result")], rows };
  }),
  spec("gitignore-generator", "GitBranch", "git", "", "code", (_input, options) => {
    const chosen = Object.keys(GITIGNORE).filter((key) => options[key]);
    const seen = new Set<string>();
    return chosen
      .map((key) => {
        const lines = GITIGNORE[key].filter((line) => !seen.has(line));
        lines.forEach((line) => seen.add(line));
        return lines.length ? `# ${key}\n${lines.join("\n")}` : "";
      })
      .filter(Boolean)
      .join("\n\n");
  }, {
    input: false,
    mono: true,
    file: ".gitignore",
    options: Object.keys(GITIGNORE).map((key) => toggle(key, ["node", "nextjs", "env", "macos", "vscode"].includes(key)))
  }),
  {
    slug: "conventional-commit",
    icon: "GitCommitHorizontal",
    group: "git",
    sample: say("Explain why the change was needed.", "Değişikliğin neden gerektiğini anlatın."),
    preview: "code",
    mono: true,
    options: [
      sel("type", ["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "revert"]),
      text("scope", "auth"),
      text("summary", "add passkey sign in", "passkey ile giriş ekle"),
      toggle("breaking", false),
      text("breakingNote", ""),
      text("issues", "42")
    ],
    run: (input, options) => {
      const scope = String(options.scope).trim();
      const header = `${options.type}${scope ? `(${scope})` : ""}${options.breaking ? "!" : ""}: ${String(options.summary).trim()}`;
      const issues = String(options.issues)
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((issue) => (issue.startsWith("#") || /^[A-Z]+-\d+$/.test(issue) ? issue : `#${issue}`));
      const parts = [header];
      if (input.trim()) parts.push(input.trim());
      const footer = [options.breaking ? `BREAKING CHANGE: ${String(options.breakingNote).trim() || String(options.summary).trim()}` : "", issues.length ? `Closes ${issues.join(", ")}` : ""].filter(Boolean);
      if (footer.length) parts.push(footer.join("\n"));
      return parts.join("\n\n");
    }
  },
  spec("git-branch-name", "GitBranchPlus", "git", say("Add password reset email", "Şifre sıfırlama e-postası ekle"), "transform", (input, options) => {
    const slug = ascii(input)
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const ticket = String(options.ticket).trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    let branch = `${options.type}/${ticket ? `${ticket}-` : ""}${slug}`;
    const max = Math.max(10, n(options.maxLength));
    if (branch.length > max) branch = branch.slice(0, max).replace(/-[^-/]*$/, "").replace(/-+$/, "");
    return branch;
  }, { mono: true, options: [sel("type", ["feature", "fix", "chore", "docs", "refactor", "hotfix", "release"]), text("ticket", "WT-128"), num("maxLength", 60, 10, 200)] }),
  spec("semver-calculator", "Tags", "git", "", "kv", (_input, options, { label }) => {
    const current = parseSemver(String(options.version));
    const other = String(options.compareWith).trim() ? parseSemver(String(options.compareWith)) : null;
    const order = other ? compareSemver(current, other) : 0;
    const metrics: Metric[] = [
      ["parsed", `${formatSemver(current)}${current.build ? `+${current.build}` : ""}`],
      ["nextPatch", formatSemver(bump(current, "patch"))],
      ["nextMinor", formatSemver(bump(current, "minor"))],
      ["nextMajor", formatSemver(bump(current, "major"))],
      ["nextPrerelease", formatSemver(bump(current, "prerelease"))]
    ];
    if (other) metrics.push(["comparison", `${formatSemver(current)} ${order > 0 ? ">" : order < 0 ? "<" : "="} ${formatSemver(other)}`]);
    if (String(options.range).trim()) metrics.push(["satisfies", label(satisfies(current, String(options.range)) ? "yes" : "no")]);
    return { kind: "stats", metrics };
  }, { input: false, options: [text("version", "1.4.2-beta.3"), text("compareWith", "1.4.2"), text("range", "^1.4.2-beta.1")] }),
  spec("sql-minifier", "Minimize2", "sql", "SELECT id,\n       name -- the display name\nFROM users\n/* only active */\nWHERE active = true\nORDER BY name;", "transform", (input) => minifySql(input), { mono: true }),
  spec("sql-in-clause", "Brackets", "sql", "ada@example.com\ngrace@example.com\nlinus@example.com", "transform", (input, options) => {
    const values = input.split(/[\n,]+/).map((value) => value.trim()).filter(Boolean);
    const unique = options.unique ? Array.from(new Set(values)) : values;
    const quote = (value: string) => (options.quotes === "never" || (options.quotes === "auto" && /^-?\d+(\.\d+)?$/.test(value)) ? value : `'${value.replace(/'/g, "''")}'`);
    return `IN (${unique.map(quote).join(", ")})`;
  }, { mono: true, options: [sel("quotes", ["auto", "always", "never"]), toggle("unique", true)] }),
  spec("csv-to-sql", "Table", "sql", "id,name,city,active\n1,Ada,London,true\n2,Grace,New York,false", "code", (input, options) => {
    const rows = parseCsv(input);
    if (rows.length < 1) return "";
    const [header, ...body] = rows;
    const dialect = String(options.dialect);
    const table = String(options.table) || "data";
    const parts: string[] = [];
    if (options.createTable) {
      const columns = header.map((column, index) => `  ${identifier(column, dialect)} ${inferType(body.map((row) => row[index] ?? ""))}`);
      parts.push(`CREATE TABLE ${identifier(table, dialect)} (\n${columns.join(",\n")}\n);`);
    }
    const types = header.map((_, index) => inferType(body.map((row) => row[index] ?? "")));
    const typed = body.map((row) =>
      header.map((_, index) => {
        const value = row[index] ?? "";
        if (value === "") return null;
        if (types[index] === "BOOLEAN") return /^true$/i.test(value);
        if (types[index] === "INTEGER" || types[index] === "NUMERIC") return Number(value);
        return `${value}`;
      })
    );
    parts.push(insertStatements(table, header, typed, dialect));
    return parts.join("\n\n");
  }, { mono: true, file: "data.sql", options: [text("table", "users"), sel("dialect", ["postgres", "mysql", "sqlite", "sqlserver"]), toggle("createTable", true)] }),
  spec("json-to-sql", "Table", "sql", '[{"id": 1, "name": "Ada", "tags": ["admin"]}, {"id": 2, "name": "Grace", "city": "NYC"}]', "code", (input, options) => {
    const value = parseJson(input);
    const items = (Array.isArray(value) ? value : [value]).filter((item) => item && typeof item === "object") as Array<Record<string, unknown>>;
    const columns = Array.from(new Set(items.flatMap((item) => Object.keys(item))));
    return insertStatements(String(options.table) || "data", columns, items.map((item) => columns.map((column) => item[column] ?? null)), String(options.dialect));
  }, { mono: true, file: "data.sql", options: [text("table", "users"), sel("dialect", ["postgres", "mysql", "sqlite", "sqlserver"])] }),
  spec("css-minifier", "Minimize2", "markup", ".card {\n  /* surface */\n  padding: 0px 16px;\n  color: #101828;\n}\n\n.card:hover { border-color : #d1d5dc ; }", "transform", (input) => {
    const minified = minifyCss(input);
    return { kind: "text", text: minified, meta: [["before", bytes(input)], ["after", bytes(minified)]] };
  }, { mono: true, file: "styles.min.css" }),
  spec("css-formatter", "Paintbrush", "markup", ".card{padding:0 16px;color:#101828}.card:hover{border-color:#d1d5dc}@media (max-width:600px){.card{padding:8px}}", "code", (input, options) => formatCss(input, " ".repeat(Math.max(1, Math.min(8, n(options.indent))))), { mono: true, file: "styles.css", options: [num("indent", 2, 1, 8)] }),
  spec("html-minifier", "Minimize2", "markup", "<!-- page -->\n<main>\n  <h1>Wiener   Tools</h1>\n  <p>Fast and <b>private</b>.</p>\n</main>", "transform", (input) => {
    const minified = minifyHtml(input);
    return { kind: "text", text: minified, meta: [["before", bytes(input)], ["after", bytes(minified)]] };
  }, { mono: true, file: "index.min.html" }),
  spec("html-formatter", "Code", "markup", "<main><h1>Wiener Tools</h1><ul><li>Fast</li><li>Private <b>always</b></li></ul><img src=\"logo.svg\" alt=\"\"></main>", "code", (input, options) => formatHtml(input, Math.max(1, Math.min(8, n(options.indent)))), { mono: true, file: "index.html", options: [num("indent", 2, 1, 8)] }),
  spec("xml-formatter", "FileCode", "markup", '<?xml version="1.0"?><feed><title>Wiener</title><entry id="1"><name>Ada</name></entry><entry id="2"/></feed>', "code", (input, options) => formatXml(input, Boolean(options.minify), Math.max(1, Math.min(8, n(options.indent)))), { mono: true, file: "document.xml", options: [toggle("minify", false), num("indent", 2, 1, 8)] }),
  spec("xml-validator", "BadgeCheck", "markup", "<feed>\n  <entry id=\"1\">Ada</entry>\n  <entry id=\"2\">Grace & Co</entry>\n</feed>", "stat", (input, _options, { label }) => {
    let result: ReturnType<typeof validateXml>;
    try {
      result = validateXml(input);
    } catch (error) {
      const offset = (error as { offset?: number }).offset ?? 0;
      const before = input.slice(0, offset);
      result = { ok: false, line: before.split("\n").length, column: offset - before.lastIndexOf("\n"), message: (error as Error).message };
    }
    return result.ok
      ? { kind: "stats", metrics: [["valid", label("verdict.valid")], ["root", `<${result.root}>`], ["elements", result.elements], ["depth", result.depth]] }
      : { kind: "stats", metrics: [["valid", label("verdict.invalid")], ["line", result.line], ["column", result.column], ["error", result.message]] };
  }),
  spec("regex-splitter", "Split", "regex", "alpha, beta;gamma  delta", "chips", (input, options) => {
    const parts = input.split(userRegex(String(options.pattern), String(options.flags)));
    const items = options.dropEmpty ? parts.filter((part) => part.trim() !== "") : parts;
    return { kind: "text", text: items.join("\n"), meta: [["parts", items.length]] };
  }, { options: [text("pattern", "[,;\\s]+"), text("flags", ""), toggle("dropEmpty", true)] }),
  spec("regex-match-extractor", "TextSearch", "regex", "Orders: #1042 shipped, #1043 pending, #1050 shipped", "chips", (input, options) => {
    const group = Math.max(0, Math.floor(n(options.group)));
    const matches = Array.from(input.matchAll(userRegex(String(options.pattern), String(options.flags))), (match) => match[group] ?? "").filter((value) => value !== "");
    const items = options.unique ? Array.from(new Set(matches)) : matches;
    return { kind: "text", text: items.join("\n"), meta: [["matches", items.length]] };
  }, { options: [text("pattern", "#(\\d+) shipped"), text("flags", "g"), num("group", 1, 0, 20), toggle("unique", true)] })
];
