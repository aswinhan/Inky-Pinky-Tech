import { Fragment, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { parseMarkdownToAst } from "../../lib/markdown-ast";
import type { InlineNode, MarkdownBlockNode } from "../../types";
import { CalloutDirectiveCard } from "./CalloutDirectiveCard";
import { CodeStepperCard } from "./CodeStepperCard";
import { CompareToggleCard } from "./CompareToggleCard";
import { MermaidBlockCard } from "./MermaidBlockCard";
import { QuizDirectiveCard } from "./QuizDirectiveCard";

export interface MarkdownArticleRendererProps {
  markdown: string;
  onQuizComplete?: (isCorrect: boolean) => void;
  onCodeCopy?: () => void;
}

function renderInlineNodes(nodes: InlineNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${node.type}-${String(index)}`;
    switch (node.type) {
      case "text":
        return <Fragment key={key}>{node.value}</Fragment>;
      case "strong":
        return (
          <strong key={key} className="font-bold text-text-primary">
            {renderInlineNodes(node.children)}
          </strong>
        );
      case "em":
        return (
          <em key={key} className="italic">
            {renderInlineNodes(node.children)}
          </em>
        );
      case "code":
        return (
          <code
            key={key}
            className="rounded-md border border-border-subtle bg-surface-chrome px-1.5 py-0.5 font-mono text-[0.9em] text-text-primary"
          >
            {node.value}
          </code>
        );
      case "link":
        return (
          <a
            key={key}
            href={node.href}
            className="font-semibold text-text-primary underline decoration-action-primary decoration-2 underline-offset-2 hover:bg-action-primary/20"
          >
            {renderInlineNodes(node.children)}
          </a>
        );
    }
  });
}

function CodeBlockCard({
  language,
  filename,
  code,
  onCopy,
}: {
  language: string;
  filename?: string;
  code: string;
  onCopy?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (): void => {
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      onCopy?.();
      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    });
  };

  return (
    <div className="overflow-x-clip rounded-card-lg border border-border-subtle bg-surface-code text-text-on-code shadow-card">
      <div className="flex items-center justify-between gap-2 border-b border-text-on-footer-muted/20 px-4 py-2.5">
        <span className="font-mono text-xs font-semibold text-text-on-footer-muted">
          {filename ?? language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code block"
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-pill border border-text-on-footer-muted/30 px-2.5 text-xs font-semibold text-text-on-code hover:bg-action-primary hover:text-action-primary-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed sm:text-sm">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderBlockNode(
  block: MarkdownBlockNode,
  index: number,
  onQuizComplete?: (isCorrect: boolean) => void,
  onCodeCopy?: () => void,
): ReactNode {
  const key = `${block.type}-${String(index)}`;
  switch (block.type) {
    case "heading": {
      if (block.level === 1) {
        return (
          <h1
            key={key}
            id={block.id}
            className="scroll-mt-24 font-display text-3xl font-extrabold tracking-tight text-text-primary lg:text-4xl"
          >
            {renderInlineNodes(block.children)}
          </h1>
        );
      }
      if (block.level === 2) {
        return (
          <h2
            key={key}
            id={block.id}
            className="mt-4 scroll-mt-24 font-display text-2xl font-bold tracking-tight text-text-primary"
          >
            {renderInlineNodes(block.children)}
          </h2>
        );
      }
      if (block.level === 3) {
        return (
          <h3
            key={key}
            id={block.id}
            className="mt-2 scroll-mt-24 font-display text-xl font-bold text-text-primary"
          >
            {renderInlineNodes(block.children)}
          </h3>
        );
      }
      return (
        <h4
          key={key}
          id={block.id}
          className="scroll-mt-24 font-display text-lg font-bold text-text-primary"
        >
          {renderInlineNodes(block.children)}
        </h4>
      );
    }
    case "paragraph":
      return (
        <p key={key} className="text-[17px] leading-relaxed text-text-primary">
          {renderInlineNodes(block.children)}
        </p>
      );
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="rounded-r-xl border-l-4 border-l-action-primary bg-surface-chrome px-5 py-3.5 text-base italic text-text-primary"
        >
          {renderInlineNodes(block.children)}
        </blockquote>
      );
    case "list":
      return block.ordered ? (
        <ol
          key={key}
          className="flex list-decimal flex-col gap-2 pl-6 text-[17px] leading-relaxed text-text-primary"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>{renderInlineNodes(item)}</li>
          ))}
        </ol>
      ) : (
        <ul
          key={key}
          className="flex list-disc flex-col gap-2 pl-6 text-[17px] leading-relaxed text-text-primary"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>{renderInlineNodes(item)}</li>
          ))}
        </ul>
      );
    case "hr":
      return <hr key={key} className="my-2 border-border-subtle" />;
    case "code":
      return (
        <CodeBlockCard
          key={key}
          language={block.language}
          filename={block.filename}
          code={block.code}
          onCopy={onCodeCopy}
        />
      );
    case "mermaid":
      return <MermaidBlockCard key={key} code={block.code} />;
    case "quiz":
      return (
        <QuizDirectiveCard
          key={key}
          data={block.data}
          onComplete={onQuizComplete}
        />
      );
    case "steps":
      return (
        <CodeStepperCard key={key} data={block.data} onCopy={onCodeCopy} />
      );
    case "compare":
      return <CompareToggleCard key={key} data={block.data} />;
    case "callout":
      return <CalloutDirectiveCard key={key} data={block.data} />;
  }
}

/**
 * Renders GFM Markdown and whitelisted interactive directives safely via React AST.
 * Zero raw HTML or dangerouslySetInnerHTML execution (ADR-0003).
 */
export function MarkdownArticleRenderer({
  markdown,
  onQuizComplete,
  onCodeCopy,
}: MarkdownArticleRendererProps) {
  const blocks = parseMarkdownToAst(markdown);

  return (
    <div className="flex flex-col gap-6">
      {blocks.map((block, index) =>
        renderBlockNode(block, index, onQuizComplete, onCodeCopy),
      )}
    </div>
  );
}
