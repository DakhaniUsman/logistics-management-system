import React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "xs" | "sm" | "md" | "lg";
  isLoading?: boolean;
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      icon: Icon,
      iconPosition = "left",
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-colors rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/50 dark:focus-visible:ring-blue-400/50 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer";

    const variantStyles = {
      primary:
        "bg-[#2563EB] hover:bg-[#1D4ED8] text-white active:bg-[#1E40AF]",
      secondary:
        "bg-[#F1F5F9] hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#172033] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700",
      outline:
        "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#172033] dark:text-slate-200",
      ghost:
        "hover:bg-[#F1F5F9] dark:hover:bg-slate-800 text-[#64748B] hover:text-[#172033] dark:text-slate-300 dark:hover:text-white",
      destructive:
        "bg-[#B91C1C] hover:bg-red-800 text-white",
      link: "text-[#2563EB] dark:text-blue-400 hover:underline underline-offset-4 p-0 h-auto",
    };

    const sizeStyles = {
      xs: "text-[12px] px-2.5 py-1 gap-1",
      sm: "text-[13px] px-3 py-1.5 gap-1.5",
      md: "text-[13px] px-4 py-2 gap-2",
      lg: "text-sm px-5 py-2.5 gap-2",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0" />
        ) : (
          Icon && iconPosition === "left" && <Icon className="w-3.5 h-3.5 shrink-0" />
        )}
        {children && <span>{children}</span>}
        {!isLoading && Icon && iconPosition === "right" && (
          <Icon className="w-3.5 h-3.5 shrink-0" />
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
