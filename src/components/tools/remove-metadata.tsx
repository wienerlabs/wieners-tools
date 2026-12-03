"use client";

import { useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import { Dropzone } from "@/components/dropzone";
import { stripMetadata } from "@/lib/strip-metadata";
import { downloadBlob } from "@/lib/tools/utils";

type Row = { name: string; blob?: Blob; removed: Array<{ kind: string; bytes: number }>; before: number; error?: boolean };

const MIME = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export default function RemoveMetadataTool({ locale, tool, i18n }: { locale: Locale; tool: ToolDefinition; i18n: ToolI18n }) {
  const opt = i18n.options ?? {};
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const size = (bytes: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(bytes / 1024) + " KB";

  const process = async (next: File[]) => {
    setFiles(next);
    const results: Row[] = [];
    for (const file of next) {
      try {
        const stripped = stripMetadata(new Uint8Array(await file.arrayBuffer()));
        results.push({
          name: file.name,
          blob: new Blob([stripped.bytes.slice().buffer], { type: MIME[stripped.format] }),
          removed: stripped.removed,
          before: file.size
        });
      } catch {
        results.push({ name: file.name, removed: [], before: file.size, error: true });
      }
    }
    setRows(results);
  };

  return (
    <div className="ws-widget">
      <Dropzone locale={locale} accept={tool.accept} multiple files={files} onChange={process} />
      {rows.length > 0 ? (
        <ul className="ws-color-formats ws-strip-results">
          {rows.map((row) => (
            <li key={row.name}>
              <span className="ws-color-label">{row.name}</span>
              <span className="ws-strip-detail">
                {row.error
                  ? opt.unsupported ?? "Only JPEG, PNG and WebP can be cleaned without re-encoding."
                  : row.removed.length
                    ? `${opt.removed ?? "Removed"}: ${row.removed.map((item) => `${item.kind} (${size(item.bytes)})`).join(", ")}`
                    : opt.clean ?? "No metadata found."}
                {row.blob ? ` ${String.fromCharCode(183)} ${size(row.before)} ${String.fromCharCode(8594)} ${size(row.blob.size)}` : ""}
              </span>
              {row.blob ? (
                <button type="button" className="ws-icon-button" onClick={() => row.blob && downloadBlob(row.blob, row.name.replace(/(\.[^.]+)?$/, "-clean$1"))}>
                  <Download size={14} aria-hidden="true" />
                  <span>{opt.download ?? "Download"}</span>
                </button>
              ) : (
                <span />
              )}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="ws-widget-hint">
        <ShieldCheck size={14} aria-hidden="true" /> {opt.note ?? "Pixels are copied byte for byte, so quality never drops. Orientation is kept so photos do not turn sideways."}
      </p>
    </div>
  );
}
