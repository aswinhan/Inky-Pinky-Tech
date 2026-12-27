import { AlertTriangle, Lightbulb, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CalloutDirectiveData } from "../../types";

export interface CalloutDirectiveCardProps {
  data: CalloutDirectiveData;
}

const CALLOUT_STYLES = {
  tip: {
    container: "border-status-info/40 bg-status-info-bg/50 border-l-4 border-l-status-info",
    iconWrap: "bg-status-info-bg text-status-info",
    label: "Tip",
    Icon: Lightbulb,
  },
  warning: {
    container:
      "border-status-warning/50 bg-status-warning-bg/60 border-l-4 border-l-status-warning",
    iconWrap: "bg-status-warning-bg text-status-warning",
    label: "Warning",
    Icon: AlertTriangle,
  },
  takeaway: {
    container:
      "border-action-primary/70 bg-surface-chrome border-l-4 border-l-action-primary",
    iconWrap: "bg-action-primary text-action-primary-fg",
    label: "Takeaway",
    Icon: Sparkles,
  },
} as const;

/**
 * Callout Directive (`:::tip`, `:::warning`, `:::takeaway`).
 */
export function CalloutDirectiveCard({ data }: CalloutDirectiveCardProps) {
  const style = CALLOUT_STYLES[data.kind];
  const Icon = style.Icon;

  return (
    <aside
      aria-label={`${style.label}: ${data.title}`}
      className={cn("rounded-card border p-5", style.container)}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-pill",
            style.iconWrap,
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h4 className="font-display text-sm font-bold text-text-primary">
            {data.title}
          </h4>
          <p className="text-sm leading-relaxed text-text-primary">{data.body}</p>
        </div>
      </div>
    </aside>
  );
}
