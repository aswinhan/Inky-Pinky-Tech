import type {
  CalloutDirectiveData,
  CodeStepItem,
  CodeStepperData,
  CompareDirectiveData,
  InlineNode,
  MarkdownBlockNode,
  QuizDirectiveData,
  QuizOption,
  TocHeading,
} from "../types";

/**
 * Converts a heading string into a stable URL anchor slug.
 */
export function slugifyHeading(text: string): string {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return normalized.length > 0 ? normalized : "section";
}

/**
 * Blocks dangerous URL schemes (javascript:, data:, vbscript:) in Markdown links.
 */
export function sanitizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) {
    return "#";
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:"
    ) {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}

/**
 * Strips raw HTML tags and inline event handler payloads so Markdown never
 * executes arbitrary markup (ADR-0003). Output is ALWAYS rendered as React elements.
 */
export function stripRawHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<\/?[a-z][^>]*>/gi, "");
}

/**
 * Parses safe inline Markdown tokens: code spans, links, bold, italic, and plain text.
 */
export function parseInlineMarkdown(raw: string): InlineNode[] {
  const source = stripRawHtml(raw);
  const nodes: InlineNode[] = [];
  let cursor = 0;

  while (cursor < source.length) {
    // Inline code: `code`
    if (source[cursor] === "`") {
      const end = source.indexOf("`", cursor + 1);
      if (end !== -1) {
        nodes.push({ type: "code", value: source.slice(cursor + 1, end) });
        cursor = end + 1;
        continue;
      }
    }

    // Link: [label](url)
    if (source[cursor] === "[") {
      const closeBracket = source.indexOf("]", cursor + 1);
      if (closeBracket !== -1 && source[closeBracket + 1] === "(") {
        const closeParen = source.indexOf(")", closeBracket + 2);
        if (closeParen !== -1) {
          const label = source.slice(cursor + 1, closeBracket);
          const rawHref = source.slice(closeBracket + 2, closeParen);
          nodes.push({
            type: "link",
            href: sanitizeUrl(rawHref),
            children: parseInlineMarkdown(label),
          });
          cursor = closeParen + 1;
          continue;
        }
      }
    }

    // Bold: **text**
    if (source.startsWith("**", cursor)) {
      const end = source.indexOf("**", cursor + 2);
      if (end !== -1) {
        nodes.push({
          type: "strong",
          children: parseInlineMarkdown(source.slice(cursor + 2, end)),
        });
        cursor = end + 2;
        continue;
      }
    }

    // Italic: *text*
    if (source[cursor] === "*") {
      const end = source.indexOf("*", cursor + 1);
      if (end !== -1 && end > cursor + 1) {
        nodes.push({
          type: "em",
          children: parseInlineMarkdown(source.slice(cursor + 1, end)),
        });
        cursor = end + 1;
        continue;
      }
    }

    // Consume plain text until next special token
    let next = cursor + 1;
    while (
      next < source.length &&
      source[next] !== "`" &&
      source[next] !== "[" &&
      source[next] !== "*"
    ) {
      next += 1;
    }
    nodes.push({ type: "text", value: source.slice(cursor, next) });
    cursor = next;
  }

  return nodes;
}

function parseAttributes(rawAttr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern = /([a-zA-Z0-9_-]+)\s*=\s*"([^"]*)"/g;
  let match = attrPattern.exec(rawAttr);
  while (match !== null) {
    const key = match[1];
    const value = match[2];
    if (key !== undefined && value !== undefined) {
      attrs[key] = stripRawHtml(value);
    }
    match = attrPattern.exec(rawAttr);
  }
  return attrs;
}

function parseQuizDirective(
  attrs: Record<string, string>,
  bodyLines: string[],
): QuizDirectiveData {
  const title = attrs.title ?? "Interactive Checkpoint";
  let question = attrs.question ?? "";
  let explanation = attrs.explanation ?? "";
  const options: QuizOption[] = [];

  for (const rawLine of bodyLines) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    if (/^question:/i.test(line)) {
      question = stripRawHtml(line.replace(/^question:/i, "").trim());
      continue;
    }
    if (/^explanation:/i.test(line)) {
      explanation = stripRawHtml(line.replace(/^explanation:/i, "").trim());
      continue;
    }
    const optionMatch = /^-\s*\[([ xX])\]\s*(.+)$/.exec(line);
    if (optionMatch) {
      const marker = optionMatch[1] ?? " ";
      const label = stripRawHtml((optionMatch[2] ?? "").trim());
      options.push({
        id: `opt-${String(options.length + 1)}`,
        label,
        isCorrect: marker.toLowerCase() === "x",
      });
      continue;
    }
    if (!question) {
      question = stripRawHtml(line);
    }
  }

  return {
    title,
    question: question || "Test your understanding of this concept.",
    options,
    explanation:
      explanation || "Review the highlighted section above to reinforce this pattern.",
  };
}

function parseStepsDirective(
  attrs: Record<string, string>,
  bodyLines: string[],
): CodeStepperData {
  const title = attrs.title ?? "Step-by-Step Code Walkthrough";
  const filename = attrs.file ?? attrs.filename ?? "Program.cs";
  let language = attrs.lang ?? attrs.language ?? "text";
  const codeLines: string[] = [];
  const steps: CodeStepItem[] = [];
  let inFence = false;

  for (const line of bodyLines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      if (!inFence) {
        const fenceLang = trimmed.slice(3).trim();
        if (fenceLang.length > 0 && !attrs.lang && !attrs.language) {
          language = fenceLang;
        }
        inFence = true;
      } else {
        inFence = false;
      }
      continue;
    }
    if (inFence) {
      codeLines.push(line);
      continue;
    }

    // Step syntax: - lines=1-3 | Label | Explanation
    const stepMatch =
      /^-\s*lines\s*=\s*(\d+)(?:\s*-\s*(\d+))?\s*\|\s*([^|]+)\|\s*(.+)$/i.exec(
        trimmed,
      );
    if (stepMatch) {
      const startLine = Number.parseInt(stepMatch[1] ?? "1", 10);
      const endLine = Number.parseInt(stepMatch[2] ?? stepMatch[1] ?? "1", 10);
      steps.push({
        id: `step-${String(steps.length + 1)}`,
        label: stripRawHtml((stepMatch[3] ?? "").trim()),
        startLine: Number.isNaN(startLine) ? 1 : startLine,
        endLine: Number.isNaN(endLine) ? startLine : endLine,
        explanation: stripRawHtml((stepMatch[4] ?? "").trim()),
      });
    }
  }

  return {
    title,
    filename,
    language,
    code: codeLines.join("\n"),
    steps,
  };
}

function parseCompareDirective(
  attrs: Record<string, string>,
  bodyLines: string[],
): CompareDirectiveData {
  const title = attrs.title ?? "Pattern Comparison";
  let mode: "anti" | "pro" = "anti";
  let antiLang = attrs.lang ?? "csharp";
  let proLang = attrs.lang ?? "csharp";
  let antiSummary = "Common pitfall that hurts maintainability or security.";
  let proSummary = "Clean Slice approach with strict boundaries and type safety.";
  const antiLines: string[] = [];
  const proLines: string[] = [];
  let inFence = false;

  for (const line of bodyLines) {
    const trimmed = line.trim();
    if (/^###?\s*(anti|avoid|before)/i.test(trimmed)) {
      mode = "anti";
      continue;
    }
    if (/^###?\s*(pro|clean|after|recommended)/i.test(trimmed)) {
      mode = "pro";
      continue;
    }
    if (trimmed.startsWith("```")) {
      if (!inFence) {
        const fenceLang = trimmed.slice(3).trim();
        if (fenceLang.length > 0) {
          if (mode === "anti") {
            antiLang = fenceLang;
          } else {
            proLang = fenceLang;
          }
        }
        inFence = true;
      } else {
        inFence = false;
      }
      continue;
    }
    if (inFence) {
      if (mode === "anti") {
        antiLines.push(line);
      } else {
        proLines.push(line);
      }
      continue;
    }
    if (trimmed.length > 0) {
      if (mode === "anti") {
        antiSummary = stripRawHtml(trimmed);
      } else {
        proSummary = stripRawHtml(trimmed);
      }
    }
  }

  return {
    title,
    antiPattern: {
      label: attrs.antiLabel ?? "Anti-Pattern (Avoid)",
      language: antiLang,
      code: antiLines.join("\n"),
      summary: antiSummary,
    },
    recommended: {
      label: attrs.proLabel ?? "Clean Slice Pro",
      language: proLang,
      code: proLines.join("\n"),
      summary: proSummary,
    },
  };
}

function parseCalloutDirective(
  kind: "tip" | "warning" | "takeaway",
  attrs: Record<string, string>,
  bodyLines: string[],
): CalloutDirectiveData {
  const defaults: Record<"tip" | "warning" | "takeaway", string> = {
    tip: "Pro Tip",
    warning: "Watch Out",
    takeaway: "Key Takeaway",
  };
  return {
    kind,
    title: attrs.title ?? defaults[kind],
    body: stripRawHtml(bodyLines.join(" ").trim()),
  };
}

/**
 * Parses GFM Markdown + our 6 whitelisted container directives into a safe AST.
 * Raw HTML is neutralized and zero JSX/eval execution occurs (ADR-0003).
 */
export function parseMarkdownToAst(markdown: string): MarkdownBlockNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlockNode[] = [];
  const usedHeadingIds = new Map<string, number>();

  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index] ?? "";
    const trimmed = rawLine.trim();

    if (trimmed.length === 0) {
      index += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }

    // Whitelisted container directive: :::quiz / :::steps / :::compare / :::tip / :::warning / :::takeaway
    const directiveMatch = /^:::(quiz|steps|compare|tip|warning|takeaway)(?:\s+(.*))?$/.exec(
      trimmed,
    );
    if (directiveMatch) {
      const kind = directiveMatch[1] ?? "tip";
      const attrs = parseAttributes(directiveMatch[2] ?? "");
      const bodyLines: string[] = [];
      index += 1;
      while (index < lines.length) {
        const inner = lines[index] ?? "";
        if (inner.trim() === ":::") {
          index += 1;
          break;
        }
        bodyLines.push(inner);
        index += 1;
      }

      if (kind === "quiz") {
        blocks.push({ type: "quiz", data: parseQuizDirective(attrs, bodyLines) });
      } else if (kind === "steps") {
        blocks.push({ type: "steps", data: parseStepsDirective(attrs, bodyLines) });
      } else if (kind === "compare") {
        blocks.push({ type: "compare", data: parseCompareDirective(attrs, bodyLines) });
      } else if (kind === "tip" || kind === "warning" || kind === "takeaway") {
        blocks.push({
          type: "callout",
          data: parseCalloutDirective(kind, attrs, bodyLines),
        });
      }
      continue;
    }

    // Fenced code block (including mermaid)
    if (trimmed.startsWith("```")) {
      const header = trimmed.slice(3).trim();
      const [langPart, ...rest] = header.split(/\s+/);
      const language = langPart && langPart.length > 0 ? langPart.toLowerCase() : "text";
      const filenameMatch = /file(?:name)?="?([^"\s]+)"?/i.exec(rest.join(" "));
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length) {
        const inner = lines[index] ?? "";
        if (inner.trim().startsWith("```")) {
          index += 1;
          break;
        }
        codeLines.push(inner);
        index += 1;
      }
      const code = codeLines.join("\n");
      if (language === "mermaid") {
        blocks.push({ type: "mermaid", code });
      } else {
        blocks.push({
          type: "code",
          language,
          filename: filenameMatch?.[1],
          code,
        });
      }
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1] ?? "#";
      const level = Math.min(4, Math.max(1, hashes.length)) as 1 | 2 | 3 | 4;
      const cleanText = stripRawHtml((headingMatch[2] ?? "").trim());
      const baseSlug = slugifyHeading(cleanText);
      const count = usedHeadingIds.get(baseSlug) ?? 0;
      usedHeadingIds.set(baseSlug, count + 1);
      const id = count === 0 ? baseSlug : `${baseSlug}-${String(count + 1)}`;

      blocks.push({
        type: "heading",
        level,
        id,
        text: cleanText,
        children: parseInlineMarkdown(cleanText),
      });
      index += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith(">")) {
        quoteLines.push((lines[index] ?? "").trim().replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push({
        type: "blockquote",
        children: parseInlineMarkdown(quoteLines.join(" ")),
      });
      continue;
    }

    // Unordered or ordered list
    if (/^([-*+]|\d+\.)\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed);
      const items: InlineNode[][] = [];
      while (index < lines.length) {
        const lineText = (lines[index] ?? "").trim();
        const match = ordered
          ? /^\d+\.\s+(.+)$/.exec(lineText)
          : /^[-*+]\s+(.+)$/.exec(lineText);
        if (!match) {
          break;
        }
        items.push(parseInlineMarkdown(match[1] ?? ""));
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    // Paragraph (consume until blank line or block starter)
    const paraLines: string[] = [];
    while (index < lines.length) {
      const candidate = (lines[index] ?? "").trim();
      if (
        candidate.length === 0 ||
        candidate.startsWith("```") ||
        candidate.startsWith(":::") ||
        candidate.startsWith("#") ||
        candidate.startsWith(">") ||
        /^([-*+]|\d+\.)\s+/.test(candidate)
      ) {
        break;
      }
      paraLines.push(candidate);
      index += 1;
    }
    const cleanParagraph = stripRawHtml(paraLines.join(" ").trim());
    if (cleanParagraph.length > 0) {
      blocks.push({
        type: "paragraph",
        children: parseInlineMarkdown(cleanParagraph),
      });
    }
  }

  return blocks;
}

/**
 * Extracts level 2 & 3 headings from parsed AST for the sticky Table of Contents.
 */
export function extractTocHeadings(blocks: MarkdownBlockNode[]): TocHeading[] {
  const headings: TocHeading[] = [];
  for (const block of blocks) {
    if (block.type === "heading" && (block.level === 2 || block.level === 3)) {
      headings.push({
        id: block.id,
        text: block.text,
        level: block.level,
      });
    }
  }
  return headings;
}
