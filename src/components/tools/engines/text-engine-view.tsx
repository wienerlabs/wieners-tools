"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Check, Copy, Download, Eraser, FileUp, RotateCcw, Shuffle } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { ToolDefinition, ToolI18n } from "@/lib/tools/types";
import type { OptionValue, Options, PackOption, TextResult, TextSpec } from "@/lib/tools/packs/types";
import { defaultOptions, localize, normalizeResult, resultText } from "@/lib/tools/packs/runtime";
import { content } from "@/lib/content";
import { ColorInput, FieldRow, NumberInput, OptionsPanel, Select, TextInput, Toggle } from "@/components/options-panel";
import { useTextHandoff } from "@/lib/handoff";
import { downloadBlob } from "@/lib/tools/utils";
import { barcodeSvg } from "@/lib/tools/packs/barcode-svg";

export type EngineProps = { locale: Locale; tool: ToolDefinition; i18n: ToolI18n };

export type EngineUi = (typeof content)[Locale]["engine"];
export type Label = (key: string, fallback?: string) => string;

const secureRandom = () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

async function svgToPng(svg: string, scale: number) {
  const image = new Image();
  image.src = svgUrl(svg);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png"))), "image/png"));
}

function ImageResult({ svg, name, ui, scale, alt }: { svg: string; name: string; ui: EngineUi; scale: number; alt: string }) {
  if (!svg) return <p className="ws-text-io-note">{ui.empty}</p>;
  return (
    <div className="ws-engine-image">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={svgUrl(svg)} alt={alt} />
      <div className="ws-text-io-actions">
        <button type="button" className="ws-icon-button" onClick={() => downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${name}.svg`)}>
          <Download size={14} aria-hidden="true" />
          <span>SVG</span>
        </button>
        <button type="button" className="ws-icon-button" onClick={async () => downloadBlob(await svgToPng(svg, scale), `${name}.png`)}>
          <Download size={14} aria-hidden="true" />
          <span>PNG</span>
        </button>
      </div>
    </div>
  );
}

function QrResult({ data, ui }: { data: string; ui: EngineUi }) {
  const [svg, setSvg] = useState({ data: "", markup: "" });
  useEffect(() => {
    let alive = true;
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toString(data, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#101828ff", light: "#ffffffff" } })
      )
      .then((markup) => {
        if (alive) setSvg({ data, markup: markup.replace(/<svg /, '<svg width="512" height="512" ') });
      });
    return () => {
      alive = false;
    };
  }, [data]);
  return <ImageResult svg={svg.data === data ? svg.markup : ""} name="qr-code" ui={ui} scale={2} alt={data} />;
}

const OPEN_ACCEPT = ".txt,.md,.markdown,.html,.htm,.csv,.json,.xml,.yaml,.yml,.log,text/*";

export function labeler(i18n: ToolI18n): Label {
  return (key, fallback) => i18n.options?.[key] ?? fallback ?? key;
}

export function OptionControl({
  option,
  value,
  onChange,
  label,
  ui
}: {
  option: PackOption;
  value: OptionValue;
  onChange: (value: OptionValue) => void;
  label: Label;
  ui: EngineUi;
}) {
  const title = label(option.id);
  switch (option.type) {
    case "select":
      return (
        <FieldRow label={title}>
          <Select
            value={String(value)}
            options={option.choices.map((choice) => ({ value: choice, label: label(`${option.id}:${choice}`, choice) }))}
            onChange={onChange}
          />
        </FieldRow>
      );
    case "toggle":
      return (
        <FieldRow label={title}>
          <Toggle value={Boolean(value)} onChange={onChange} label={value ? ui.on : ui.off} />
        </FieldRow>
      );
    case "number":
      return (
        <FieldRow label={title}>
          <NumberInput value={Number(value)} min={option.min} max={option.max} step={option.step ?? 1} onChange={onChange} />
        </FieldRow>
      );
    case "text":
      return (
        <FieldRow label={title}>
          <TextInput value={String(value)} onChange={onChange} />
        </FieldRow>
      );
    case "color":
      return (
        <FieldRow label={title}>
          <ColorInput value={String(value)} onChange={onChange} />
        </FieldRow>
      );
    case "date":
    case "time":
      return (
        <FieldRow label={title}>
          <input className="ws-text-input" type={option.type} value={String(value)} onChange={(event) => onChange(event.target.value)} />
        </FieldRow>
      );
  }
}

function DataTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="ws-engine-table-wrap">
      <table className="ws-engine-table">
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell}>{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CopyButton({ text, ui, compact = false }: { text: string; ui: EngineUi; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard?.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button type="button" className="ws-icon-button" onClick={copy} disabled={!text} aria-label={compact ? ui.copy : undefined}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {compact ? null : <span>{copied ? ui.copied : ui.copy}</span>}
    </button>
  );
}

function ResultBody({
  result,
  spec,
  label,
  ui,
  renderHtml
}: {
  result: TextResult;
  spec: TextSpec;
  label: Label;
  ui: EngineUi;
  renderHtml?: (html: string) => string;
}) {
  switch (result.kind) {
    case "text":
      return (
        <>
          <textarea
            dir="auto"
            className={`ws-textarea${spec.mono ? " ws-textarea-mono" : ""}`}
            value={result.text}
            readOnly
            rows={12}
            spellCheck={false}
            placeholder={ui.empty}
            aria-label={ui.output}
          />
          {result.meta?.length ? (
            <ul className="ws-engine-meta">
              {result.meta.map(([key, value]) => (
                <li key={key}>
                  <span>{label(key)}</span>
                  <strong>{value}</strong>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      );
    case "variants":
      return (
        <ul className="ws-color-formats ws-engine-variants">
          {result.rows.map(([key, value]) => (
            <li key={key}>
              <span className="ws-color-label">{label(key)}</span>
              <span className="ws-engine-variant" dir="auto">{value || ui.empty}</span>
              <CopyButton text={value} ui={ui} compact />
            </li>
          ))}
        </ul>
      );
    case "stats":
      return (
        <>
          <dl className={`ws-engine-stats${spec.input === false ? " is-calc" : ""}`}>
            {result.metrics.map(([key, value]) => (
              <div key={key}>
                <dt>{label(key)}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {result.rows?.length ? (
            <table className="ws-engine-table">
              {result.rowsHead ? (
                <thead>
                  <tr>
                    <th>{label(result.rowsHead[0])}</th>
                    <th>{label(result.rowsHead[1])}</th>
                  </tr>
                </thead>
              ) : null}
              <tbody>
                {result.rows.map(([term, count], index) => (
                  <tr key={`${term}-${index}`}>
                    <td>{term}</td>
                    <td>{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {result.table ? <DataTable head={result.table.head.map((key) => label(key))} rows={result.table.rows} /> : null}
        </>
      );
    case "html":
      return renderHtml ? (
        <div dir="auto" className="ws-engine-doc" dangerouslySetInnerHTML={{ __html: renderHtml(result.html) }} />
      ) : (
        <textarea dir="auto" className="ws-textarea ws-textarea-mono" value={result.html} readOnly rows={12} aria-label={ui.output} />
      );
    case "table":
      return <DataTable head={result.head} rows={result.rows} />;
    case "swatches":
      return (
        <ul className="ws-engine-swatches">
          {result.colors.map((color, index) => (
            <li key={`${color}-${index}`}>
              <span className="ws-engine-swatch" style={{ background: color }} aria-hidden="true" />
              <code>{color}</code>
              <CopyButton text={color} ui={ui} compact />
            </li>
          ))}
        </ul>
      );
    case "qr":
      return <QrResult data={result.data} ui={ui} />;
    case "barcode":
      return <ImageResult svg={barcodeSvg(result.bars)} name={`barcode-${result.label}`} ui={ui} scale={3} alt={result.label} />;
  }
}

function EngineOutput({
  spec,
  input,
  options,
  locale,
  i18n,
  ui,
  onAgain,
  renderHtml
}: {
  spec: TextSpec;
  input: string;
  options: Options;
  locale: Locale;
  i18n: ToolI18n;
  ui: EngineUi;
  onAgain?: () => void;
  renderHtml?: (html: string) => string;
}) {
  const label = useMemo(() => labeler(i18n), [i18n]);
  const outcome = useMemo((): { result: TextResult | null; error: string } => {
    try {
      return { result: normalizeResult(spec.run(input, options, { locale, random: secureRandom, label })), error: "" };
    } catch (error) {
      return { result: null, error: error instanceof Error ? error.message : String(error) };
    }
  }, [spec, input, options, locale, label]);
  const text = outcome.result ? resultText(outcome.result, label) : "";
  const download = () => {
    const type = outcome.result?.kind === "html" ? "text/html" : "text/plain";
    downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), spec.file ?? "text.txt");
  };

  return (
    <div className="ws-text-io-pane">
      <header className="ws-text-io-head">
        <span>{ui.output}</span>
        <div className="ws-text-io-actions">
          {onAgain ? (
            <button type="button" className="ws-icon-button" onClick={onAgain}>
              <Shuffle size={14} aria-hidden="true" />
              <span>{ui.again}</span>
            </button>
          ) : null}
          <CopyButton text={text} ui={ui} />
          <button type="button" className="ws-icon-button" onClick={download} disabled={!text}>
            <Download size={14} aria-hidden="true" />
            <span>{ui.download}</span>
          </button>
        </div>
      </header>
      {outcome.result ? (
        <ResultBody result={outcome.result} spec={spec} label={label} ui={ui} renderHtml={renderHtml} />
      ) : (
        <p className="ws-text-io-error" role="alert">
          {ui.error} {outcome.error}
        </p>
      )}
    </div>
  );
}

export function TextEngineView({
  locale,
  tool,
  i18n,
  specs,
  renderHtml
}: EngineProps & { specs: TextSpec[]; renderHtml?: (html: string) => string }) {
  const spec = specs.find((item) => item.slug === tool.slug) ?? specs[0];
  const ui = content[locale].engine;
  const label = useMemo(() => labeler(i18n), [i18n]);
  const [input, setInput] = useState(() => localize(spec.sample, locale));
  const [options, setOptions] = useState<Options>(() => defaultOptions(spec, locale));
  const [round, setRound] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useTextHandoff(setInput);

  const openFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) setInput(await file.text());
  };

  return (
    <>
      {spec.options?.length ? (
        <OptionsPanel title={spec.input === false ? ui.values : ui.options}>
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

      <div className={`ws-text-io${spec.input === false ? " is-single" : ""}`}>
        {spec.input === false ? null : (
        <div className="ws-text-io-pane">
          <header className="ws-text-io-head">
            <span>
              {ui.input}
              <span className="ws-engine-count">{ui.chars.replace("{count}", Array.from(input).length.toLocaleString(locale))}</span>
            </span>
            <div className="ws-text-io-actions">
              <button type="button" className="ws-icon-button" onClick={() => setInput(localize(spec.sample, locale))}>
                <RotateCcw size={14} aria-hidden="true" />
                <span>{ui.sample}</span>
              </button>
              <button type="button" className="ws-icon-button" onClick={() => fileRef.current?.click()}>
                <FileUp size={14} aria-hidden="true" />
                <span>{ui.openFile}</span>
              </button>
              <button type="button" className="ws-icon-button" onClick={() => setInput("")} disabled={!input}>
                <Eraser size={14} aria-hidden="true" />
                <span>{ui.clear}</span>
              </button>
              <input ref={fileRef} type="file" accept={OPEN_ACCEPT} hidden onChange={openFile} />
            </div>
          </header>
          <textarea
            dir="auto"
            className={`ws-textarea${spec.mono ? " ws-textarea-mono" : ""}`}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={12}
            spellCheck={false}
            aria-label={ui.input}
          />
        </div>
        )}

        <EngineOutput
          key={round}
          spec={spec}
          input={input}
          options={options}
          locale={locale}
          i18n={i18n}
          ui={ui}
          renderHtml={renderHtml}
          onAgain={spec.random ? () => setRound((value) => value + 1) : undefined}
        />
      </div>
    </>
  );
}
