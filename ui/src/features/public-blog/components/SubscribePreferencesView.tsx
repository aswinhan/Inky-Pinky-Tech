import { useState } from "react";
import { CheckCircle2, MailX, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";

type FrequencyOption = "weekly" | "biweekly" | "monthly";

const TOPIC_OPTIONS = [
  { id: "dotnet", label: ".NET 10 & Clean Slice", description: "Modular monoliths, EF Core 10, Aspire" },
  { id: "react", label: "React 19 & Design Systems", description: "Base UI, Tailwind v4, TanStack Router" },
  { id: "security", label: "Security & Duende BFF", description: "Auth patterns, OWASP hardening, CSP" },
  { id: "quizzes", label: "Weekly Code Challenges", description: "Short interactive architecture quizzes" },
] as const;

const FREQUENCY_OPTIONS: { id: FrequencyOption; label: string }[] = [
  { id: "weekly", label: "Weekly" },
  { id: "biweekly", label: "Bi-weekly" },
  { id: "monthly", label: "Monthly Digest" },
];

/**
 * Page 14 — Newsletter Preferences (`/subscribe/preferences`).
 * Topic switches, frequency pill selector, and one-click unsubscribe.
 */
export function SubscribePreferencesView() {
  const [topics, setTopics] = useState<Record<string, boolean>>({
    dotnet: true,
    react: true,
    security: true,
    quizzes: false,
  });
  const [frequency, setFrequency] = useState<FrequencyOption>("weekly");
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [unsubscribed, setUnsubscribed] = useState(false);

  const handleSave = (): void => {
    setUnsubscribed(false);
    setSavedMessage(`Preferences saved (${frequency} delivery).`);
  };

  const handleUnsubscribe = (): void => {
    setUnsubscribed(true);
    setSavedMessage(null);
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-6">
      <div className="flex flex-col gap-2">
        <Badge variant="accent" className="w-fit">
          Reader Preferences
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary">
          Customize your inbox
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Choose which engineering topics you receive and how often we send guides.
        </p>
      </div>

      {unsubscribed ? (
        <Card role="status" className="border-status-warning/50">
          <CardContent className="flex flex-col items-start gap-4 p-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-pill bg-status-warning-bg text-status-warning">
              <MailX className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-text-primary">
                You have been unsubscribed
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                We removed you from future dispatches. Changed your mind? Re-enable your
                preferences anytime.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => {
                setUnsubscribed(false);
                setSavedMessage("Welcome back! Delivery preferences restored.");
              }}
            >
              Re-subscribe
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Topic Subscriptions</CardTitle>
            <CardDescription>Toggle any track on or off.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col divide-y divide-border-subtle">
              {TOPIC_OPTIONS.map((topic) => (
                <div
                  key={topic.id}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-semibold text-text-primary">
                      {topic.label}
                    </p>
                    <p className="text-xs text-text-muted">{topic.description}</p>
                  </div>
                  <Switch
                    checked={Boolean(topics[topic.id])}
                    aria-label={topic.label}
                    onCheckedChange={(checked) => {
                      setTopics((prev) => ({ ...prev, [topic.id]: checked }));
                      setSavedMessage(null);
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-text-primary">
                Delivery Frequency
              </p>
              <div
                role="group"
                aria-label="Email delivery frequency"
                className="inline-flex w-fit flex-wrap gap-1 rounded-pill border border-border-subtle bg-surface-chrome p-1"
              >
                {FREQUENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={frequency === opt.id}
                    onClick={() => {
                      setFrequency(opt.id);
                      setSavedMessage(null);
                    }}
                    className={cn(
                      "inline-flex h-9 cursor-pointer items-center rounded-pill px-4 text-xs font-semibold transition-colors",
                      frequency === opt.id
                        ? "bg-action-primary text-action-primary-fg shadow-card"
                        : "text-text-muted hover:text-text-primary",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {savedMessage ? (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 rounded-xl border border-status-success/40 bg-status-success-bg px-4 py-3 text-sm font-medium text-text-primary"
              >
                <CheckCircle2
                  className="h-4 w-4 text-status-success"
                  aria-hidden="true"
                />
                {savedMessage}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
              <Button variant="primary" onClick={handleSave}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save preferences
              </Button>
              <Button variant="ghost" onClick={handleUnsubscribe}>
                Unsubscribe from all
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
