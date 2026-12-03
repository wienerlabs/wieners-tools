"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Locale } from "@/lib/i18n";
import type { EngineId, ToolDefinition, ToolI18n } from "@/lib/tools/types";

type ToolComponentProps = {
  locale: Locale;
  tool: ToolDefinition;
  i18n: ToolI18n;
};

const Loader = () => <div className="ws-tool-loading">…</div>;

export const TOOL_COMPONENTS: Record<string, ComponentType<ToolComponentProps>> = {
  // Compression
  "compress-image": dynamic(() => import("./compress-image"), { ssr: false, loading: Loader }),
  "optimize-svg": dynamic(() => import("./optimize-svg"), { ssr: false, loading: Loader }),
  "compress-pdf": dynamic(() => import("./compress-pdf"), { ssr: false, loading: Loader }),

  // Conversion
  "convert-format": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "heic-to-jpg": dynamic(() => import("./heic-to-jpg"), { ssr: false, loading: Loader }),
  "image-to-pdf": dynamic(() => import("./image-to-pdf"), { ssr: false, loading: Loader }),
  "pdf-to-image": dynamic(() => import("./pdf-to-image"), { ssr: false, loading: Loader }),
  "svg-to-png": dynamic(() => import("./svg-to-png"), { ssr: false, loading: Loader }),
  "png-to-svg": dynamic(() => import("./png-to-svg"), { ssr: false, loading: Loader }),
  "favicon-generator": dynamic(() => import("./favicon-generator"), { ssr: false, loading: Loader }),

  // Editing
  "resize-image": dynamic(() => import("./resize-image"), { ssr: false, loading: Loader }),
  "crop-image": dynamic(() => import("./crop-image"), { ssr: false, loading: Loader }),
  "rotate-flip": dynamic(() => import("./rotate-flip"), { ssr: false, loading: Loader }),
  pixelart: dynamic(() => import("./pixelart"), { ssr: false, loading: Loader }),
  "adjust-color": dynamic(() => import("./adjust-color"), { ssr: false, loading: Loader }),
  "apply-filter": dynamic(() => import("./apply-filter"), { ssr: false, loading: Loader }),
  "add-watermark": dynamic(() => import("./add-watermark"), { ssr: false, loading: Loader }),
  "blur-region": dynamic(() => import("./blur-region"), { ssr: false, loading: Loader }),
  "collage-maker": dynamic(() => import("./collage-maker"), { ssr: false, loading: Loader }),
  "image-splitter": dynamic(() => import("./image-splitter"), { ssr: false, loading: Loader }),

  // AI
  "remove-background": dynamic(() => import("./remove-background"), { ssr: false, loading: Loader }),
  "upscale-image": dynamic(() => import("./upscale-image"), { ssr: false, loading: Loader }),
  "image-ocr": dynamic(() => import("./image-ocr"), { ssr: false, loading: Loader }),

  // Generation
  "qr-generator": dynamic(() => import("./qr-generator"), { ssr: false, loading: Loader }),
  "palette-extractor": dynamic(() => import("./palette-extractor"), { ssr: false, loading: Loader }),
  "color-picker": dynamic(() => import("./color-picker"), { ssr: false, loading: Loader }),
  "mockup-generator": dynamic(() => import("./mockup-generator"), { ssr: false, loading: Loader }),
  "og-image-generator": dynamic(() => import("./og-image-generator"), { ssr: false, loading: Loader }),
  "ascii-art": dynamic(() => import("./ascii-art"), { ssr: false, loading: Loader }),

  // Metadata & Animation
  "exif-viewer": dynamic(() => import("./exif-viewer"), { ssr: false, loading: Loader }),
  "gif-maker": dynamic(() => import("./gif-maker"), { ssr: false, loading: Loader }),
  "gif-extractor": dynamic(() => import("./gif-extractor"), { ssr: false, loading: Loader }),

  // Developer
  "json-formatter": dynamic(() => import("./json-formatter"), { ssr: false, loading: Loader }),
  "base64-encoder": dynamic(() => import("./base64-encoder"), { ssr: false, loading: Loader }),
  "url-encoder": dynamic(() => import("./url-encoder"), { ssr: false, loading: Loader }),
  "jwt-decoder": dynamic(() => import("./jwt-decoder"), { ssr: false, loading: Loader }),
  "hash-generator": dynamic(() => import("./hash-generator"), { ssr: false, loading: Loader }),
  "uuid-generator": dynamic(() => import("./uuid-generator"), { ssr: false, loading: Loader }),
  "lorem-ipsum": dynamic(() => import("./lorem-ipsum"), { ssr: false, loading: Loader }),
  "regex-tester": dynamic(() => import("./regex-tester"), { ssr: false, loading: Loader }),
  "color-converter": dynamic(() => import("./color-converter"), { ssr: false, loading: Loader }),
  "diff-viewer": dynamic(() => import("./diff-viewer"), { ssr: false, loading: Loader }),

  // PDF
  "pdf-merge": dynamic(() => import("./pdf-merge"), { ssr: false, loading: Loader }),
  "pdf-split": dynamic(() => import("./pdf-split"), { ssr: false, loading: Loader }),
  "pdf-rotate": dynamic(() => import("./pdf-rotate"), { ssr: false, loading: Loader }),
  "pdf-reorder": dynamic(() => import("./pdf-reorder"), { ssr: false, loading: Loader }),
  "pdf-metadata": dynamic(() => import("./pdf-metadata"), { ssr: false, loading: Loader }),
  "pdf-text-extract": dynamic(() => import("./pdf-text-extract"), { ssr: false, loading: Loader }),
  "pdf-page-numbers": dynamic(() => import("./pdf-page-numbers"), { ssr: false, loading: Loader }),
  "pdf-watermark": dynamic(() => import("./pdf-watermark"), { ssr: false, loading: Loader }),
  "pdf-sign": dynamic(() => import("./pdf-sign"), { ssr: false, loading: Loader }),
  "pdf-form-fill": dynamic(() => import("./pdf-form-fill"), { ssr: false, loading: Loader }),
  "pdf-protect": dynamic(() => import("./pdf-protect"), { ssr: false, loading: Loader }),
  "pdf-unlock": dynamic(() => import("./pdf-unlock"), { ssr: false, loading: Loader }),
  "pdf-repair": dynamic(() => import("./pdf-repair"), { ssr: false, loading: Loader }),

  // Design
  "gradient-generator": dynamic(() => import("./gradient-generator"), { ssr: false, loading: Loader }),
  "box-shadow": dynamic(() => import("./box-shadow"), { ssr: false, loading: Loader }),
  "border-radius": dynamic(() => import("./border-radius"), { ssr: false, loading: Loader }),
  "cubic-bezier": dynamic(() => import("./cubic-bezier"), { ssr: false, loading: Loader }),
  "contrast-checker": dynamic(() => import("./contrast-checker"), { ssr: false, loading: Loader }),

  // Media (video + audio via ffmpeg.wasm)
  "video-compress": dynamic(() => import("./video-compress"), { ssr: false, loading: Loader }),
  "video-trim": dynamic(() => import("./video-trim"), { ssr: false, loading: Loader }),
  "video-to-gif": dynamic(() => import("./video-to-gif"), { ssr: false, loading: Loader }),
  "extract-audio": dynamic(() => import("./extract-audio"), { ssr: false, loading: Loader }),
  "audio-convert": dynamic(() => import("./audio-convert"), { ssr: false, loading: Loader }),
  "mute-video": dynamic(() => import("./mute-video"), { ssr: false, loading: Loader }),

  // AI extension
  "smart-crop": dynamic(() => import("./smart-crop"), { ssr: false, loading: Loader }),
  "photo-restore": dynamic(() => import("./photo-restore"), { ssr: false, loading: Loader }),
  "face-anonymizer": dynamic(() => import("./face-anonymizer"), { ssr: false, loading: Loader }),
  "object-detection": dynamic(() => import("./object-detection"), { ssr: false, loading: Loader }),

  // API & HTTP
  "http-request": dynamic(() => import("./http-request"), { ssr: false, loading: Loader }),
  "curl-converter": dynamic(() => import("./curl-converter"), { ssr: false, loading: Loader }),
  "graphql-tester": dynamic(() => import("./graphql-tester"), { ssr: false, loading: Loader }),
  "websocket-tester": dynamic(() => import("./websocket-tester"), { ssr: false, loading: Loader }),
  "http-status": dynamic(() => import("./http-status"), { ssr: false, loading: Loader }),

  // Security
  "totp-generator": dynamic(() => import("./totp-generator"), { ssr: false, loading: Loader }),
  "password-generator": dynamic(() => import("./password-generator"), { ssr: false, loading: Loader }),
  "password-strength": dynamic(() => import("./password-strength"), { ssr: false, loading: Loader }),
  "bcrypt-tool": dynamic(() => import("./bcrypt-tool"), { ssr: false, loading: Loader }),
  "aes-gcm": dynamic(() => import("./aes-gcm"), { ssr: false, loading: Loader }),

  // Developer (data conversion expansion)
  "csv-json": dynamic(() => import("./csv-json"), { ssr: false, loading: Loader }),
  "json-yaml": dynamic(() => import("./json-yaml"), { ssr: false, loading: Loader }),
  "sql-formatter": dynamic(() => import("./sql-formatter"), { ssr: false, loading: Loader }),
  "slug-generator": dynamic(() => import("./slug-generator"), { ssr: false, loading: Loader }),
  "case-converter": dynamic(() => import("./case-converter"), { ssr: false, loading: Loader }),

  // Network & sysadmin
  "ip-cidr": dynamic(() => import("./ip-cidr"), { ssr: false, loading: Loader }),
  "dns-lookup": dynamic(() => import("./dns-lookup"), { ssr: false, loading: Loader }),
  "cron-builder": dynamic(() => import("./cron-builder"), { ssr: false, loading: Loader }),
  "timestamp": dynamic(() => import("./timestamp"), { ssr: false, loading: Loader }),

  // AI mini-tools
  "token-counter": dynamic(() => import("./token-counter"), { ssr: false, loading: Loader }),
  "mcp-tester": dynamic(() => import("./mcp-tester"), { ssr: false, loading: Loader }),
  "json-schema": dynamic(() => import("./json-schema"), { ssr: false, loading: Loader }),
  "openapi-viewer": dynamic(() => import("./openapi-viewer"), { ssr: false, loading: Loader }),

  // Architect — AI-powered Mermaid diagram generator (calls Claude Haiku via architect-api proxy)
  architect: dynamic(() => import("./architect"), { ssr: false, loading: Loader }),

  stopwatch: dynamic(() => import("./stopwatch"), { ssr: false, loading: Loader }),
  timer: dynamic(() => import("./timer"), { ssr: false, loading: Loader }),
  "pomodoro-timer": dynamic(() => import("./pomodoro-timer"), { ssr: false, loading: Loader }),
  "countdown-timer": dynamic(() => import("./countdown-timer"), { ssr: false, loading: Loader }),
  "world-clock": dynamic(() => import("./world-clock"), { ssr: false, loading: Loader }),
  metronome: dynamic(() => import("./metronome"), { ssr: false, loading: Loader }),
  "tone-generator": dynamic(() => import("./tone-generator"), { ssr: false, loading: Loader }),
  "noise-generator": dynamic(() => import("./noise-generator"), { ssr: false, loading: Loader }),
  "qr-scanner": dynamic(() => import("./qr-scanner"), { ssr: false, loading: Loader }),
  "jpg-to-png": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "png-to-jpg": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "jpg-to-webp": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "png-to-webp": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "webp-to-jpg": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "webp-to-png": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "avif-to-jpg": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "avif-to-png": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "bmp-to-png": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "gif-to-png": dynamic(() => import("./convert-format"), { ssr: false, loading: Loader }),
  "remove-metadata": dynamic(() => import("./remove-metadata"), { ssr: false, loading: Loader }),

  // Video Downloader — landing page for the wiener-dl-mac native app
  "video-downloader": dynamic(() => import("./video-downloader"), { ssr: false, loading: Loader })
  // llm-compare — status:soon, workbench placeholder
};

const ENGINE_COMPONENTS: Record<EngineId, ComponentType<ToolComponentProps>> = {
  text: dynamic(() => import("./engines/text"), { ssr: false, loading: Loader }),
  markdown: dynamic(() => import("./engines/markdown"), { ssr: false, loading: Loader }),
  calc: dynamic(() => import("./engines/calc"), { ssr: false, loading: Loader }),
  generate: dynamic(() => import("./engines/generate"), { ssr: false, loading: Loader }),
  image: dynamic(() => import("./engines/image"), { ssr: false, loading: Loader }),
  dev: dynamic(() => import("./engines/dev"), { ssr: false, loading: Loader })
};

export function getToolComponent(slug: string, engine?: EngineId): ComponentType<ToolComponentProps> | null {
  return TOOL_COMPONENTS[slug] ?? (engine ? ENGINE_COMPONENTS[engine] : null);
}
