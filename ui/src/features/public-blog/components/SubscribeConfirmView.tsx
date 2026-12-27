import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface SubscribeConfirmViewProps {
  token?: string;
}

/**
 * Page 14 — Double Opt-In Confirmation (`/subscribe/confirm`).
 */
export function SubscribeConfirmView({ token }: SubscribeConfirmViewProps) {
  const hasToken = Boolean(token && token.length > 0);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 py-8">
      <Card className="border-t-4 border-t-action-primary">
        <CardHeader className="items-center text-center">
          <div className="mb-2 inline-flex h-14 w-14 items-center justify-center rounded-pill bg-status-success-bg text-status-success">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <Badge variant={hasToken ? "success" : "warning"}>
            {hasToken ? "Subscription Confirmed" : "Confirmation Link Needed"}
          </Badge>
          <CardTitle className="text-2xl">
            {hasToken
              ? "Welcome to Inky Pinky Tech!"
              : "Check your inbox for your confirmation link"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-5 text-center">
          <p className="text-sm leading-relaxed text-text-muted">
            {hasToken
              ? "Your email address is verified. Expect one practical, interactive engineering deep-dive each week — zero fluff."
              : "Open the confirmation email we sent and click the link inside to activate double opt-in delivery."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-2 rounded-pill bg-action-primary px-5 text-sm font-bold text-action-primary-fg hover:bg-action-primary-hover"
            >
              Start reading
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/subscribe/preferences"
              className="inline-flex h-10 items-center gap-2 rounded-pill border border-border-subtle bg-surface-chrome px-5 text-sm font-semibold text-text-primary hover:bg-surface-muted"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              Manage preferences
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
