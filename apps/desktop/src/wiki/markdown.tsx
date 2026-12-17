import React from "react";

export interface MarkdownViewProps {
  source: string;
  onWikiLink?: (articleId: string) => void;
  wikiTitles?: ReadonlyMap<string, string>;
}

type TokenKind = "plain" | "comment" | "string" | "keyword" | "number" | "type";

const CPP_KEYWORDS = new Set([
  "auto",
  "bool",
  "break",
  "case",
  "catch",
  "char",
  "class",
  "const",
  "constexpr",
  "continue",
  "default",
  "delete",
  "do",
  "double",
  "else",
  "enum",
  "explicit",
  "false",
  "float",
  "for",
  "friend",
  "if",
  "inline",
  "int",
  "long",
  "namespace",
  "new",
  "nullptr",
  "operator",
  "private",
  "protected",
  "public",
  "return",
  "short",
  "signed",
  "sizeof",
  "static",
  "struct",
  "switch",
  "template",
  "this",
  "throw",
  "true",
  "try",
  "typedef",
  "typename",
  "union",
  "unsigned",
  "using",
  "virtual",
  "void",
  "volatile",
  "while",
]);
const CPP_TYPES = new Set([
  "cin",
  "cout",
  "endl",
  "string",
  "vector",
  "map",
  "set",
  "pair",
  "tuple",
  "size_t",
  "std",
]);
const PY_KEYWORDS = new Set([
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "False",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "None",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "True",
  "try",
  "while",
  "with",
  "yield",
]);
const PY_TYPES = new Set([
  "bool",
  "dict",
  "float",
  "frozenset",
  "int",
  "list",
  "set",
  "str",
  "tuple",
]);

export interface CodeToken {
  text: string;
  kind: TokenKind;
}

/** Lightweight tokenizer: enough for classroom code, no editor/parser dependency. */
export function tokenizeCode(code: string, language: string): CodeToken[] {
  const isPython = language === "python" || language === "py";
  const pattern =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g;
  const keywords = isPython ? PY_KEYWORDS : CPP_KEYWORDS;
  const types = isPython ? PY_TYPES : CPP_TYPES;
  const tokens: CodeToken[] = [];
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ text: code.slice(last, index), kind: "plain" });
    const text = match[0] ?? "";
    let kind: TokenKind = "plain";
    if (text.startsWith("//") || text.startsWith("/*") || (isPython && text.startsWith("#")))
      kind = "comment";
    else if (text.startsWith('"') || text.startsWith("'")) kind = "string";
    else if (/^\d/.test(text)) kind = "number";
    else if (keywords.has(text)) kind = "keyword";
    else if (types.has(text)) kind = "type";
    else if (!isPython && text.startsWith("#")) kind = "keyword";
    tokens.push({ text, kind });
    last = index + text.length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), kind: "plain" });
  return tokens;
}

/** Minimal LaTeX-to-text for inline display; full KaTeX rendering is not bundled. */
export function formatMath(value: string): string {
  return value
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([A-Za-z]|\d+)\}/g, "√$1")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\cdot/g, "·")
    .replace(/\\times/g, "×")
    .replace(/\\leq|\\le/g, "≤")
    .replace(/\\geq|\\ge/g, "≥")
    .replace(/\\neq|\\ne/g, "≠")
    .replace(/\\infty/g, "∞")
    .replace(/\\sum/g, "∑")
    .replace(/\\alpha/g, "α")
    .replace(/\\beta/g, "β")
    .replace(/\\gamma/g, "γ")
    .replace(/\\pi/g, "π")
    .replace(/\\log/g, "log")
    .replace(/\\(?:left|right|quad|qquad|,|;|!)/g, "")
    .replace(/\\([A-Za-z]+)/g, "$1")
    .replace(/\{([^{}]+)\}/g, "$1");
}

function highlightCode(code: string, language: string): React.ReactNode[] {
  return tokenizeCode(code, language).map((token, index) =>
    token.kind === "plain" ? (
      <React.Fragment key={index}>{token.text}</React.Fragment>
    ) : (
      <span key={index} className={`wiki-tok wiki-tok-${token.kind}`}>
        {token.text}
      </span>
    ),
  );
}

function inlineMd(
  text: string,
  onWikiLink?: (articleId: string) => void,
  wikiTitles?: ReadonlyMap<string, string>,
): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let rest = text;
  let key = 0;
  const pushText = (t: string) => {
    if (t) parts.push(<React.Fragment key={key++}>{t}</React.Fragment>);
  };
  while (rest.length > 0) {
    const m = rest.match(
      /(\[[^\]]+\]\((https?:\/\/[^)\s]+\)))|(!\[[^\]]+\]\((https?:\/\/[^)\s]+)\))|(\[\[[^\]]+\]\])|(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\$[^$\n]+\$)/,
    );
    if (!m || m.index === undefined) {
      pushText(rest);
      break;
    }
    if (m.index > 0) pushText(rest.slice(0, m.index));
    const token = m[0];
    if (m[1] && m[2]) {
      parts.push(
        <a key={key++} href={m[2]} target="_blank" rel="noreferrer">
          {m[1].slice(1, m[1].lastIndexOf("]"))}
        </a>,
      );
    } else if (m[3] && m[4]) {
      parts.push(
        <img
          key={key++}
          className="wiki-image"
          src={m[4]}
          alt={m[3].slice(2, m[3].lastIndexOf("]"))}
          loading="lazy"
          referrerPolicy="no-referrer"
        />,
      );
    } else if (m[5]) {
      const inner = m[5].slice(2, -2);
      const separator = inner.indexOf("|");
      const id = (separator >= 0 ? inner.slice(0, separator) : inner).trim();
      const label =
        separator >= 0 ? inner.slice(separator + 1).trim() : (wikiTitles?.get(id) ?? id);
      const title = wikiTitles?.get(id) ?? label;
      parts.push(
        onWikiLink ? (
          <button
            key={key++}
            type="button"
            className="wiki-internal-link"
            onClick={() => onWikiLink(id)}
            title={title}
          >
            {label}
          </button>
        ) : (
          <span key={key++} className="wiki-internal-link" title={title}>
            {label}
          </span>
        ),
      );
    } else if (token.startsWith("`")) {
      parts.push(
        <code key={key++} className="wiki-inline-code">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**")) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*")) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("$")) {
      parts.push(
        <span key={key++} className="wiki-math-inline">
          {formatMath(token.slice(1, -1))}
        </span>,
      );
    } else {
      pushText(token);
    }
    rest = rest.slice(m.index + token.length);
  }
  return parts;
}

export function MarkdownView({ source, onWikiLink, wikiTitles }: MarkdownViewProps) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      i++;
      const code: string[] = [];
      while (i < lines.length && !(lines[i] ?? "").startsWith("```")) {
        code.push(lines[i] ?? "");
        i++;
      }
      if (i < lines.length) i++;
      const isDiagram = lang === "mermaid" || lang === "diagram";
      blocks.push(
        <div key={k++} className={isDiagram ? "wiki-diagram" : undefined}>
          {isDiagram && <div className="wiki-diagram-label">Sơ đồ Mermaid (mã nguồn)</div>}
          <pre className="wiki-code">
            <code data-lang={lang || undefined}>{highlightCode(code.join("\n"), lang)}</code>
          </pre>
        </div>,
      );
      continue;
    }
    if (line.trim() === "$$") {
      i++;
      const math: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim() !== "$$") {
        math.push(lines[i] ?? "");
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <div key={k++} className="wiki-math-block">
          {math.map((part, idx) => (
            <div key={idx}>{formatMath(part)}</div>
          ))}
        </div>,
      );
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1]?.length ?? 1;
      const text = h[2] ?? "";
      const Tag = `h${Math.min(6, level + 1)}` as "h2" | "h3" | "h4" | "h5";
      const id = headingId(text);
      blocks.push(
        <Tag key={k++} id={id || undefined}>
          {inlineMd(text, onWikiLink, wikiTitles)}
        </Tag>,
      );
      i++;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={k++}>
          {items.map((it, idx) => (
            <li key={idx}>{inlineMd(it, onWikiLink, wikiTitles)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={k++}>
          {items.map((it, idx) => (
            <li key={idx}>{inlineMd(it, onWikiLink, wikiTitles)}</li>
          ))}
        </ol>,
      );
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1] ?? "")) {
      const parseRow = (l: string) =>
        l
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .replace(/\\\|/g, "&#124;")
          .split("|")
          .map((c) => c.trim().replace(/&#124;/g, "|"));
      const headers = parseRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").includes("|") && (lines[i] ?? "").trim()) {
        rows.push(parseRow(lines[i] ?? ""));
        i++;
      }
      blocks.push(
        <div key={k++} className="wiki-table-wrap">
          <table className="wiki-table">
            <thead>
              <tr>
                {headers.map((hcell, idx) => (
                  <th key={idx}>{inlineMd(hcell, onWikiLink, wikiTitles)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci}>{inlineMd(c, onWikiLink, wikiTitles)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() &&
      !/^(#{1,4})\s+/.test(lines[i] ?? "") &&
      !(lines[i] ?? "").startsWith("```") &&
      !/^[-*]\s+/.test(lines[i] ?? "") &&
      !/^\d+\.\s+/.test(lines[i] ?? "") &&
      (lines[i] ?? "").trim() !== "$$"
    ) {
      para.push(lines[i] ?? "");
      i++;
    }
    blocks.push(<p key={k++}>{inlineMd(para.join(" "), onWikiLink, wikiTitles)}</p>);
  }
  return <div className="wiki-markdown">{blocks}</div>;
}

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractToc(source: string): Array<{ level: number; text: string; id: string }> {
  const out: Array<{ level: number; text: string; id: string }> = [];
  let inFence = false;
  for (const line of source.replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,3})\s+(.*)$/);
    if (m) {
      const text = (m[2] ?? "").trim();
      out.push({ level: m[1]?.length ?? 1, text, id: headingId(text) });
    }
  }
  return out;
}
