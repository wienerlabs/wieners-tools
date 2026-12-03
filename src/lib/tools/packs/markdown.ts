import { marked, type Tokens } from "marked";
import DOMPurify from "dompurify";
import TurndownService from "turndown";
import type { TextSpec } from "./types";

const say = (en: string, tr: string) => ({ en, tr });

export function sanitizeHtml(html: string) {
  return DOMPurify.isSupported ? DOMPurify.sanitize(html) : html;
}

const toHtml = (markdown: string, breaks: boolean) => marked.parse(markdown, { async: false, gfm: true, breaks });

const plainInline = (text: string) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[*_~`]/g, "")
    .trim();

function githubSlug(text: string, seen: Map<string, number>) {
  const base = text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count ? `${base}-${count}` : base;
}

export type DocBlock = { tag: "h" | "p" | "li" | "quote" | "code"; text: string };

export function markdownBlocks(markdown: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  for (const token of marked.lexer(markdown)) {
    if (token.type === "heading") blocks.push({ tag: "h", text: plainInline(token.text) });
    if (token.type === "paragraph") blocks.push({ tag: "p", text: plainInline(token.text) });
    if (token.type === "blockquote") blocks.push({ tag: "quote", text: plainInline(token.text) });
    if (token.type === "code") blocks.push({ tag: "code", text: token.text.split("\n")[0] ?? "" });
    if (token.type === "list") for (const item of (token as Tokens.List).items) blocks.push({ tag: "li", text: plainInline(item.text) });
  }
  return blocks;
}

const PLAIN_PARAGRAPH = /^(?![ \t]*(?:[-*+]\s|\d+[.)]\s|#|>|\||`{3}|~{3}))[ \t]{0,3}\S/;

export function formatMarkdown(markdown: string, bullet: string) {
  const out: string[] = [];
  const last = () => out[out.length - 1];
  const blankBefore = () => {
    if (out.length > 0 && last() !== "") out.push("");
  };
  let fence: string | null = null;
  for (const raw of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (fence) {
      out.push(raw);
      if (raw.trim().startsWith(fence)) fence = null;
      continue;
    }
    const opening = raw.match(/^\s*(`{3,}|~{3,})/);
    if (opening) {
      fence = opening[1];
      blankBefore();
      out.push(raw.trimEnd());
      continue;
    }
    const line = /\S {2,}$/.test(raw) ? raw.replace(/\s+$/, "  ") : raw.trimEnd();
    if (line === "") {
      blankBefore();
      continue;
    }
    const underline = line.match(/^\s*(=+|-+)\s*$/);
    if (underline && out.length > 0 && last() !== "" && PLAIN_PARAGRAPH.test(last())) {
      const title = out.pop() ?? "";
      blankBefore();
      out.push((underline[1].startsWith("=") ? "# " : "## ") + title.trim(), "");
      continue;
    }
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blankBefore();
      out.push("---", "");
      continue;
    }
    const heading = line.match(/^(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/);
    if (heading) {
      blankBefore();
      out.push(`${heading[1]} ${heading[2]}`, "");
      continue;
    }
    out.push(line.replace(/^(\s*)[*+-][ \t]+/, `$1${bullet} `));
  }
  while (out.length > 0 && last() === "") out.pop();
  return out.map((line, index) => (out[index + 1] ? line : line.trimEnd())).join("\n") + "\n";
}

const MARKDOWN_SAMPLE = say(
  "# Wiener Tools\n\nWrite **Markdown** and see it *live*.\n\n- Private by default\n- Works offline\n\n> Nothing leaves your browser.",
  "# Wiener Tools\n\n**Markdown** yazın, sonucu *anında* görün.\n\n- Varsayılan olarak gizli\n- Çevrimdışı çalışır\n\n> Hiçbir şey tarayıcınızdan çıkmaz."
);

export const MARKDOWN_SPECS: TextSpec[] = [
  {
    slug: "markdown-editor",
    icon: "FileText",
    group: "markdown",
    sample: MARKDOWN_SAMPLE,
    preview: "doc",
    file: "document.html",
    options: [{ id: "breaks", type: "toggle", value: false }],
    run: (input, options) => ({ kind: "html", html: sanitizeHtml(toHtml(input, Boolean(options.breaks))) })
  },
  {
    slug: "markdown-to-html",
    icon: "FileCode",
    group: "markdown",
    sample: say("## Hello\n\nThis is **bold** and [a link](https://wienerlabs.xyz).", "## Merhaba\n\nBu **kalın** ve [bir bağlantı](https://wienerlabs.xyz)."),
    preview: "convert",
    convert: ["Markdown", "HTML"],
    mono: true,
    file: "document.html",
    options: [
      { id: "sanitize", type: "toggle", value: true },
      { id: "breaks", type: "toggle", value: false }
    ],
    run: (input, options) => {
      const html = toHtml(input, Boolean(options.breaks)).trim();
      return options.sanitize ? sanitizeHtml(html) : html;
    }
  },
  {
    slug: "html-to-markdown",
    icon: "FileType2",
    group: "markdown",
    sample: say(
      '<h2>Release notes</h2><p>Now with <strong>previews</strong> and <a href="https://wienerlabs.xyz">links</a>.</p><ul><li>Fast</li><li>Private</li></ul>',
      '<h2>Sürüm notları</h2><p>Artık <strong>önizlemeli</strong> ve <a href="https://wienerlabs.xyz">bağlantılı</a>.</p><ul><li>Hızlı</li><li>Gizli</li></ul>'
    ),
    preview: "convert",
    convert: ["HTML", "Markdown"],
    mono: true,
    file: "document.md",
    options: [
      { id: "headingStyle", type: "select", choices: ["atx", "setext"], value: "atx" },
      { id: "bullet", type: "select", choices: ["-", "*"], value: "-" },
      { id: "codeBlockStyle", type: "select", choices: ["fenced", "indented"], value: "fenced" }
    ],
    run: (input, options) => {
      if (!input.trim()) return "";
      const service = new TurndownService({
        headingStyle: options.headingStyle === "setext" ? "setext" : "atx",
        bulletListMarker: options.bullet === "*" ? "*" : "-",
        codeBlockStyle: options.codeBlockStyle === "indented" ? "indented" : "fenced",
        emDelimiter: "*"
      });
      return service.turndown(sanitizeHtml(input)).replace(/^(\s*)([-*]|\d+\.) {2,}/gm, "$1$2 ");
    }
  },
  {
    slug: "markdown-toc",
    icon: "ListTree",
    group: "markdown",
    sample: say(
      "# Guide\n\n## Install\n\n## Usage\n\n### Options\n\n## FAQ",
      "# Rehber\n\n## Kurulum\n\n## Kullanım\n\n### Seçenekler\n\n## Sık sorulanlar"
    ),
    preview: "code",
    file: "toc.md",
    options: [
      { id: "maxLevel", type: "number", value: 3, min: 1, max: 6 },
      { id: "skipH1", type: "toggle", value: true },
      { id: "ordered", type: "toggle", value: false }
    ],
    run: (input, options) => {
      const seen = new Map<string, number>();
      const headings = marked
        .lexer(input)
        .filter((token): token is Tokens.Heading => token.type === "heading")
        .map((token) => {
          const text = plainInline(token.text);
          return { depth: token.depth, text, slug: githubSlug(text, seen) };
        })
        .filter((heading) => heading.depth <= Number(options.maxLevel) && !(options.skipH1 && heading.depth === 1));
      const top = Math.min(...headings.map((heading) => heading.depth));
      return headings
        .map((heading) => `${"  ".repeat(heading.depth - top)}${options.ordered ? "1." : "-"} [${heading.text}](#${heading.slug})`)
        .join("\n");
    }
  },
  {
    slug: "markdown-link-extractor",
    icon: "Link2",
    group: "markdown",
    sample: say(
      "See [the docs](https://wienerlabs.xyz/docs) and ![logo](/logo.png).\n\nCode lives on [GitHub][gh].\n\n[gh]: https://github.com/wienerlabs",
      "[Belgelere](https://wienerlabs.xyz/docs) ve ![logo](/logo.png) görseline bakın.\n\nKod [GitHub][gh] üzerinde.\n\n[gh]: https://github.com/wienerlabs"
    ),
    preview: "table",
    options: [{ id: "unique", type: "toggle", value: true }],
    run: (input, options, { label }) => {
      const tokens = marked.lexer(input);
      const rows: string[][] = [];
      marked.walkTokens(tokens, (token) => {
        if (token.type === "link") rows.push([label("type.link"), plainInline(token.text), token.href]);
        if (token.type === "image") rows.push([label("type.image"), token.text, token.href]);
      });
      for (const [name, definition] of Object.entries(tokens.links ?? {})) rows.push([label("type.reference"), name, definition.href]);
      const seen = new Set<string>();
      return {
        kind: "table",
        head: [label("col.type"), label("col.text"), label("col.url")],
        rows: options.unique ? rows.filter((row) => !seen.has(row[0] + row[2]) && Boolean(seen.add(row[0] + row[2]))) : rows
      };
    }
  },
  {
    slug: "markdown-formatter",
    icon: "AlignLeft",
    group: "markdown",
    sample: say("#  Title  #\n* one\n+ two\n\n\n\nSome text   \nNext\n---", "#  Başlık  #\n* bir\n+ iki\n\n\n\nBiraz metin   \nSonraki\n---"),
    preview: "lines",
    file: "document.md",
    options: [{ id: "bullet", type: "select", choices: ["-", "*"], value: "-" }],
    run: (input, options) => formatMarkdown(input, String(options.bullet)).trimEnd()
  }
];
