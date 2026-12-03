"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ClipboardPaste, FileUp, ShieldCheck, X } from "lucide-react";
import type { DropKind } from "@/lib/content";
import { TEXT_FILE_KINDS, TEXT_ROUTES, fileKind, textKind } from "@/lib/detect";
import { handOffFiles, handOffText, matchesAccept } from "@/lib/handoff";

export type DropTool = { slug: string; name: string; short: string; accept: string };

type DropLabels = {
  title: string;
  text: string;
  choose: string;
  paste: string;
  privacy: string;
  found: string;
  textFound: string;
  none: string;
  clear: string;
  pasteFailed: string;
  kinds: Record<DropKind, string>;
};

type Result =
  | { mode: "files"; files: File[]; kind: DropKind; tools: DropTool[] }
  | { mode: "text"; text: string; kind: DropKind; tools: DropTool[] };

const SHOWN_KINDS: DropKind[] = ["image", "pdf", "video", "audio", "svg", "json", "csv", "text"];
const MAX_TEXT_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function UniversalDrop({ locale, labels, tools }: { locale: string; labels: DropLabels; tools: DropTool[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const bySlug = useMemo(() => new Map(tools.map((tool) => [tool.slug, tool])), [tools]);
  const fileTools = useMemo(() => tools.filter((tool) => tool.accept && tool.accept !== "text/plain"), [tools]);

  const routeText = (text: string): Result => {
    const kind = textKind(text);
    const slugs = TEXT_ROUTES[kind] ?? TEXT_ROUTES.text ?? [];
    return { mode: "text", text, kind, tools: slugs.map((slug) => bySlug.get(slug)).filter((tool): tool is DropTool => Boolean(tool)) };
  };

  const takeFiles = async (files: File[]) => {
    setNotice(null);
    if (files.length === 0) return;
    const kind = fileKind(files[0]);
    if (TEXT_FILE_KINDS.includes(kind) && files.length === 1 && files[0].size <= MAX_TEXT_BYTES) {
      const routed = routeText(await files[0].text());
      setResult({ ...routed, kind: routed.kind === "text" ? kind : routed.kind });
      return;
    }
    setResult({ mode: "files", files, kind, tools: fileTools.filter((tool) => files.every((file) => matchesAccept(file, tool.accept))) });
  };

  const takeText = (text: string) => {
    setNotice(null);
    if (text.trim()) setResult(routeText(text));
  };

  const readClipboard = async () => {
    try {
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const type = item.types.find((entry) => entry.startsWith("image/"));
        if (type) files.push(new File([await item.getType(type)], `clipboard.${type.split("/")[1]}`, { type }));
      }
      if (files.length > 0) return takeFiles(files);
      takeText(await navigator.clipboard.readText());
    } catch {
      setNotice(labels.pasteFailed);
    }
  };

  const latest = useRef({ takeFiles, takeText });
  useEffect(() => {
    latest.current = { takeFiles, takeText };
  });

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTyping(event.target) || !event.clipboardData) return;
      const files = Array.from(event.clipboardData.files);
      if (files.length > 0) {
        event.preventDefault();
        void latest.current.takeFiles(files);
        return;
      }
      const text = event.clipboardData.getData("text/plain");
      if (text.trim()) {
        event.preventDefault();
        latest.current.takeText(text);
      }
    };
    const onWindowDragOver = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    };
    const onWindowDrop = (event: DragEvent) => {
      if (!event.dataTransfer?.files.length) return;
      event.preventDefault();
      setDragging(false);
      void latest.current.takeFiles(Array.from(event.dataTransfer.files));
    };
    window.addEventListener("paste", onPaste);
    window.addEventListener("dragover", onWindowDragOver);
    window.addEventListener("drop", onWindowDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", onWindowDragOver);
      window.removeEventListener("drop", onWindowDrop);
    };
  }, []);

  const open = (tool: DropTool) => {
    if (!result) return;
    if (result.mode === "files") handOffFiles(result.files);
    else handOffText(result.text);
    router.push(`/${locale}/tools/${tool.slug}/`);
  };

  const summary = result
    ? result.mode === "files"
      ? `${result.files.length > 1 ? `${result.files.length} × ` : ""}${result.files[0].name} · ${formatBytes(result.files.reduce((sum, file) => sum + file.size, 0))}`
      : `${result.text.trim().slice(0, 48)}${result.text.trim().length > 48 ? "…" : ""}`
    : "";

  return (
    <section className="ws-drop" aria-label={labels.title}>
      <div
        className={`ws-drop-card ${dragging ? "is-dragging" : ""}`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
        }}
      >
        <span className="ws-drop-icon" aria-hidden="true">
          <FileUp size={22} strokeWidth={1.6} />
        </span>
        <div className="ws-drop-copy">
          <h2>{labels.title}</h2>
          <p>{labels.text}</p>
          <ul className="ws-drop-kinds" aria-hidden="true">
            {SHOWN_KINDS.map((kind) => (
              <li key={kind}>{labels.kinds[kind]}</li>
            ))}
          </ul>
        </div>
        <div className="ws-drop-actions">
          <button type="button" className="ws-button ws-button-primary" onClick={() => inputRef.current?.click()}>
            {labels.choose}
          </button>
          <button type="button" className="ws-button ws-button-ghost" onClick={readClipboard}>
            <ClipboardPaste size={15} aria-hidden="true" />
            {labels.paste}
            <kbd>⌘V</kbd>
          </button>
          <p className="ws-drop-privacy">
            <ShieldCheck size={13} aria-hidden="true" />
            {labels.privacy}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            void takeFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>

      {notice ? (
        <p className="ws-notice" data-tone="warn">
          {notice}
        </p>
      ) : null}

      {result ? (
        <div className="ws-drop-result" aria-live="polite">
          <header>
            <span className="ws-drop-kind">{labels.kinds[result.kind]}</span>
            <span className="ws-drop-summary">{summary}</span>
            <button type="button" className="ws-drop-clear" onClick={() => setResult(null)}>
              <X size={14} aria-hidden="true" />
              {labels.clear}
            </button>
          </header>
          {result.tools.length > 0 ? (
            <>
              <p className="ws-drop-count">
                {(result.mode === "files" ? labels.found : labels.textFound).replace("{count}", String(result.tools.length))}
              </p>
              <ul className="ws-drop-tools">
                {result.tools.map((tool) => (
                  <li key={tool.slug}>
                    <button type="button" onClick={() => open(tool)}>
                      <strong>{tool.name}</strong>
                      <span>{tool.short}</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="ws-drop-count">{labels.none}</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
