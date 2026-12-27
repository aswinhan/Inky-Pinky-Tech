import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, LogIn, ShieldOff } from "lucide-react";
import { buildBffLoginUrl } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export interface AccessDeniedViewProps {
  traceId?: string;
  requiredRole?: string;
  returnTo?: string;
}

export function AccessDeniedView({
  traceId = "00-403-rbac-forbidden",
  requiredRole = "TenantAdmin or ContentEditor",
  returnTo = "/",
}: AccessDeniedViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyTraceId = (): void => {
    void navigator.clipboard.writeText(traceId).then(() => {
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    });
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-surface-canvas px-4 py-12 text-text-primary">
      <Card className="w-[min(36rem,calc(100vw-2rem))] border-status-danger/40 shadow-raised">
        <CardContent className="flex flex-col items-start gap-6 p-8">
          <div className="flex w-full items-center justify-between gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-pill bg-status-danger-bg text-status-danger">
              <ShieldOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="danger" className="font-mono tabular-nums">
              HTTP 403 · RBAC Forbidden
            </Badge>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary">
              Access denied
            </h1>
            <p className="text-sm leading-relaxed text-text-muted">
              Your authenticated session does not have the required permissions
              to view this Admin CMS area. Required role:{" "}
              <span className="font-semibold text-text-primary">
                {requiredRole}
              </span>
              .
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-xs font-semibold text-text-muted">
                traceId
              </span>
              <code className="truncate font-mono text-xs text-text-primary tabular-nums">
                {traceId}
              </code>
            </div>
            <Button
              variant="tonal"
              size="sm"
              onClick={handleCopyTraceId}
              aria-label="Copy trace ID"
            >
              {copied ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-status-success"
                    aria-hidden="true"
                  />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={returnTo}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-pill bg-action-primary px-5 text-sm font-semibold text-action-primary-fg shadow-card transition-colors hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to public blog
            </Link>
            <a
              href={buildBffLoginUrl("/admin")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-pill border border-border-strong bg-transparent px-5 text-sm font-semibold text-text-primary transition-colors hover:bg-surface-chrome focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Switch account
            </a>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
