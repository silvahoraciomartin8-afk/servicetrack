import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export function Field({
  label,
  name,
  error,
  hint,
  className,
  children,
  required,
}: {
  label: string;
  name?: string;
  error?: string[] | string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
  required?: boolean;
}) {
  const msg = Array.isArray(error) ? error[0] : error;
  return (
    <div className={className}>
      <label htmlFor={name} className="label">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {msg ? (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
          {msg}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, invalid, ...props }: ComponentProps<"input"> & { invalid?: boolean }) {
  return <input id={props.name} aria-invalid={invalid || undefined} className={cn("input", className)} {...props} />;
}

export function Textarea({ className, invalid, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea id={props.name} aria-invalid={invalid || undefined} rows={3} className={cn("input resize-y", className)} {...props} />
  );
}

export function Select({ className, invalid, children, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select id={props.name} aria-invalid={invalid || undefined} className={cn("input pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
      {message}
    </div>
  );
}

export function FormSuccess({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
      {message}
    </div>
  );
}
