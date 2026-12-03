"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import type { Options, Pixels } from "@/lib/tools/packs/types";
import { IMAGE_SPECS } from "@/lib/tools/packs/image";
import { defaultOptions } from "@/lib/tools/packs/runtime";
import { content } from "@/lib/content";
import { Dropzone } from "@/components/dropzone";
import { FieldRow, OptionsPanel, Select, Slider } from "@/components/options-panel";
import { downloadBlob } from "@/lib/tools/utils";
import { OptionControl, labeler } from "./text-engine-view";

const MAX_SIDE = 4096;
type Format = "png" | "jpeg" | "webp";
type Source = { pixels: Pixels; url: string; name: string };

const secureRandom = () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

async function decode(file: File): Promise<Source> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("canvas");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const data = context.getImageData(0, 0, width, height);
  return { pixels: { data: data.data, width, height }, url: URL.createObjectURL(file), name: file.name.replace(/\.[^.]+$/, "") };
}

function toCanvas(pixels: Pixels) {
  const canvas = document.createElement("canvas");
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width, pixels.height), 0, 0);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, format: Format, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    if (format === "jpeg") {
      const flat = document.createElement("canvas");
      flat.width = canvas.width;
      flat.height = canvas.height;
      const context = flat.getContext("2d");
      if (!context) return reject(new Error("canvas"));
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, flat.width, flat.height);
      context.drawImage(canvas, 0, 0);
      flat.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/jpeg", quality);
      return;
    }
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), `image/${format}`, quality);
  });
}

export default function ImageEngine({ locale, tool, i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const spec = IMAGE_SPECS.find((item) => item.slug === tool.slug) ?? IMAGE_SPECS[0];
  const ui = content[locale].engine;
  const label = useMemo(() => labeler(i18n), [i18n]);
  const [files, setFiles] = useState<File[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [options, setOptions] = useState<Options>(() => defaultOptions(spec, locale));
  const [preview, setPreview] = useState<{ url: string; width: number; height: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [split, setSplit] = useState(50);
  const [format, setFormat] = useState<Format>(spec.alpha ? "png" : "jpeg");
  const [quality, setQuality] = useState(0.92);
  const output = useRef<HTMLCanvasElement | null>(null);

  const load = async (next: File[]) => {
    setFiles(next);
    setError("");
    if (!next[0]) {
      setSource(null);
      setPreview(null);
      return;
    }
    try {
      setSource(await decode(next[0]));
    } catch {
      setError(ui.error);
    }
  };

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    let made = "";
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        const result = spec.apply(
          { data: new Uint8ClampedArray(source.pixels.data), width: source.pixels.width, height: source.pixels.height },
          options,
          { locale, random: secureRandom, label }
        );
        const canvas = toCanvas(result);
        const blob = await toBlob(canvas, "png", 1);
        if (cancelled) return;
        output.current = canvas;
        made = URL.createObjectURL(blob);
        setPreview({ url: made, width: result.width, height: result.height });
      } catch {
        if (!cancelled) setError(ui.error);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (made) URL.revokeObjectURL(made);
    };
  }, [source, options, spec, locale, label, ui.error]);

  const download = async () => {
    if (!output.current || !source) return;
    const blob = await toBlob(output.current, format, quality);
    downloadBlob(blob, `${source.name}-${spec.slug}.${format === "jpeg" ? "jpg" : format}`);
  };

  const sameSize = preview && source && preview.width === source.pixels.width && preview.height === source.pixels.height && !spec.alpha;

  return (
    <div className="ws-widget ws-image-engine">
      <Dropzone locale={locale} accept="image/*" files={files} onChange={load} />
      {spec.options?.length ? (
        <OptionsPanel title={ui.options}>
          {spec.options.map((option) => (
            <OptionControl
              key={option.id}
              option={option}
              value={options[option.id]}
              onChange={(value) => setOptions((current) => ({ ...current, [option.id]: value }))}
              label={label}
              ui={ui}
            />
          ))}
        </OptionsPanel>
      ) : null}
      {error ? <p className="ws-text-io-error">{error}</p> : null}
      {source && preview ? (
        <>
          <div className={`ws-compare${sameSize ? "" : " is-single"}${busy ? " is-busy" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.url} alt={ui.after} width={preview.width} height={preview.height} />
            {sameSize ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={source.url} alt={ui.before} className="ws-compare-before" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
                <span className="ws-compare-line" style={{ left: `${split}%` }} aria-hidden="true" />
                <span className="ws-compare-tag is-before">{ui.before}</span>
                <span className="ws-compare-tag is-after">{ui.after}</span>
              </>
            ) : null}
          </div>
          {sameSize ? (
            <input
              type="range"
              className="ws-compare-range"
              min={0}
              max={100}
              value={split}
              onChange={(event) => setSplit(Number(event.target.value))}
              aria-label={`${ui.before} / ${ui.after}`}
            />
          ) : null}
          <OptionsPanel>
            <FieldRow label={ui.imageFormat}>
              <Select<Format>
                value={format}
                options={[
                  { value: "png", label: "PNG" },
                  { value: "jpeg", label: "JPG" },
                  { value: "webp", label: "WebP" }
                ]}
                onChange={setFormat}
              />
            </FieldRow>
            {format !== "png" ? (
              <FieldRow label={ui.quality}>
                <Slider value={quality} min={0.5} max={1} step={0.01} onChange={setQuality} format={(value) => `${Math.round(value * 100)}%`} />
              </FieldRow>
            ) : null}
          </OptionsPanel>
          <div className="ws-actions">
            <button type="button" className="ws-button ws-button-primary" onClick={download} disabled={busy}>
              <Download size={16} aria-hidden="true" />
              {busy ? ui.processing : ui.download}
            </button>
            <span className="ws-widget-hint">
              {preview.width} {String.fromCharCode(215)} {preview.height}
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
