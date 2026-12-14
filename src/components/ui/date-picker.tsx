"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Calendar as CalendarIcon } from "lucide-react";

export interface DatePickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, label, error, helperText, containerClassName, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className={cn("w-full space-y-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[12px] font-medium text-[#172033] dark:text-slate-200"
          >
            {label}
            {props.required && <span className="text-[#B91C1C] dark:text-red-400 ml-0.5">*</span>}
          </label>
        )}

        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-slate-400 pointer-events-none">
            <CalendarIcon className="w-4 h-4" />
          </div>

          <input
            id={inputId}
            type="date"
            ref={ref}
            className={cn(
              "w-full h-9 rounded-md border bg-white dark:bg-slate-900 text-[13px] text-[#172033] dark:text-slate-100 transition-colors outline-none pl-9 pr-3",
              "border-[#E2E8F0] dark:border-slate-700 focus:border-[#2563EB] dark:focus:border-blue-400 focus:ring-2 focus:ring-[#2563EB]/20",
              error && "border-[#B91C1C] dark:border-red-500 focus:border-[#B91C1C] dark:focus:border-red-500 focus:ring-red-500/20",
              props.disabled && "opacity-50 cursor-not-allowed bg-[#F1F5F9] dark:bg-slate-800",
              className
            )}
            {...props}
          />
        </div>

        {error && <p className="text-[12px] text-[#B91C1C] dark:text-red-400 font-medium">{error}</p>}
        {!error && helperText && (
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">{helperText}</p>
        )}
      </div>
    );
  }
);

DatePicker.displayName = "DatePicker";
