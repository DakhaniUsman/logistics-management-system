"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, LucideIcon } from "lucide-react";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  error?: string;
  helperText?: string;
  icon?: LucideIcon;
  containerClassName?: string;
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      label,
      options,
      error,
      helperText,
      icon: Icon,
      containerClassName,
      placeholder,
      id,
      ...props
    },
    ref
  ) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className={cn("w-full space-y-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[12px] font-medium text-[#172033] dark:text-slate-200"
          >
            {label}
            {props.required && <span className="text-[#B91C1C] ml-0.5">*</span>}
          </label>
        )}

        <div className="relative">
          {Icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none">
              <Icon className="w-4 h-4" />
            </div>
          )}

          <select
            id={selectId}
            ref={ref}
            className={cn(
              "w-full h-9 rounded-md border bg-white dark:bg-slate-900 text-[13px] text-[#172033] dark:text-slate-100 transition-colors outline-none appearance-none pr-8",
              "px-3 border-[#E2E8F0] dark:border-slate-700 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20",
              Icon && "pl-9",
              error && "border-[#B91C1C] focus:border-[#B91C1C] focus:ring-red-500/20",
              props.disabled && "opacity-50 cursor-not-allowed bg-[#F1F5F9] dark:bg-slate-800",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled className="bg-white text-[#64748B] dark:bg-slate-900 dark:text-slate-400">
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="bg-white text-[#172033] dark:bg-slate-900 dark:text-slate-100"
              >
                {opt.label}
              </option>
            ))}
          </select>

          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-slate-400 pointer-events-none">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>

        {error && <p className="text-[12px] text-[#B91C1C] dark:text-red-400 font-medium">{error}</p>}
        {!error && helperText && (
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">{helperText}</p>
        )}
      </div>
    );
  }
);

Select.displayName = "Select";
