"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Input } from "./input";
import { Select } from "./select";

export { Input, Select };

export type FormItemProps = React.HTMLAttributes<HTMLDivElement>;

export function FormItem({ className, ...props }: FormItemProps) {
  return <div className={cn("space-y-1.5", className)} {...props} />;
}

export interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export function FormLabel({ className, required, children, ...props }: FormLabelProps) {
  return (
    <label
      className={cn("block text-[12px] font-medium text-[#172033] dark:text-slate-200", className)}
      {...props}
    >
      {children}
      {required && <span className="text-[#B91C1C] dark:text-red-400 ml-0.5">*</span>}
    </label>
  );
}

export function FormControl({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("relative", className)} {...props} />;
}

export function FormDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-[12px] text-[#64748B] dark:text-slate-400", className)} {...props} />
  );
}

export function FormMessage({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  if (!children) return null;
  return (
    <p className={cn("text-[12px] font-medium text-[#B91C1C] dark:text-red-400", className)} {...props}>
      {children}
    </p>
  );
}

export interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormSection({ title, description, children, className }: FormSectionProps) {
  return (
    <section
      className={cn(
        "bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-5 space-y-4",
        className
      )}
    >
      <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
        <h3 className="text-[15px] font-semibold text-[#172033] dark:text-slate-100">{title}</h3>
        {description && (
          <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-0.5">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

export interface FormFieldProps {
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  required,
  helperText,
  error,
  htmlFor,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <FormLabel htmlFor={htmlFor} required={required}>
        {label}
      </FormLabel>
      {children}
      {error ? (
        <FormMessage>{error}</FormMessage>
      ) : (
        helperText && <FormDescription>{helperText}</FormDescription>
      )}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, containerClassName, id, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    return (
      <div className={cn("w-full space-y-1.5", containerClassName)}>
        {label && (
          <FormLabel htmlFor={textareaId} required={props.required}>
            {label}
          </FormLabel>
        )}
        <textarea
          id={textareaId}
          ref={ref}
          className={cn(
            "w-full rounded-md border bg-white dark:bg-slate-900 text-[13px] text-[#172033] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 transition-colors outline-none p-3 min-h-[84px]",
            "border-[#E2E8F0] dark:border-slate-700 focus:border-[#2563EB] dark:focus:border-blue-400 focus:ring-2 focus:ring-[#2563EB]/20",
            error && "border-[#B91C1C] dark:border-red-500 focus:border-[#B91C1C] dark:focus:border-red-500 focus:ring-red-500/20",
            props.disabled && "opacity-50 cursor-not-allowed bg-[#F1F5F9] dark:bg-slate-800",
            className
          )}
          {...props}
        />
        {error ? (
          <FormMessage>{error}</FormMessage>
        ) : (
          helperText && <FormDescription>{helperText}</FormDescription>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
