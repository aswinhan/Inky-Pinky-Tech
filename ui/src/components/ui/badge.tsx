import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold leading-none whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        // Amber accent chip ALWAYS uses Deep Navy foreground (7.9:1 AAA)
        accent: "bg-action-primary text-action-primary-fg",
        navy: "bg-surface-code text-text-on-code",
        tonal: "bg-surface-chrome text-text-primary border border-border-subtle",
        outline: "bg-transparent text-text-muted border border-border-strong",
        success: "bg-status-success-bg text-status-success",
        warning: "bg-status-warning-bg text-status-warning",
        danger: "bg-status-danger-bg text-status-danger",
        info: "bg-status-info-bg text-status-info",
      },
    },
    defaultVariants: {
      variant: "tonal",
    },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export const Chip = Badge;
