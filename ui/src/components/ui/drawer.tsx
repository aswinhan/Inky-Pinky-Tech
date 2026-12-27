import type { ComponentProps } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export const Drawer = BaseDialog.Root;
export const DrawerTrigger = BaseDialog.Trigger;
export const DrawerClose = BaseDialog.Close;

const drawerPopupVariants = cva(
  "fixed top-0 bottom-0 z-50 flex w-[min(22rem,88vw)] flex-col border-border-subtle bg-surface-chrome text-text-primary shadow-modal transition-transform duration-200 focus-visible:outline-none",
  {
    variants: {
      side: {
        left: "left-0 border-r data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
        right:
          "right-0 border-l data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
      },
    },
    defaultVariants: {
      side: "left",
    },
  },
);

export type DrawerContentProps = ComponentProps<typeof BaseDialog.Popup> &
  VariantProps<typeof drawerPopupVariants> & {
    title?: string;
  };

export function DrawerContent({
  className,
  side,
  title = "Navigation",
  children,
  ...props
}: DrawerContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-backdrop-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
      <BaseDialog.Popup
        className={cn(drawerPopupVariants({ side }), className)}
        {...props}
      >
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
          <BaseDialog.Title className="font-display text-base font-bold text-text-primary">
            {title}
          </BaseDialog.Title>
          <BaseDialog.Close
            aria-label="Close drawer"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill border border-border-subtle bg-surface-card text-text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </BaseDialog.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}
