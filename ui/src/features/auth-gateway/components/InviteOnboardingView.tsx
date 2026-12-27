import { Link } from "@tanstack/react-router";
import { ArrowLeft, KeyRound, LockKeyhole, LogIn, ShieldCheck } from "lucide-react";
import { buildBffLoginUrl } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export interface InviteOnboardingViewProps {
  inviteCode?: string;
  emailHint?: string;
}

export function InviteOnboardingView({
  inviteCode,
  emailHint,
}: InviteOnboardingViewProps) {
  const loginReturnUrl = inviteCode
    ? `/admin?invite=${encodeURIComponent(inviteCode)}`
    : "/admin";

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-surface-canvas px-4 py-12 text-text-primary">
      <Card className="w-[min(38rem,calc(100vw-2rem))] shadow-raised">
        <CardContent className="flex flex-col items-start gap-6 p-8">
          <div className="flex w-full items-center justify-between gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-pill bg-action-primary text-action-primary-fg shadow-card">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge variant="navy">Invite-Only Author Access</Badge>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary">
              Accept your author invite
            </h1>
            <p className="text-sm leading-relaxed text-text-muted">
              Inky Pinky Tech uses federated OIDC sign-in via Duende BFF. No
              passwords or browser-stored tokens are ever created or kept in{" "}
              <code className="rounded bg-surface-chrome px-1.5 py-0.5 font-mono text-xs text-text-primary">
                localStorage
              </code>
              .
            </p>
          </div>

          {inviteCode || emailHint ? (
            <div className="flex w-full flex-col gap-2 rounded-card border border-border-subtle bg-surface-chrome p-4 text-sm">
              {emailHint ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-muted">
                    Invited account
                  </span>
                  <span className="font-mono text-xs font-semibold text-text-primary">
                    {emailHint}
                  </span>
                </div>
              ) : null}
              {inviteCode ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-muted">
                    Invite token
                  </span>
                  <code className="font-mono text-xs font-semibold text-text-primary tabular-nums">
                    {inviteCode}
                  </code>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="grid w-full gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface-card p-3.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
                aria-hidden="true"
              />
              <div className="text-xs text-text-muted">
                <strong className="block font-semibold text-text-primary">
                  HttpOnly BFF Cookies
                </strong>
                Session stays server-side with automatic CSRF protection.
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface-card p-3.5">
              <LockKeyhole
                className="mt-0.5 h-4 w-4 shrink-0 text-status-info"
                aria-hidden="true"
              />
              <div className="text-xs text-text-muted">
                <strong className="block font-semibold text-text-primary">
                  Fail-Closed RBAC
                </strong>
                Admin permissions apply only after identity verification.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={buildBffLoginUrl(loginReturnUrl)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-action-primary px-6 text-sm font-semibold text-action-primary-fg shadow-card transition-colors hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Continue with BFF Login
            </a>
            <Link
              to="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-pill border border-border-strong bg-transparent px-5 text-sm font-semibold text-text-primary transition-colors hover:bg-surface-chrome focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to blog
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
