"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Check, Copy, ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { Dropzone } from "@/components/dropzone";

type Found = { text: string; format: string };
type Reader = typeof import("zxing-wasm/reader");

const WASM_URL = "/vendor/zxing/zxing_reader.wasm";
let pending: Promise<Reader> | null = null;

function loadReader() {
  pending ??= import("zxing-wasm/reader").then((reader) => {
    reader.prepareZXingModule({
      overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? WASM_URL : prefix + path) },
      fireImmediately: false
    });
    return reader;
  });
  return pending;
}

async function decode(input: Blob | ImageData): Promise<Found[]> {
  const reader = await loadReader();
  const results = await reader.readBarcodes(input, { tryHarder: true, maxNumberOfSymbols: 8 });
  return results.filter((result) => result.isValid).map((result) => ({ text: result.text, format: result.format }));
}

const isLink = (text: string) => /^https?:\/\/\S+$/i.test(text.trim());

function ResultRow({ found, labels }: { found: Found; labels: Record<string, string> }) {
  const [copied, setCopied] = useState(false);
  return (
    <li>
      <span className="ws-color-label">{found.format}</span>
      <code className="ws-mono" dir="auto">
        {found.text}
      </code>
      <span className="ws-text-io-actions">
        {isLink(found.text) ? (
          <a className="ws-icon-button" href={found.text.trim()} target="_blank" rel="noopener noreferrer nofollow">
            <ExternalLink size={14} aria-hidden="true" />
            <span>{labels.open ?? "Open"}</span>
          </a>
        ) : null}
        <button
          type="button"
          className="ws-icon-button"
          onClick={async () => {
            await navigator.clipboard?.writeText(found.text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1200);
          }}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{labels.copy ?? "Copy"}</span>
        </button>
      </span>
    </li>
  );
}

export default function QrScannerTool({ locale, i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const labels = i18n.options ?? {};
  const [files, setFiles] = useState<File[]>([]);
  const [found, setFound] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  const scanFiles = async (next: File[]) => {
    setFiles(next);
    setError("");
    if (next.length === 0) {
      setFound(null);
      return;
    }
    setBusy(true);
    try {
      setFound(await decode(next[0]));
    } catch {
      setError(labels.failed ?? "This image could not be read.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const scan = async () => {
      const element = video.current;
      if (stopped || !element || element.readyState < 2) {
        timer = window.setTimeout(scan, 300);
        return;
      }
      canvas.width = element.videoWidth;
      canvas.height = element.videoHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context?.drawImage(element, 0, 0);
      const frame = context?.getImageData(0, 0, canvas.width, canvas.height);
      const results = frame ? await decode(frame).catch(() => []) : [];
      if (stopped) return;
      if (results.length) {
        setFound(results);
        setCamera(false);
        return;
      }
      timer = window.setTimeout(scan, 300);
    };
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((media) => {
        if (stopped) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          void video.current.play();
        }
        void loadReader();
        scan();
      })
      .catch(() => {
        setError(labels.noCamera ?? "The camera could not be opened. Allow camera access or choose an image instead.");
        setCamera(false);
      });
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [camera, labels.noCamera]);

  return (
    <div className="ws-widget ws-scanner">
      <Dropzone locale={locale} accept="image/*" files={files} onChange={scanFiles} />
      <div className="ws-actions">
        <button
          type="button"
          className="ws-button ws-button-ghost"
          onClick={() => {
            setError("");
            setCamera((value) => !value);
          }}
        >
          {camera ? <CameraOff size={16} aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
          {camera ? labels.stopCamera ?? "Stop camera" : labels.useCamera ?? "Scan with camera"}
        </button>
      </div>
      {camera ? <video ref={video} className="ws-scanner-video" muted playsInline /> : null}
      {busy ? <p className="ws-widget-hint">{labels.reading ?? "Reading..."}</p> : null}
      {error ? <p className="ws-text-io-error">{error}</p> : null}
      {found && !busy ? (
        found.length ? (
          <ul className="ws-color-formats ws-scanner-results">
            {found.map((item, index) => (
              <ResultRow key={`${item.text}-${index}`} found={item} labels={labels} />
            ))}
          </ul>
        ) : (
          <p className="ws-widget-hint">{labels.none ?? "No QR code or barcode was found in this image."}</p>
        )
      ) : null}
      <p className="ws-widget-hint">{labels.privacy ?? "Images and camera frames are read on your device and never uploaded."}</p>
    </div>
  );
}
