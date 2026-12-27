import type { ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        // Amber primary ALWAYS uses Deep Navy text (#14213D, 7.9:1 AAA)
        primary:
          "bg-action-primary text-action-primary-fg shadow-card hover:bg-action-primary-hover",
        secondary:
          "bg-action-secondary text-action-secondary-fg shadow-card hover:bg-action-secondary-hover",
        tonal:
          "bg-surface-chrome text-text-primary border border-border-subtle hover:bg-surface-muted",
        outline:
          "bg-transparent text-text-primary border border-border-strong hover:bg-surface-chrome",
        ghost: "bg-transparent text-text-primary hover:bg-surface-chrome",
        danger:
          "bg-status-danger text-action-secondary-fg shadow-card hover:opacity-90",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-10 px-5 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
