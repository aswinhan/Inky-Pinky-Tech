import { useState } from "react";
import { CheckCircle2, CircleHelp, RotateCcw, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { QuizDirectiveData } from "../../types";

export interface QuizDirectiveCardProps {
  data: QuizDirectiveData;
  variant?: "surface" | "navy";
  onComplete?: (isCorrect: boolean) => void;
}

/**
 * Interactive Quiz Directive (`:::quiz`).
 * Amber top accent, tappable M3 option cards, instant feedback banner + mastery counter.
 */
export function QuizDirectiveCard({
  data,
  variant = "surface",
  onComplete,
}: QuizDirectiveCardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [mastered, setMastered] = useState(false);

  const selectedOption = data.options.find((opt) => opt.id === selectedId) ?? null;
  const isAnswered = selectedOption !== null;
  const isCorrect = selectedOption?.isCorrect ?? false;
  const isNavy = variant === "navy";

  const handleSelect = (optionId: string): void => {
    const option = data.options.find((item) => item.id === optionId);
    if (!option) {
      return;
    }
    setSelectedId(optionId);
    setAttempts((prev) => prev + 1);
    if (option.isCorrect) {
      setMastered(true);
    }
    onComplete?.(option.isCorrect);
  };

  const handleReset = (): void => {
    setSelectedId(null);
  };

  return (
    <section
      aria-label={data.title}
      className={cn(
        "overflow-x-clip rounded-card-lg border border-border-subtle border-t-4 border-t-action-primary p-5 shadow-card lg:p-6",
        isNavy
          ? "bg-surface-code text-text-on-code"
          : "bg-surface-card text-text-primary",
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg">
            <CircleHelp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                isNavy ? "text-text-on-footer-muted" : "text-text-muted",
              )}
            >
              {data.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={mastered ? "success" : "accent"} className="font-mono tabular-nums">
            {mastered ? "1/1 Mastered" : "0/1 Mastered"}
          </Badge>
          {attempts > 0 ? (
            <span
              className={cn(
                "font-mono text-xs tabular-nums",
                isNavy ? "text-text-on-footer-muted" : "text-text-muted",
              )}
            >
              {attempts} {attempts === 1 ? "try" : "tries"}
            </span>
          ) : null}
        </div>
      </div>

      <p
        className={cn(
          "mb-4 font-display text-lg font-bold leading-snug",
          isNavy ? "text-text-on-code" : "text-text-primary",
        )}
      >
        {data.question}
      </p>

      <div className="grid gap-2.5">
        {data.options.map((option, idx) => {
          const isSelected = selectedId === option.id;
          const letter = String.fromCharCode(65 + idx);
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                handleSelect(option.id);
              }}
              aria-pressed={isSelected}
              className={cn(
                "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                isNavy
                  ? "border-text-on-footer-muted/25 bg-surface-footer/70 text-text-on-code hover:border-action-primary"
                  : "border-border-subtle bg-surface-canvas text-text-primary hover:border-action-primary hover:bg-surface-chrome",
                isSelected &&
                  option.isCorrect &&
                  "border-status-success bg-status-success-bg text-text-primary",
                isSelected &&
                  !option.isCorrect &&
                  "border-status-danger bg-status-danger-bg text-text-primary",
              )}
            >
              <span
                className={cn(
                  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-pill font-mono text-xs font-bold",
                  isSelected && option.isCorrect
                    ? "bg-status-success text-action-secondary-fg"
                    : isSelected && !option.isCorrect
                      ? "bg-status-danger text-action-secondary-fg"
                      : "bg-action-primary text-action-primary-fg",
                )}
              >
                {letter}
              </span>
              <span className="flex-1">{option.label}</span>
              {isSelected && option.isCorrect ? (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-status-success"
                  aria-hidden="true"
                />
              ) : null}
              {isSelected && !option.isCorrect ? (
                <XCircle
                  className="h-5 w-5 shrink-0 text-status-danger"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {isAnswered ? (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "mt-4 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between",
            isCorrect
              ? "border-status-success/40 bg-status-success-bg text-text-primary"
              : "border-status-danger/40 bg-status-danger-bg text-text-primary",
          )}
        >
          <div className="flex flex-col gap-1">
            <p className="font-display text-sm font-bold">
              {isCorrect ? "Spot on! Checkpoint complete." : "Not quite — try again."}
            </p>
            <p className="text-sm text-text-primary">{data.explanation}</p>
          </div>
          {!isCorrect ? (
            <Button
              variant="tonal"
              size="sm"
              onClick={handleReset}
              className="shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
