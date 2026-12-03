import type { DropKind } from "@/lib/content";

const IMAGE_EXT = /\.(heic|heif|avif|webp|png|jpe?g|gif|bmp|tiff?|ico)$/;
const VIDEO_EXT = /\.(mp4|mov|webm|mkv|avi|m4v)$/;
const AUDIO_EXT = /\.(mp3|wav|ogg|oga|m4a|flac|aac|opus)$/;
const TEXT_EXT = /\.(txt|md|markdown|log|xml|html?|css|js|mjs|ts|tsx|jsx|env|ini|toml)$/;

export const TEXT_FILE_KINDS: DropKind[] = ["json", "csv", "yaml", "sql", "text"];

export function fileKind(file: File): DropKind {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (type === "image/svg+xml" || name.endsWith(".svg")) return "svg";
  if (type.startsWith("image/") || IMAGE_EXT.test(name)) return "image";
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (type.startsWith("video/") || VIDEO_EXT.test(name)) return "video";
  if (type.startsWith("audio/") || AUDIO_EXT.test(name)) return "audio";
  if (type === "application/json" || name.endsWith(".json")) return "json";
  if (type === "text/csv" || name.endsWith(".csv") || name.endsWith(".tsv")) return "csv";
  if (name.endsWith(".yaml") || name.endsWith(".yml")) return "yaml";
  if (name.endsWith(".sql")) return "sql";
  if (type.startsWith("text/") || TEXT_EXT.test(name)) return "text";
  return "file";
}

function isJson(text: string) {
  if (!/^[[{]/.test(text)) return false;
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

const CRON_NAMES = "JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|SUN|MON|TUE|WED|THU|FRI|SAT";
const CRON_FIELD = new RegExp(`^(?:[\\d*/,?LW#-]+|(?:${CRON_NAMES})(?:[-,/](?:${CRON_NAMES}|\\d+))*)$`, "i");

function isCron(text: string) {
  const fields = text.split(/\s+/);
  return fields.length === 5 && fields.every((field) => CRON_FIELD.test(field));
}

function isCsv(lines: string[]) {
  if (lines.length < 2) return false;
  const width = lines[0].split(",").length;
  return width >= 2 && lines.slice(0, 20).every((line) => line.split(",").length === width);
}

export function textKind(input: string): DropKind {
  const text = input.trim();
  if (/^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(text)) return "jwt";
  if (/^curl\s/i.test(text)) return "curl";
  if (isJson(text)) return "json";
  if (/^https?:\/\/\S+$/i.test(text)) return "url";
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?$/i.test(text) || /^(rgba?|hsla?|oklch)\(/i.test(text)) return "color";
  if (/^\d{10}(\d{3})?$/.test(text)) return "timestamp";
  if (isCron(text)) return "cron";
  if (/^(select|insert|update|delete|create|alter|with)\s/i.test(text)) return "sql";
  if (text.length >= 16 && text.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(text)) return "base64";
  if (/^<(!doctype|[a-z][\w-]*)(\s[^>]*)?>/i.test(text) && /<\/[a-z][\w-]*\s*>/i.test(text)) return "html";
  if (/^#{1,6}\s+\S/m.test(text) || /\[[^\]\n]+\]\([^)\s]+\)/.test(text) || /\*\*[^*\n]+\*\*/.test(text)) return "markdown";
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (isCsv(lines)) return "csv";
  if (lines.length >= 2 && lines.every((line) => /^\s*(-\s|[\w"'-]+:(\s|$))/.test(line))) return "yaml";
  return "text";
}

export const TEXT_ROUTES: Partial<Record<DropKind, string[]>> = {
  json: ["json-formatter", "json-yaml", "json-schema", "csv-json", "mcp-tester", "openapi-viewer"],
  jwt: ["jwt-decoder"],
  url: ["url-encoder", "qr-generator", "http-request"],
  base64: ["base64-encoder"],
  csv: ["csv-json"],
  yaml: ["json-yaml", "openapi-viewer"],
  sql: ["sql-formatter"],
  cron: ["cron-builder"],
  color: ["color-converter", "contrast-checker"],
  curl: ["curl-converter"],
  timestamp: ["timestamp"],
  html: ["strip-html-tags", "html-to-markdown", "html-entities", "html-decode"],
  markdown: ["markdown-editor", "markdown-to-html", "markdown-toc", "markdown-formatter", "markdown-link-extractor", "word-counter"],
  text: [
    "word-counter",
    "text-cleaner",
    "find-replace",
    "case-converter",
    "fancy-text-generator",
    "text-redactor",
    "slug-generator",
    "hash-generator",
    "token-counter",
    "diff-viewer"
  ]
};
