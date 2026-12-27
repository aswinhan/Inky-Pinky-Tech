import { useState, type ReactNode } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Inbox,
  Lock,
  RotateCcw,
} from "lucide-react";
import { ApiProblemError } from "@/lib/problem-details";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export interface EmptyStateConfig {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface QueryViewProps<TData> {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  data: TData | undefined;
  isEmpty?: (data: TData) => boolean;
  onRetry?: () => void;
  loadingSkeleton?: ReactNode;
  emptyState?: EmptyStateConfig;
  forbiddenTitle?: string;
  forbiddenDescription?: string;
  children: (data: TData) => ReactNode;
}

function DefaultSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className="flex flex-col gap-3"
    >
      <div className="h-12 w-full animate-pulse rounded-card bg-surface-chrome" />
      <div className="h-24 w-full animate-pulse rounded-card bg-surface-chrome" />
      <div className="h-24 w-full animate-pulse rounded-card bg-surface-chrome" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}

function TraceIdCopy({ traceId }: { traceId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (): void => {
    void navigator.clipboard.writeText(traceId).then(() => {
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    });
  };

  return (
    <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-surface-chrome px-3 py-1.5">
      <span className="text-xs font-semibold text-text-muted">traceId:</span>
      <code className="truncate font-mono text-xs text-text-primary tabular-nums">
        {traceId}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy trace ID"
        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-pill border border-border-subtle bg-surface-card px-2.5 text-xs font-semibold text-text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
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
  );
}

/**
 * Enforces the 5-State UI Completeness Contract (DESIGN.md & Pillar 2):
 * 1. Loading (geometry-matched skeleton)
 * 2. RBAC Forbidden (403 ProblemDetails)
 * 3. Error (RFC 9457 ProblemDetails + copyable traceId + retry)
 * 4. Empty (headline + 1 sentence + 1 CTA)
 * 5. Populated (children render function)
 */
export function QueryView<TData>({
  isLoading,
  isError,
  error,
  data,
  isEmpty,
  onRetry,
  loadingSkeleton,
  emptyState = {
    title: "Nothing here yet",
    description: "Once items are created, they will appear in this view.",
  },
  forbiddenTitle = "Access restricted",
  forbiddenDescription = "Your current role does not have permission to view this resource.",
  children,
}: QueryViewProps<TData>) {
  // State 1: Loading
  if (isLoading) {
    return <>{loadingSkeleton ?? <DefaultSkeleton />}</>;
  }

  // State 2 & 3: Error / RBAC Forbidden
  if (isError) {
    const problemError = error instanceof ApiProblemError ? error : null;

    if (problemError?.isForbidden) {
      return (
        <Card role="alert" className="border-status-warning/50">
          <CardContent className="flex flex-col items-start gap-4 p-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-pill bg-status-warning-bg text-status-warning">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-lg font-bold text-text-primary">
                {forbiddenTitle}
              </h3>
              <p className="max-w-prose text-sm text-text-muted">
                {problemError.problem.detail ?? forbiddenDescription}
              </p>
            </div>
            {problemError.traceId ? (
              <TraceIdCopy traceId={problemError.traceId} />
            ) : null}
          </CardContent>
        </Card>
      );
    }

    const title = problemError?.problem.title ?? "Unable to load data";
    const detail =
      problemError?.problem.detail ??
      (error instanceof Error ? error.message : "Please try again in a moment.");
    const traceId = problemError?.traceId;
    const statusLabel = problemError ? `HTTP ${String(problemError.status)}` : null;

    return (
      <Card role="alert" className="border-status-danger/50">
        <CardContent className="flex flex-col items-start gap-4 p-6">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-pill bg-status-danger-bg text-status-danger">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <h3 className="font-display text-lg font-bold text-text-primary">
                {title}
              </h3>
              {statusLabel ? (
                <span className="font-mono text-xs font-semibold text-status-danger tabular-nums">
                  {statusLabel}
                  {problemError?.errorCode ? ` · ${problemError.errorCode}` : ""}
                </span>
              ) : null}
            </div>
          </div>
          <p className="max-w-prose text-sm text-text-muted">{detail}</p>
          <div className="flex flex-wrap items-center gap-3">
            {traceId ? <TraceIdCopy traceId={traceId} /> : null}
            {onRetry ? (
              <Button variant="tonal" size="sm" onClick={onRetry}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Retry
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  }

  // State 4: Empty
  const hasNoData =
    data === undefined ||
    (Array.isArray(data) && data.length === 0) ||
    (isEmpty !== undefined && isEmpty(data));

  if (hasNoData) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-pill bg-surface-chrome text-text-muted">
            <Inbox className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="flex max-w-md flex-col gap-1">
            <h3 className="font-display text-lg font-bold text-text-primary">
              {emptyState.title}
            </h3>
            <p className="text-sm text-text-muted">{emptyState.description}</p>
          </div>
          {emptyState.actionLabel && emptyState.onAction ? (
            <Button variant="primary" size="md" onClick={emptyState.onAction}>
              {emptyState.actionLabel}
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  // State 5: Populated
  return <>{children(data)}</>;
}
