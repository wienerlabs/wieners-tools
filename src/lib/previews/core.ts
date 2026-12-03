import yaml from "js-yaml";
import { format as formatSql } from "sql-formatter";
import type { Locale } from "@/lib/i18n";
import type { PreviewSpec } from "./types";
import {
  base64,
  base64Url,
  contrastRatio,
  hexToRgb,
  ipv4Block,
  qrSvg,
  regexRanges,
  rgbToHsl,
  rgbToOklch,
  sha256Hex,
  slugify
} from "./compute";

type Say = (tr: string, en: string) => string;
type Builder = (say: Say) => PreviewSpec | Promise<PreviewSpec>;

export const SCENE_PALETTE = ["#6fa7dd", "#f3d9b6", "#5f7aa3", "#3f6a5a", "#d7553c"];

export const SCENE_ASCII = [
  "::::::::::::::::::::::::::::::",
  ":::::::-==-:::::::::..::::::::",
  "::::::-*##*-:--::::. .:--:::::",
  ":-+*+=******+***+---=+=-:-===-",
  "=#%#+**++********+=****+=+**%*",
  "#@@@%#####******#########*%@@%",
  "*%%%%******+**************#%%#",
  "++++++++++*-+++++++====+++++++",
  "##########%%##################",
  "@@@@@@@@@%%%@@%%%%%%@@@@@@@@@@"
];

function jsonLines(value: unknown) {
  return JSON.stringify(value, null, 2).split("\n");
}

function colorRows(hex: string): Array<[string, string]> {
  const rgb = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(rgb);
  const [L, C, H] = rgbToOklch(rgb);
  return [
    ["HEX", hex.toUpperCase()],
    ["RGB", rgb.join(" ")],
    ["HSL", `${h} ${s}% ${l}%`],
    ["OKLCH", `${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${Math.round(H)}`]
  ];
}

function jwtSample() {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(JSON.stringify({ sub: "42", name: "Ada", iat: 1767225600 }));
  return `${header}.${payload}.4kq9Z3nVbXyQ`;
}

const WORLD_MOMENT = Date.UTC(2026, 11, 3, 11, 30);

function worldRows(say: Say): Array<[string, string]> {
  const time = (zone: string) =>
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone }).format(WORLD_MOMENT);
  return [
    [say("İstanbul", "Istanbul"), time("Europe/Istanbul")],
    [say("Londra", "London"), time("Europe/London")],
    ["New York", time("America/New_York")],
    [say("Tokyo", "Tokyo"), time("Asia/Tokyo")]
  ];
}

const builders: Record<string, Builder> = {
  "compress-image": () => ({ kind: "photo", overlay: "badge", text: "4.2 MB → 980 KB", detail: "-77%" }),
  "optimize-svg": () => ({ kind: "sizes", format: "SVG", from: "48 KB", to: "11 KB", saved: "-77%" }),
  "compress-pdf": () => ({ kind: "sizes", format: "PDF", from: "12.4 MB", to: "3.2 MB", saved: "-74%" }),

  "convert-format": () => ({ kind: "photo", overlay: "convert", text: "PNG", detail: "WEBP" }),
  "heic-to-jpg": () => ({ kind: "photo", overlay: "convert", text: "HEIC", detail: "JPG" }),
  "jpg-to-png": () => ({ kind: "photo", overlay: "convert", text: "JPG", detail: "PNG" }),
  "png-to-jpg": () => ({ kind: "photo", overlay: "convert", text: "PNG", detail: "JPG" }),
  "jpg-to-webp": () => ({ kind: "photo", overlay: "convert", text: "JPG", detail: "WEBP" }),
  "png-to-webp": () => ({ kind: "photo", overlay: "convert", text: "PNG", detail: "WEBP" }),
  "webp-to-jpg": () => ({ kind: "photo", overlay: "convert", text: "WEBP", detail: "JPG" }),
  "webp-to-png": () => ({ kind: "photo", overlay: "convert", text: "WEBP", detail: "PNG" }),
  "avif-to-jpg": () => ({ kind: "photo", overlay: "convert", text: "AVIF", detail: "JPG" }),
  "avif-to-png": () => ({ kind: "photo", overlay: "convert", text: "AVIF", detail: "PNG" }),
  "bmp-to-png": () => ({ kind: "photo", overlay: "convert", text: "BMP", detail: "PNG" }),
  "gif-to-png": () => ({ kind: "photo", overlay: "convert", text: "GIF", detail: "PNG" }),
  "remove-metadata": (say) => ({
    kind: "photo",
    overlay: "exif",
    rows: [
      [say("Kamera", "Camera"), say("silindi", "removed")],
      ["GPS", say("silindi", "removed")],
      [say("Kalite", "Quality"), "100%"]
    ]
  }),
  "image-to-pdf": () => ({ kind: "pages", op: "fromImages" }),
  "pdf-to-image": () => ({ kind: "pages", op: "toImage" }),
  "svg-to-png": () => ({ kind: "photo", overlay: "convert", text: "SVG", detail: "PNG" }),
  "png-to-svg": () => ({ kind: "photo", overlay: "convert", text: "PNG", detail: "SVG" }),
  "favicon-generator": () => ({ kind: "icons", sizes: [16, 32, 48, 180] }),

  "resize-image": () => ({ kind: "photo", overlay: "resize", text: "1920 × 1200", detail: "800 × 500" }),
  "crop-image": () => ({ kind: "photo", overlay: "crop", text: "4:5" }),
  "rotate-flip": () => ({ kind: "photo", overlay: "rotate" }),
  pixelart: () => ({ kind: "photo", overlay: "pixel" }),
  "adjust-color": () => ({ kind: "photo", overlay: "adjust", filter: "saturate(1.7) contrast(1.12) brightness(1.04)" }),
  "apply-filter": () => ({ kind: "photo", overlay: "filters" }),
  "add-watermark": () => ({ kind: "photo", overlay: "watermark", text: "© wiener" }),
  "blur-region": () => ({ kind: "photo", overlay: "blur" }),
  "collage-maker": () => ({ kind: "photo", overlay: "collage" }),
  "image-splitter": () => ({ kind: "photo", overlay: "split" }),

  "remove-background": () => ({ kind: "photo", overlay: "cutout" }),
  "upscale-image": () => ({ kind: "photo", overlay: "upscale", text: "4×" }),
  "image-ocr": (say) => ({ kind: "photo", overlay: "ocr", text: say("Fatura no: 2048", "Invoice no: 2048") }),
  "smart-crop": () => ({ kind: "photo", overlay: "focus", text: "1:1" }),
  "photo-restore": () => ({ kind: "photo", overlay: "restore" }),
  "face-anonymizer": () => ({ kind: "photo", overlay: "faces" }),
  "object-detection": (say) => ({ kind: "photo", overlay: "boxes", text: say("tekne 94%", "boat 94%"), detail: say("ağaç 88%", "tree 88%") }),

  "qr-generator": async () => ({ kind: "qr", svg: await qrSvg("https://tools.wienerlabs.xyz"), caption: "tools.wienerlabs.xyz" }),
  "palette-extractor": () => ({ kind: "photo", overlay: "palette", colors: SCENE_PALETTE }),
  "color-picker": () => ({ kind: "photo", overlay: "picker", text: "#F6BF8E" }),
  "mockup-generator": () => ({ kind: "photo", overlay: "mockup", text: "wienerlabs.xyz" }),
  "og-image-generator": (say) => ({ kind: "photo", overlay: "og", text: say("Her şey tarayıcında", "Everything in your browser"), detail: "tools.wienerlabs.xyz" }),
  "ascii-art": () => ({ kind: "ascii", lines: SCENE_ASCII }),

  "exif-viewer": (say) => ({
    kind: "photo",
    overlay: "exif",
    rows: [
      [say("Kamera", "Camera"), "X-T5"],
      ["ISO", "200"],
      [say("Konum", "GPS"), "41.01, 28.97"]
    ]
  }),
  "gif-maker": (say) => ({ kind: "frames", mode: "gif", label: say("8 kare → GIF", "8 frames → GIF") }),
  "gif-extractor": (say) => ({ kind: "frames", mode: "gif", label: say("GIF → 12 kare", "GIF → 12 frames") }),

  "json-formatter": () => ({ kind: "code", lines: jsonLines({ name: "Wiener", tools: 96, local: true }) }),
  "base64-encoder": () => ({ kind: "transform", input: "Wiener Tools", output: base64("Wiener Tools"), mono: true }),
  "url-encoder": (say) => {
    const input = say("çay & simit=1", "tea & cake=1");
    return { kind: "transform", input, output: encodeURIComponent(input), mono: true };
  },
  "jwt-decoder": () => ({
    kind: "convert",
    from: "JWT",
    to: "JSON",
    input: [jwtSample()],
    output: ['"sub": "42",', '"name": "Ada",', '"iat": 1767225600']
  }),
  "hash-generator": () => ({ kind: "transform", input: "wiener", output: sha256Hex("wiener"), mono: true }),
  "uuid-generator": () => ({
    kind: "code",
    label: "UUID v4",
    lines: ["3f2b8c1e-9a4d-4c7e-b2f1-6d8e0a5c7b94", "a71c0e52-4f9b-4e08-8d3a-2c6b9f1e0d57", "0c9e7a3b-1d2f-4b6a-9e8c-5f4a3b2c1d0e"]
  }),
  "lorem-ipsum": () => ({
    kind: "transform",
    input: "3 ×",
    output: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore."
  }),
  "regex-tester": () => {
    const text = "due 2026-03 or 2026-04";
    return { kind: "regex", pattern: "/\\d{4}-\\d{2}/g", text, ranges: regexRanges("\\d{4}-\\d{2}", "g", text) };
  },
  "color-converter": () => ({ kind: "color", hex: "#6fa7dd", rows: colorRows("#6fa7dd") }),
  "diff-viewer": () => ({
    kind: "diff",
    lines: [
      { type: "same", text: "font-family: Sora;" },
      { type: "del", text: "color: #333;" },
      { type: "add", text: "color: var(--ink);" },
      { type: "same", text: "margin: 0;" }
    ]
  }),
  "token-counter": (say) => ({ kind: "stat", value: "1 248", label: say("token", "tokens"), detail: "Sonnet 5.5 · $0.0025" }),
  "llm-compare": () => ({ kind: "chips", items: [{ text: "Opus 5.5" }, { text: "gpt-6" }, { text: "gemini-3.1" }] }),
  "mcp-tester": () => ({
    kind: "code",
    label: "✓ valid",
    lines: ["{", '  "mcpServers": {', '    "files": {', '      "command": "npx",', '      "args": ["@mcp/fs", "."] } } }']
  }),
  "json-schema": () => ({
    kind: "convert",
    from: "JSON",
    to: "Schema",
    input: ['{ "id": 7, "tags": ["a"] }'],
    output: ['"id": { "type": "integer" },', '"tags": { "type": "array",', '  "items": { "type": "string" } }']
  }),
  "openapi-viewer": () => ({
    kind: "routes",
    items: [
      ["GET", "/tools"],
      ["POST", "/tools"],
      ["GET", "/tools/{slug}"],
      ["DELETE", "/tools/{slug}"]
    ]
  }),
  "csv-json": () => ({
    kind: "convert",
    from: "CSV",
    to: "JSON",
    input: ["id,name", "1,Ada", "2,Lin"],
    output: [JSON.stringify({ id: 1, name: "Ada" }), JSON.stringify({ id: 2, name: "Lin" })]
  }),
  "json-yaml": () => {
    const value = { name: "wiener", tools: 96, tags: ["pdf", "image"] };
    return {
      kind: "convert",
      from: "JSON",
      to: "YAML",
      input: [JSON.stringify(value)],
      output: yaml.dump(value, { flowLevel: -1 }).trim().split("\n")
    };
  },
  "sql-formatter": () => {
    const sql = "select id, name from tools where local = 1 order by name";
    return { kind: "convert", from: "SQL", to: "SQL", input: [sql], output: formatSql(sql, { keywordCase: "upper" }).split("\n") };
  },
  "slug-generator": (say) => {
    const input = say("Wiener Tools'a Hoş Geldin!", "Hello, World: Wiener Tools!");
    return { kind: "transform", input, output: slugify(input), mono: true };
  },
  "case-converter": () => ({ kind: "lines", before: ["user profile id"], after: ["userProfileId", "user_profile_id", "UserProfileId"] }),
  architect: () => ({ kind: "diagram", nodes: ["Web", "API", "Postgres"] }),

  "pdf-merge": () => ({ kind: "pages", op: "merge" }),
  "pdf-split": () => ({ kind: "pages", op: "split" }),
  "pdf-rotate": () => ({ kind: "pages", op: "rotate" }),
  "pdf-reorder": () => ({ kind: "pages", op: "reorder" }),
  "pdf-metadata": (say) => ({ kind: "pages", op: "meta", label: say("Başlık · Yazar", "Title · Author") }),
  "pdf-text-extract": () => ({ kind: "pages", op: "text" }),
  "pdf-page-numbers": () => ({ kind: "pages", op: "number" }),
  "pdf-watermark": (say) => ({ kind: "pages", op: "watermark", label: say("Taslak", "Draft") }),
  "pdf-sign": () => ({ kind: "pages", op: "sign" }),
  "pdf-form-fill": () => ({ kind: "pages", op: "form" }),
  "pdf-protect": () => ({ kind: "pages", op: "lock", label: "AES-256" }),
  "pdf-unlock": () => ({ kind: "pages", op: "unlock" }),
  "pdf-repair": (say) => ({ kind: "pages", op: "repair", label: say("xref onarıldı", "xref rebuilt") }),

  "gradient-generator": () => ({
    kind: "css",
    demo: "gradient",
    style: { background: "linear-gradient(135deg, #6fa7dd 0%, #f3d9b6 55%, #d7553c 100%)" },
    label: "linear-gradient(135deg, …)"
  }),
  "box-shadow": () => ({
    kind: "css",
    demo: "shadow",
    style: {
      boxShadow: "0 1px 2px rgba(16, 24, 40, 0.08), 0 12px 24px -8px rgba(16, 24, 40, 0.22), 0 30px 46px -22px rgba(95, 122, 163, 0.55)"
    },
    label: "3 layers"
  }),
  "border-radius": () => ({
    kind: "css",
    demo: "radius",
    style: { borderRadius: "62% 38% 56% 44% / 48% 60% 40% 52%" },
    label: "62% 38% 56% 44%"
  }),
  "cubic-bezier": () => ({ kind: "bezier", points: [0.2, 0.8, 0.2, 1], label: "cubic-bezier(.2, .8, .2, 1)" }),
  "contrast-checker": (say) => {
    const ratio = contrastRatio("#101828", "#f6bf8e");
    return {
      kind: "contrast",
      fg: "#101828",
      bg: "#f6bf8e",
      ratio: `${ratio.toFixed(2)}:1`,
      grade: ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "AA large",
      sample: say("Okunaklı metin", "Readable text")
    };
  },

  "video-compress": () => ({ kind: "frames", mode: "compress", label: "240 MB → 38 MB" }),
  "video-trim": () => ({ kind: "frames", mode: "trim", label: "00:12 → 00:27" }),
  "video-to-gif": () => ({ kind: "frames", mode: "gif", label: "MP4 → GIF" }),
  "extract-audio": () => ({ kind: "wave", seed: 7, from: "MP4", to: "MP3" }),
  "audio-convert": () => ({ kind: "wave", seed: 21, from: "WAV", to: "MP3" }),
  "mute-video": () => ({ kind: "frames", mode: "mute" }),
  "video-downloader": () => ({ kind: "frames", mode: "download", label: "URL → MP4" }),

  "http-request": () => ({ kind: "request", method: "GET", url: "/api/tools", status: "200 OK", body: ['{ "count": 96 }'] }),
  "curl-converter": () => ({
    kind: "convert",
    from: "cURL",
    to: "fetch",
    input: ["curl -X POST api.dev/v1 \\", "  -H 'Accept: json'"],
    output: ["await fetch('api.dev/v1', {", "  method: 'POST',", "  headers: { Accept: 'json' } })"]
  }),
  "graphql-tester": () => ({ kind: "code", label: "GraphQL", lines: ["query {", '  tool(slug: "qr") {', "    name", "    category", "  }", "}"] }),
  "websocket-tester": () => ({
    kind: "messages",
    items: [
      { dir: "out", text: "ping" },
      { dir: "in", text: "pong" },
      { dir: "out", text: '{"op":"subscribe"}' },
      { dir: "in", text: '{"ok":true}' }
    ]
  }),
  "http-status": () => ({
    kind: "chips",
    items: [
      { text: "200 OK", tone: "ok" },
      { text: "301 Moved", tone: "info" },
      { text: "404 Not Found", tone: "warn" },
      { text: "503 Unavailable", tone: "bad" }
    ]
  }),

  "totp-generator": () => ({ kind: "digits", value: "482 913", label: "30 s", ring: 0.66 }),
  "password-generator": (say) => ({
    kind: "meter",
    value: 0.94,
    label: say("Çok güçlü", "Very strong"),
    detail: "112 bit",
    sample: "vR7#qL2!mZp9@xT4",
    tone: "ok"
  }),
  "password-strength": (say) => ({
    kind: "meter",
    value: 0.28,
    label: say("Zayıf", "Weak"),
    detail: say("saniyeler içinde kırılır", "cracked in seconds"),
    sample: "summer2026",
    tone: "bad"
  }),
  "bcrypt-tool": () => ({ kind: "transform", input: "hunter2", output: "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy", mono: true }),
  "aes-gcm": (say) => ({ kind: "transform", input: say("Gizli not", "Secret note"), output: "q8F3m1ZrT0dXc2tLaWV2ZW5pYW1ZpQ7x/Ng==", mono: true }),

  "ip-cidr": (say) => {
    const block = ipv4Block("10.0.0.0/24");
    return {
      kind: "kv",
      title: "10.0.0.0/24",
      rows: [
        [say("Ağ", "Network"), block.network],
        [say("Yayın", "Broadcast"), block.broadcast],
        [say("Maske", "Mask"), block.mask],
        [say("Host", "Hosts"), String(block.hosts)]
      ]
    };
  },
  "dns-lookup": (say) => ({
    kind: "table",
    head: [say("Tür", "Type"), say("Değer", "Value")],
    rows: [
      ["A", "76.76.21.21"],
      ["AAAA", "2606:4700::6810"],
      ["MX", "10 mail.example"],
      ["TXT", "v=spf1 -all"]
    ]
  }),
  "cron-builder": (say) => ({ kind: "transform", input: "0 9 * * 1-5", output: say("Hafta içi her gün 09:00'da", "At 09:00 on weekdays"), mono: false }),
  timestamp: () => ({ kind: "transform", input: "1767225600", output: new Date(1767225600 * 1000).toISOString().replace(".000", ""), mono: true }),
  stopwatch: (say) => ({ kind: "digits", value: "01:42.37", label: say("3 tur", "3 laps"), ring: 0.7 }),
  timer: (say) => ({ kind: "digits", value: "04:12", label: say("5 dk", "5 min"), ring: 0.84 }),
  "pomodoro-timer": (say) => ({ kind: "digits", value: "25:00", label: say("Odak", "Focus"), ring: 1 }),
  "countdown-timer": (say) => {
    const now = Date.now();
    const target = Date.UTC(new Date(now).getUTCFullYear() + 1, 0, 1);
    const start = Date.UTC(new Date(now).getUTCFullYear(), 0, 1);
    return {
      kind: "digits",
      value: `${Math.ceil((target - now) / 86400000)} ${say("gün", "days")}`,
      label: String(new Date(target).getUTCFullYear()),
      ring: (now - start) / (target - start)
    };
  },
  "world-clock": (say) => ({ kind: "kv", rows: worldRows(say) }),
  metronome: () => ({ kind: "digits", value: "120", label: "BPM", ring: 0.25 }),
  "tone-generator": () => ({ kind: "wave", seed: 440, label: "440 Hz" }),
  "noise-generator": (say) => ({ kind: "wave", seed: 7, label: say("Pembe gürültü", "Pink noise") }),
  "qr-scanner": async (say) => ({
    kind: "qr",
    svg: await qrSvg("https://wienerlabs.xyz"),
    caption: say("Okundu: wienerlabs.xyz", "Read: wienerlabs.xyz")
  })
};


export function hasCorePreview(slug: string) {
  return slug in builders;
}

export async function corePreview(slug: string, locale: Locale): Promise<PreviewSpec | null> {
  const builder = builders[slug];
  if (!builder) return null;
  const say: Say = (tr, en) => (locale === "tr" ? tr : en);
  return builder(say);
}
