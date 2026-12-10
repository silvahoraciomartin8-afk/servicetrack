"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateServiceStatusAction } from "@/lib/actions/services";
import { SERVICE_STATUS, SERVICE_STATUS_ORDER } from "@/lib/constants";
import { cn } from "@/components/ui/cn";
import type { ServiceStatus } from "@/lib/types";

export function ServiceStatusChanger({ id, status }: { id: string; status: ServiceStatus }) {
  const [pending, start] = useTransition();
  const [target, setTarget] = useState<ServiceStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentIndex = SERVICE_STATUS_ORDER.indexOf(status);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {SERVICE_STATUS_ORDER.map((s, i) => {
          const active = s === status;
          const done = i < currentIndex && status !== "cancelled";
          return (
            <button
              key={s}
              type="button"
              disabled={pending || active}
              onClick={() => {
                setTarget(s);
                start(async () => {
                  const r = await updateServiceStatusAction(id, s);
                  setError(r?.error ?? null);
                });
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                active
                  ? s === "cancelled"
                    ? "border-red-600 bg-red-600 text-white"
                    : "border-brand-600 bg-brand-600 text-white"
                  : done
                    ? "border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                    : "border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
              )}
            >
              {pending && target === s && <Loader2 className="size-3 animate-spin" />}
              {SERVICE_STATUS[s].label}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
