import type { CSSProperties, ReactNode } from "react";
import { ArrowDown, ArrowRight, Check, Download, Lock, LockOpen, RotateCw, VolumeX, Wrench } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import type { PageOp, PhotoOverlay, PreviewSpec } from "@/lib/previews/types";

const ARROW = { size: 14, strokeWidth: 1.8, className: "ws-pv-arrow" } as const;

const TOKEN = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(-?\b\d+(?:\.\d+)?\b)|\b(SELECT|FROM|WHERE|ORDER|BY|AND|query|await|true|false|null|curl|fetch|method|headers|npx)\b/g;

function highlight(line: string) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) parts.push(line.slice(last, start));
    const end = start + match[0].length;
    const tone = match[1] ? (line.slice(end).trimStart().startsWith(":") ? "key" : "str") : match[2] ? "num" : "kw";
    parts.push(
      <span key={start} className={`ws-pv-tk-${tone}`}>
        {match[0]}
      </span>
    );
    last = end;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function CodeBlock({ lines, label, className = "", max = 6 }: { lines: string[]; label?: string; className?: string; max?: number }) {
  return (
    <span className={`ws-pv-code ${className}`} dir="ltr">
      {label ? <span className="ws-pv-code-label">{label}</span> : null}
      {lines.slice(0, max).map((line, index) => (
        <span key={index} className="ws-pv-code-line">
          {highlight(line)}
        </span>
      ))}
    </span>
  );
}

function Page({ n, className = "", children }: { n?: string; className?: string; children?: ReactNode }) {
  return (
    <span className={`ws-pv-page ${className}`}>
      <i />
      <i />
      <i />
      <i className="is-short" />
      {n ? <b>{n}</b> : null}
      {children}
    </span>
  );
}

function Scene({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span className={`ws-pv-scene ${className}`} style={style} />;
}

const BOAT = (
  <svg viewBox="-34 -30 70 74" className="ws-pv-boat">
    <path d="M-30 22 L32 22 L22 34 L-20 34 Z" fill="#7a3f25" />
    <rect x="-1.5" y="-26" width="3" height="48" fill="#4a2d1f" />
    <path d="M2 -24 L2 18 L30 18 Z" fill="#f6efe2" />
    <path d="M-2 -18 L-2 18 L-24 18 Z" fill="#d7553c" />
  </svg>
);

const PEOPLE = (
  <svg viewBox="0 0 160 100" className="ws-pv-people">
    <rect width="160" height="100" fill="#dbe6f1" />
    <rect y="70" width="160" height="30" fill="#c5d3e3" />
    <g>
      <rect x="18" y="52" width="36" height="48" rx="16" fill="#5f7aa3" />
      <rect x="62" y="46" width="38" height="54" rx="17" fill="#d7553c" />
      <rect x="108" y="54" width="34" height="46" rx="15" fill="#3f6a5a" />
    </g>
    <g className="ws-pv-heads">
      <circle cx="36" cy="38" r="13" fill="#e8b996" />
      <circle cx="81" cy="31" r="14" fill="#a8714d" />
      <circle cx="125" cy="40" r="12" fill="#f0c9a8" />
    </g>
    <g fill="none" stroke="#101828" strokeWidth="1.2" strokeDasharray="3 2">
      <rect x="21" y="23" width="30" height="30" rx="4" />
      <rect x="65" y="15" width="32" height="32" rx="4" />
      <rect x="111" y="26" width="28" height="28" rx="4" />
    </g>
  </svg>
);

function photoOverlay(spec: Extract<PreviewSpec, { kind: "photo" }>): ReactNode {
  const overlay: PhotoOverlay = spec.overlay;
  switch (overlay) {
    case "badge":
      return (
        <>
          <Scene />
          <span className="ws-pv-tag is-dark is-bl">{spec.text}</span>
          {spec.detail ? <span className="ws-pv-tag is-ok is-br">{spec.detail}</span> : null}
        </>
      );
    case "convert":
      return (
        <>
          <Scene />
          <span className="ws-pv-swap">
            <span className="ws-pv-tag is-light">{spec.text}</span>
            <ArrowRight {...ARROW} />
            <span className="ws-pv-tag is-dark">{spec.detail}</span>
          </span>
        </>
      );
    case "resize":
      return (
        <>
          <span className="ws-pv-ghost">
            <span className="ws-pv-tag is-light is-tr">{spec.text}</span>
          </span>
          <Scene className="is-shrunk" />
          <span className="ws-pv-tag is-dark is-shrunk-label">{spec.detail}</span>
        </>
      );
    case "crop":
      return (
        <>
          <Scene />
          <span className="ws-pv-crop">
            <i />
            <i />
            <i />
            <i />
            <span className="ws-pv-tag is-light is-tl">{spec.text}</span>
          </span>
        </>
      );
    case "rotate":
      return (
        <>
          <Scene className="is-faint" />
          <Scene className="is-rotated" />
          <span className="ws-pv-icon-chip">
            <RotateCw size={13} strokeWidth={2} />
          </span>
        </>
      );
    case "pixel":
      return <Scene className="is-pixel" />;
    case "adjust":
      return (
        <>
          <Scene style={{ filter: spec.filter }} />
          <span className="ws-pv-sliders">
            <i style={{ "--v": "72%" } as CSSProperties} />
            <i style={{ "--v": "40%" } as CSSProperties} />
            <i style={{ "--v": "86%" } as CSSProperties} />
          </span>
        </>
      );
    case "filters":
      return (
        <span className="ws-pv-strips">
          <Scene />
          <Scene style={{ filter: "grayscale(1) contrast(1.1)" }} />
          <Scene style={{ filter: "sepia(0.85) saturate(1.3) contrast(1.05)" }} />
        </span>
      );
    case "watermark":
      return (
        <>
          <Scene />
          <span className="ws-pv-watermark">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index}>{spec.text}</span>
            ))}
          </span>
        </>
      );
    case "blur":
      return (
        <>
          <Scene />
          <span className="ws-pv-blurbox" />
        </>
      );
    case "collage":
      return (
        <span className="ws-pv-collage">
          <Scene style={{ backgroundPosition: "20% 60%", backgroundSize: "260%" }} />
          <Scene style={{ backgroundPosition: "72% 52%", backgroundSize: "240%" }} />
          <Scene style={{ backgroundPosition: "40% 85%", backgroundSize: "220%" }} />
          <Scene style={{ backgroundPosition: "8% 70%", backgroundSize: "280%" }} />
        </span>
      );
    case "split":
      return (
        <span className="ws-pv-tiles">
          {Array.from({ length: 9 }, (_, index) => (
            <Scene
              key={index}
              style={{ backgroundSize: "300% 300%", backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%` }}
            />
          ))}
        </span>
      );
    case "palette":
      return (
        <>
          <Scene className="is-left" />
          <span className="ws-pv-swatch-col">
            {(spec.colors ?? []).map((hex) => (
              <i key={hex} style={{ background: hex }} />
            ))}
          </span>
        </>
      );
    case "picker":
      return (
        <>
          <Scene />
          <span className="ws-pv-loupe" />
          <span className="ws-pv-tag is-light is-br">
            <i className="ws-pv-dot" style={{ background: spec.text }} />
            {spec.text}
          </span>
        </>
      );
    case "mockup":
      return (
        <span className="ws-pv-browser">
          <span className="ws-pv-browser-bar">
            <i />
            <i />
            <i />
            <em>{spec.text}</em>
          </span>
          <Scene className="is-inset" />
        </span>
      );
    case "upscale":
      return (
        <>
          <Scene className="is-pixel" />
          <Scene className="is-right-half" />
          <span className="ws-pv-divider" />
          <span className="ws-pv-tag is-dark is-tr">{spec.text}</span>
        </>
      );
    case "restore":
      return (
        <>
          <Scene className="is-aged" />
          <Scene className="is-right-half" />
          <span className="ws-pv-divider" />
        </>
      );
    case "cutout":
      return (
        <span className="ws-pv-checker">
          {BOAT}
        </span>
      );
    case "focus":
      return (
        <>
          <Scene />
          <span className="ws-pv-focus">
            <span className="ws-pv-tag is-light is-tl">{spec.text}</span>
          </span>
        </>
      );
    case "boxes":
      return (
        <>
          <Scene />
          <span className="ws-pv-box is-boat">
            <em>{spec.text}</em>
          </span>
          <span className="ws-pv-box is-trees">
            <em>{spec.detail}</em>
          </span>
        </>
      );
    case "exif":
      return (
        <span className="ws-pv-exif">
          <Scene />
          <dl>
            {(spec.rows ?? []).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </span>
      );
    case "ocr":
      return (
        <span className="ws-pv-ocr">
          <span className="ws-pv-paper-sheet">
            <i />
            <i />
            <i className="is-short" />
            <i />
            <span className="ws-pv-scanline" />
          </span>
          <span className="ws-pv-tag is-dark">{spec.text}</span>
        </span>
      );
    case "faces":
      return PEOPLE;
    case "og":
      return (
        <>
          <Scene />
          <span className="ws-pv-og">
            <BrandMark className="ws-pv-og-mark" />
            <strong>{spec.text}</strong>
            <em>{spec.detail}</em>
          </span>
        </>
      );
    case "effect":
      return <Scene style={{ filter: spec.filter }} />;
  }
}

function pagesBody(op: PageOp, label?: string): ReactNode {
  switch (op) {
    case "merge":
      return (
        <>
          <span className="ws-pv-page-row">
            <Page n="1" />
            <Page n="2" />
            <Page n="3" />
          </span>
          <ArrowRight {...ARROW} />
          <span className="ws-pv-stack">
            <Page />
            <Page />
            <Page n="1-3" />
          </span>
        </>
      );
    case "split":
      return (
        <>
          <span className="ws-pv-stack">
            <Page />
            <Page />
            <Page n="1-3" />
          </span>
          <ArrowRight {...ARROW} />
          <span className="ws-pv-page-row is-spread">
            <Page n="1" />
            <Page n="2" />
            <Page n="3" />
          </span>
        </>
      );
    case "rotate":
      return (
        <>
          <Page n="1" />
          <ArrowRight {...ARROW} />
          <Page n="1" className="is-rotated" />
          <span className="ws-pv-icon-chip is-inline">
            <RotateCw size={13} strokeWidth={2} />
          </span>
        </>
      );
    case "reorder":
      return (
        <span className="ws-pv-page-row is-spread">
          <Page n="3" />
          <Page n="1" className="is-lifted" />
          <Page n="2" />
        </span>
      );
    case "number":
      return (
        <span className="ws-pv-page-row is-spread">
          <Page>
            <em className="ws-pv-folio">1 / 3</em>
          </Page>
          <Page>
            <em className="ws-pv-folio">2 / 3</em>
          </Page>
          <Page>
            <em className="ws-pv-folio">3 / 3</em>
          </Page>
        </span>
      );
    case "watermark":
      return (
        <Page className="is-big">
          <em className="ws-pv-page-mark">{label}</em>
        </Page>
      );
    case "sign":
      return (
        <Page className="is-big">
          <svg viewBox="0 0 80 30" className="ws-pv-signature">
            <path d="M4 22 C 12 4, 18 4, 18 18 S 26 30, 30 14 S 40 4, 44 18 S 54 26, 58 12 C 62 4, 70 20, 76 14" />
          </svg>
          <span className="ws-pv-signline" />
        </Page>
      );
    case "form":
      return (
        <Page className="is-big is-form">
          <span className="ws-pv-field is-filled">Ada Lovelace</span>
          <span className="ws-pv-field is-filled">ada@wiener.dev</span>
          <span className="ws-pv-check">
            <Check size={9} strokeWidth={3} />
          </span>
        </Page>
      );
    case "lock":
      return (
        <>
          <Page className="is-big" />
          <span className="ws-pv-badge is-dark">
            <Lock size={12} strokeWidth={2} />
            {label}
          </span>
        </>
      );
    case "unlock":
      return (
        <>
          <Page className="is-big" />
          <span className="ws-pv-badge is-ok">
            <LockOpen size={12} strokeWidth={2} />
          </span>
        </>
      );
    case "repair":
      return (
        <>
          <Page className="is-big is-torn" />
          <ArrowRight {...ARROW} />
          <Page className="is-big" />
          <span className="ws-pv-badge is-ok is-corner">
            <Wrench size={11} strokeWidth={2} />
            {label}
          </span>
        </>
      );
    case "text":
      return (
        <>
          <Page className="is-big" />
          <ArrowRight {...ARROW} />
          <span className="ws-pv-textblock" dir="ltr">
            <span>Lorem ipsum dolor</span>
            <span>sit amet, consec-</span>
            <span>tetur adipiscing.</span>
          </span>
        </>
      );
    case "toImage":
      return (
        <>
          <Page className="is-big" />
          <ArrowRight {...ARROW} />
          <span className="ws-pv-photo-mini">
            <Scene />
          </span>
        </>
      );
    case "fromImages":
      return (
        <>
          <span className="ws-pv-photo-stack">
            <span className="ws-pv-photo-mini">
              <Scene style={{ backgroundPosition: "30% 70%", backgroundSize: "220%" }} />
            </span>
            <span className="ws-pv-photo-mini">
              <Scene />
            </span>
          </span>
          <ArrowRight {...ARROW} />
          <Page className="is-big is-photo">
            <Scene />
          </Page>
        </>
      );
    case "meta":
      return (
        <>
          <Page className="is-big" />
          <span className="ws-pv-meta-card">{label}</span>
        </>
      );
    case "compress":
      return (
        <>
          <Page className="is-big" />
          <ArrowRight {...ARROW} />
          <Page className="is-small" />
        </>
      );
  }
}

function frames(mode: Extract<PreviewSpec, { kind: "frames" }>["mode"], label?: string): ReactNode {
  const strip = (
    <span className="ws-pv-film">
      {[12, 34, 56, 78].map((x) => (
        <Scene key={x} style={{ backgroundPosition: `${x}% 60%`, backgroundSize: "300%" }} />
      ))}
      {mode === "trim" ? <span className="ws-pv-trim" /> : null}
    </span>
  );
  return (
    <>
      {strip}
      {mode === "mute" ? (
        <span className="ws-pv-icon-chip is-center">
          <VolumeX size={14} strokeWidth={2} />
        </span>
      ) : null}
      {mode === "download" ? (
        <span className="ws-pv-icon-chip is-center">
          <Download size={14} strokeWidth={2} />
        </span>
      ) : null}
      {label ? <span className="ws-pv-tag is-dark is-bottom">{label}</span> : null}
    </>
  );
}

function wave(seed: number) {
  const random = seeded(seed);
  const bars = Array.from({ length: 36 }, (_, index) => {
    const envelope = Math.sin((index / 35) * Math.PI) * 0.6 + 0.4;
    return Math.max(0.12, Math.min(1, envelope * (0.45 + random() * 0.75)));
  });
  return (
    <svg viewBox="0 0 144 48" className="ws-pv-wave" preserveAspectRatio="none">
      {bars.map((value, index) => (
        <rect key={index} x={index * 4 + 1} y={24 - value * 22} width="2.2" height={value * 44} rx="1.1" />
      ))}
    </svg>
  );
}

function body(spec: PreviewSpec): ReactNode {
  switch (spec.kind) {
    case "transform":
      return (
        <span className="ws-pv-io">
          <span className="ws-pv-chip" dir="auto">
            {spec.input}
          </span>
          <ArrowDown {...ARROW} />
          <span className={`ws-pv-paper ${spec.mono ? "is-mono" : ""}`} dir="auto">
            {spec.output}
          </span>
        </span>
      );
    case "lines":
      return (
        <span className="ws-pv-cols" dir="ltr">
          <span className="ws-pv-list is-muted">
            {spec.before.map((line, index) => (
              <span key={index}>{line}</span>
            ))}
          </span>
          <ArrowRight {...ARROW} />
          <span className="ws-pv-list">
            {spec.after.map((line, index) => (
              <span key={index}>{line}</span>
            ))}
          </span>
        </span>
      );
    case "stat":
      return (
        <span className="ws-pv-stat">
          <strong>{spec.value}</strong>
          <span>{spec.label}</span>
          {spec.detail ? <em>{spec.detail}</em> : null}
        </span>
      );
    case "sizes":
      return (
        <span className="ws-pv-sizes">
          <span className="ws-pv-file is-big">
            <b>{spec.format}</b>
            <em>{spec.from}</em>
          </span>
          <ArrowRight {...ARROW} />
          <span className="ws-pv-file is-small">
            <b>{spec.format}</b>
            <em>{spec.to}</em>
          </span>
          <span className="ws-pv-tag is-ok is-tr">{spec.saved}</span>
        </span>
      );
    case "photo":
      return <span className={`ws-pv-photo is-${spec.overlay}`}>{photoOverlay(spec)}</span>;
    case "pages":
      return <span className={`ws-pv-pages is-${spec.op}`}>{pagesBody(spec.op, spec.label)}</span>;
    case "calc":
      return (
        <dl className="ws-pv-receipt">
          {spec.rows.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="is-total">
            <dt>{spec.result[0]}</dt>
            <dd>{spec.result[1]}</dd>
          </div>
        </dl>
      );
    case "code":
      return <CodeBlock lines={spec.lines} label={spec.label} />;
    case "convert":
      return (
        <span className="ws-pv-convert">
          <CodeBlock lines={spec.input} label={spec.from} className="is-light is-in" max={2} />
          <CodeBlock lines={spec.output} label={spec.to} className="is-out" max={3} />
        </span>
      );
    case "swatches":
      return (
        <span className="ws-pv-swatches">
          {spec.colors.map((color) => (
            <span key={color.hex} style={{ background: color.hex }}>
              {color.label ? <em>{color.label}</em> : null}
            </span>
          ))}
        </span>
      );
    case "css":
      return (
        <span className={`ws-pv-css is-${spec.demo}`}>
          <span className="ws-pv-css-demo" style={spec.style as CSSProperties} />
          {spec.label ? <span className="ws-pv-tag is-light is-bottom">{spec.label}</span> : null}
        </span>
      );
    case "bezier": {
      const [x1, y1, x2, y2] = spec.points;
      const p = (x: number, y: number) => `${10 + x * 80} ${90 - y * 80}`;
      return (
        <span className="ws-pv-bezier">
          <svg viewBox="0 0 100 100">
            <path className="ws-pv-bezier-grid" d="M10 10 H90 V90 H10 Z M10 50 H90 M50 10 V90" />
            <path className="ws-pv-bezier-handle" d={`M${p(0, 0)} L${p(x1, y1)} M${p(1, 1)} L${p(x2, y2)}`} />
            <path className="ws-pv-bezier-curve" d={`M${p(0, 0)} C${p(x1, y1)} ${p(x2, y2)} ${p(1, 1)}`} />
            <circle cx={10 + x1 * 80} cy={90 - y1 * 80} r="4" />
            <circle cx={10 + x2 * 80} cy={90 - y2 * 80} r="4" />
          </svg>
          <span className="ws-pv-tag is-light is-bottom">{spec.label}</span>
        </span>
      );
    }
    case "contrast":
      return (
        <span className="ws-pv-contrast" style={{ background: spec.bg, color: spec.fg }}>
          <span>{spec.sample}</span>
          <strong>{spec.ratio}</strong>
          <span className="ws-pv-tag is-dark">{spec.grade}</span>
        </span>
      );
    case "table":
      return (
        <span className="ws-pv-table" dir="ltr" style={{ "--cols": spec.head.length } as CSSProperties}>
          <span className="is-head">
            {spec.head.map((cell) => (
              <span key={cell}>{cell}</span>
            ))}
          </span>
          {spec.rows.map((row, index) => (
            <span key={index}>
              {row.map((cell, cellIndex) => (
                <span key={cellIndex}>{cell}</span>
              ))}
            </span>
          ))}
        </span>
      );
    case "wave":
      return (
        <span className="ws-pv-audio">
          {wave(spec.seed)}
          {spec.from && spec.to ? (
            <span className="ws-pv-swap is-bottom">
              <span className="ws-pv-tag is-light">{spec.from}</span>
              <ArrowRight {...ARROW} />
              <span className="ws-pv-tag is-dark">{spec.to}</span>
            </span>
          ) : spec.label ? (
            <span className="ws-pv-tag is-dark is-bottom">{spec.label}</span>
          ) : null}
        </span>
      );
    case "frames":
      return <span className={`ws-pv-frames is-${spec.mode}`}>{frames(spec.mode, spec.label)}</span>;
    case "qr":
      return (
        <span className="ws-pv-qr">
          <span className="ws-pv-qr-code" dangerouslySetInnerHTML={{ __html: spec.svg }} />
          <em>{spec.caption}</em>
        </span>
      );
    case "meter":
      return (
        <span className={`ws-pv-meter is-${spec.tone}`}>
          <code>{spec.sample}</code>
          <span className="ws-pv-meter-bar">
            <i style={{ width: `${Math.round(spec.value * 100)}%` }} />
          </span>
          <span className="ws-pv-meter-meta">
            <strong>{spec.label}</strong>
            <em>{spec.detail}</em>
          </span>
        </span>
      );
    case "request":
      return (
        <span className="ws-pv-request" dir="ltr">
          <span className="ws-pv-request-line">
            <b>{spec.method}</b>
            <code>{spec.url}</code>
          </span>
          <span className="ws-pv-tag is-ok">{spec.status}</span>
          <CodeBlock lines={spec.body} />
        </span>
      );
    case "diff":
      return (
        <span className="ws-pv-diff" dir="ltr">
          {spec.lines.map((line, index) => (
            <span key={index} className={`is-${line.type}`}>
              <b>{line.type === "add" ? "+" : line.type === "del" ? "-" : " "}</b>
              {line.text}
            </span>
          ))}
        </span>
      );
    case "regex": {
      const pieces: ReactNode[] = [];
      let cursor = 0;
      spec.ranges.forEach(([start, end]) => {
        if (start > cursor) pieces.push(spec.text.slice(cursor, start));
        pieces.push(<mark key={start}>{spec.text.slice(start, end)}</mark>);
        cursor = end;
      });
      if (cursor < spec.text.length) pieces.push(spec.text.slice(cursor));
      return (
        <span className="ws-pv-regex" dir="ltr">
          <code>{spec.pattern}</code>
          <span>{pieces}</span>
        </span>
      );
    }
    case "digits": {
      const ring = spec.ring ?? 0;
      return (
        <span className="ws-pv-digits">
          <strong dir="ltr">{spec.value}</strong>
          <span className="ws-pv-ring">
            <svg viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" className="is-track" />
              <circle cx="18" cy="18" r="15" className="is-value" style={{ strokeDasharray: `${ring * 94.2} 94.2` }} />
            </svg>
            <em>{spec.label}</em>
          </span>
        </span>
      );
    }
    case "chips":
      return (
        <span className="ws-pv-chips">
          {spec.items.map((item) => (
            <span key={item.text} className={`ws-pv-tag is-${item.tone ?? "light"}`}>
              {item.text}
            </span>
          ))}
        </span>
      );
    case "messages":
      return (
        <span className="ws-pv-messages" dir="ltr">
          {spec.items.map((item, index) => (
            <span key={index} className={`is-${item.dir}`}>
              {item.text}
            </span>
          ))}
        </span>
      );
    case "diagram":
      return (
        <span className="ws-pv-diagram" dir="ltr">
          {spec.nodes.map((node, index) => (
            <span key={node} className="ws-pv-node-wrap">
              {index > 0 ? <i className="ws-pv-edge" /> : null}
              <span className="ws-pv-node">{node}</span>
            </span>
          ))}
        </span>
      );
    case "icons":
      return (
        <span className="ws-pv-icons">
          {spec.sizes.map((size) => (
            <span key={size} className="ws-pv-favicon" style={{ "--s": `${Math.min(56, 10 + size / 4)}px` } as CSSProperties}>
              <span>
                <BrandMark className="ws-pv-favicon-mark" />
              </span>
              <em>{size}</em>
            </span>
          ))}
        </span>
      );
    case "effect":
      return spec.cutout ? (
        <span className="ws-pv-effect is-cutout">
          {spec.before ? <span className="ws-pv-effect-before" style={{ backgroundImage: `url(${spec.before})` }} /> : null}
          <span className="ws-pv-effect-after" style={{ backgroundImage: `url(${spec.src})` }} />
        </span>
      ) : (
        <span className="ws-pv-effect">
          <Scene />
          <span className="ws-pv-effect-split" style={{ backgroundImage: `url(${spec.src})` }} />
          <span className="ws-pv-effect-line" />
        </span>
      );
    case "barcode":
      return (
        <span className="ws-pv-barcode">
          <span className="ws-pv-barcode-code" dangerouslySetInnerHTML={{ __html: spec.svg }} />
          <em>{spec.caption}</em>
        </span>
      );
    case "doc":
      return (
        <span className="ws-pv-doc" dir="auto">
          {spec.blocks.map((block, index) => (
            <span key={index} className={`is-${block.tag}`}>
              {block.text}
            </span>
          ))}
        </span>
      );
    case "kv":
      return (
        <dl className="ws-pv-kv" dir="ltr">
          {spec.title ? <span className="ws-pv-kv-title">{spec.title}</span> : null}
          {spec.rows.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      );
    case "ascii":
      return (
        <span className="ws-pv-ascii" dir="ltr">
          {spec.lines.join("\n")}
        </span>
      );
    case "color":
      return (
        <span className="ws-pv-color">
          <span className="ws-pv-color-chip" style={{ background: spec.hex }} />
          <dl className="ws-pv-kv is-tight" dir="ltr">
            {spec.rows.map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </span>
      );
    case "routes":
      return (
        <span className="ws-pv-routes" dir="ltr">
          {spec.items.map(([method, path]) => (
            <span key={`${method} ${path}`}>
              <b className={`is-${method.toLowerCase()}`}>{method}</b>
              <code>{path}</code>
            </span>
          ))}
        </span>
      );
  }
}

export function ToolPreview({ spec }: { spec: PreviewSpec }) {
  return (
    <div className={`ws-pv ws-pv-kind-${spec.kind}`} aria-hidden="true">
      {body(spec)}
    </div>
  );
}
