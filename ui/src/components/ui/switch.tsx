import type { ComponentProps } from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "@/lib/cn";

export type SwitchProps = ComponentProps<typeof BaseSwitch.Root>;

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-pill border border-border-strong bg-surface-chrome p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring data-[checked]:border-action-primary data-[checked]:bg-action-primary disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb className="block h-5 w-5 rounded-pill bg-action-secondary shadow-card transition-transform duration-150 data-[checked]:translate-x-5 data-[checked]:bg-action-primary-fg" />
    </BaseSwitch.Root>
  );
}
