import { useState } from "react";
import { AlertTriangle, CheckCircle2, GitCompareArrows } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CompareDirectiveData } from "../../types";

export interface CompareToggleCardProps {
  data: CompareDirectiveData;
}

/**
 * Interactive Compare Toggle (`:::compare`).
 * Segmented M3 pill toggle switching "Anti-Pattern (Avoid)" vs. "Clean Slice Pro".
 */
export function CompareToggleCard({ data }: CompareToggleCardProps) {
  const [selected, setSelected] = useState<"anti" | "pro">("pro");
  const current = selected === "anti" ? data.antiPattern : data.recommended;

  return (
    <section
      aria-label={data.title}
      className="rounded-card-lg border border-border-subtle bg-surface-card p-5 shadow-card lg:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="h-4.5 w-4.5 text-action-primary" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-text-primary">
            {data.title}
          </h3>
        </div>

        <div
          role="tablist"
          aria-label="Pattern comparison mode"
          className="inline-flex w-fit items-center gap-1 rounded-pill border border-border-subtle bg-surface-chrome p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selected === "anti"}
            onClick={() => {
              setSelected("anti");
            }}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              selected === "anti"
                ? "bg-status-danger-bg text-status-danger shadow-card"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {data.antiPattern.label}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selected === "pro"}
            onClick={() => {
              setSelected("pro");
            }}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              selected === "pro"
                ? "bg-action-primary text-action-primary-fg shadow-card"
                : "text-text-muted hover:text-text-primary",
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {data.recommended.label}
          </button>
        </div>
      </div>

      <div role="tabpanel" className="flex flex-col gap-3">
        <div
          className={cn(
            "overflow-x-auto rounded-xl border bg-surface-code p-4 text-text-on-code",
            selected === "anti"
              ? "border-status-danger/60"
              : "border-status-success/60",
          )}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wide text-text-on-footer-muted">
              {current.language}
            </span>
            <span
              className={cn(
                "rounded-pill px-2.5 py-0.5 text-[11px] font-bold",
                selected === "anti"
                  ? "bg-status-danger-bg text-status-danger"
                  : "bg-status-success-bg text-status-success",
              )}
            >
              {selected === "anti" ? "Avoid" : "Recommended"}
            </span>
          </div>
          <pre className="font-mono text-xs leading-relaxed sm:text-sm">
            <code>{current.code}</code>
          </pre>
        </div>

        <p className="rounded-xl border border-border-subtle bg-surface-canvas px-4 py-3 text-sm text-text-primary">
          {current.summary}
        </p>
      </div>
    </section>
  );
}
