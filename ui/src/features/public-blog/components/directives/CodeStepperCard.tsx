import { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CodeStepperData } from "../../types";

export interface CodeStepperCardProps {
  data: CodeStepperData;
  onCopy?: () => void;
}

/**
 * Interactive Code Stepper (`:::steps`).
 * Deep Navy `#14213D` container, filename tab, copy button, clickable Amber/Navy
 * step pills highlighting exact code line ranges with bottom Linen explanation strip.
 */
export function CodeStepperCard({ data, onCopy }: CodeStepperCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const lines = data.code.split("\n");
  const activeStep = data.steps[activeIndex] ?? null;

  const handleCopy = (): void => {
    void navigator.clipboard.writeText(data.code).then(() => {
      setCopied(true);
      onCopy?.();
      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    });
  };

  return (
    <section
      aria-label={data.title}
      className="overflow-x-clip rounded-card-lg border border-border-subtle bg-surface-code text-text-on-code shadow-raised"
    >
      {/* Top chrome bar with filename tab + copy button */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-text-on-footer-muted/20 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-footer px-3 py-1 font-mono text-xs font-semibold text-text-on-code">
            <FileCode2 className="h-3.5 w-3.5 text-action-primary" aria-hidden="true" />
            <span className="truncate">{data.filename}</span>
          </span>
          <span className="hidden text-xs font-medium text-text-on-footer-muted sm:inline">
            {data.title}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy code from ${data.filename}`}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill border border-text-on-footer-muted/30 px-3 text-xs font-semibold text-text-on-code transition-colors hover:bg-action-primary hover:text-action-primary-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Clickable Amber / Navy step pills */}
      {data.steps.length > 0 ? (
        <div
          role="tablist"
          aria-label="Code walkthrough steps"
          className="flex flex-wrap items-center gap-2 border-b border-text-on-footer-muted/15 px-4 py-2.5"
        >
          {data.steps.map((step, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveIndex(index);
                }}
                className={cn(
                  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary",
                  isActive
                    ? "bg-action-primary text-action-primary-fg shadow-card"
                    : "border border-text-on-footer-muted/25 bg-surface-footer text-text-on-footer-muted hover:text-text-on-code",
                )}
              >
                <span className="font-mono tabular-nums">{index + 1}.</span>
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Highlighted code viewport */}
      <div className="overflow-x-auto py-3">
        <pre className="min-w-full font-mono text-xs leading-relaxed sm:text-sm">
          <code>
            {lines.map((line, idx) => {
              const lineNumber = idx + 1;
              const isHighlighted =
                activeStep !== null &&
                lineNumber >= activeStep.startLine &&
                lineNumber <= activeStep.endLine;
              return (
                <div
                  key={lineNumber}
                  data-line={lineNumber}
                  data-highlighted={isHighlighted ? "true" : "false"}
                  className={cn(
                    "flex gap-4 border-l-4 px-4 py-0.5 transition-colors",
                    isHighlighted
                      ? "border-l-action-primary bg-action-primary/15 text-text-on-code"
                      : "border-l-transparent text-text-on-footer-muted",
                  )}
                >
                  <span className="w-7 shrink-0 select-none text-right font-mono text-xs text-text-on-footer-muted/70 tabular-nums">
                    {lineNumber}
                  </span>
                  <span className="whitespace-pre">{line || " "}</span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>

      {/* Bottom Linen explanation strip */}
      {activeStep ? (
        <div
          role="tabpanel"
          className="border-t border-border-subtle bg-surface-canvas px-5 py-3.5 text-text-primary"
        >
          <p className="font-mono text-xs font-semibold text-text-muted tabular-nums">
            Lines {activeStep.startLine}
            {activeStep.endLine > activeStep.startLine
              ? `–${String(activeStep.endLine)}`
              : ""}{" "}
            · {activeStep.label}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-text-primary">
            {activeStep.explanation}
          </p>
        </div>
      ) : null}
    </section>
  );
}
