import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "./cn";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  href,
  accent = false,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  href?: string;
  accent?: boolean;
}) {
  const body = (
    <div
      className={cn(
        "card group relative h-full overflow-hidden p-4 transition sm:p-5",
        href && "hover:border-brand-300 dark:hover:border-brand-700",
        accent && "border-transparent bg-gradient-to-br from-navy-800 to-navy-950 text-white dark:from-brand-700 dark:to-navy-900",
      )}
    >
      <div className="flex items-center justify-between">
        <p className={cn("text-[13px] font-medium", accent ? "text-navy-200" : "text-muted")}>{label}</p>
        <span
          className={cn(
            "grid size-8 place-items-center rounded-lg",
            accent ? "bg-white/10 text-brand-300" : "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className={cn("mt-3 text-2xl font-semibold tracking-tight tabular-nums", accent ? "text-white" : "text-ink")}>{value}</p>
      {hint && <p className={cn("mt-1 text-xs", accent ? "text-navy-300" : "text-muted")}>{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}
