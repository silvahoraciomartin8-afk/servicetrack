import { cn } from "@/components/ui/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-navy-900 dark:fill-brand-600" />
      <path d="M9 20.5c2.2 1.6 4.4 2.3 6.6 2.3 3.3 0 5.4-1.6 5.4-4 0-5-10.6-2.6-10.6-8 0-2.3 2-3.9 5-3.9 2 0 3.8.6 5.4 1.7" fill="none" stroke="#5998ff" strokeWidth="2.6" strokeLinecap="round" className="dark:stroke-white" />
      <circle cx="23.5" cy="23" r="2.2" fill="#2f74ff" className="dark:fill-white" />
    </svg>
  );
}

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className={cn("text-[17px] font-semibold tracking-tight", light ? "text-white" : "text-ink")}>
        Service<span className="text-brand-600 dark:text-brand-400">Track</span>
      </span>
    </span>
  );
}
