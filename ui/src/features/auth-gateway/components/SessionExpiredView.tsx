import { Link } from "@tanstack/react-router";
import { ArrowLeft, Clock, LogIn } from "lucide-react";
import { buildBffLoginUrl } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export interface SessionExpiredViewProps {
  returnUrl?: string;
}

export function SessionExpiredView({
  returnUrl = "/admin",
}: SessionExpiredViewProps) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-surface-canvas px-4 py-12 text-text-primary">
      <Card className="w-[min(36rem,calc(100vw-2rem))] border-status-warning/40 shadow-raised">
        <CardContent className="flex flex-col items-start gap-6 p-8">
          <div className="flex w-full items-center justify-between gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-pill bg-status-warning-bg text-status-warning">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="warning" className="font-mono tabular-nums">
              HTTP 401 · Session Expired
            </Badge>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary">
              Your session has expired
            </h1>
            <p className="text-sm leading-relaxed text-text-muted">
              For your security, your Duende BFF{" "}
              <code className="rounded bg-surface-chrome px-1.5 py-0.5 font-mono text-xs text-text-primary">
                __Host-
              </code>{" "}
              cookie session timed out. Sign in again to resume editing safely.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={buildBffLoginUrl(returnUrl)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-action-primary px-6 text-sm font-semibold text-action-primary-fg shadow-card transition-colors hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign in with OIDC
            </a>
            <Link
              to="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-pill border border-border-strong bg-transparent px-5 text-sm font-semibold text-text-primary transition-colors hover:bg-surface-chrome focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Public blog
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
