"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { startCheckoutAction } from "@/lib/actions/billing";
import { Button } from "@/components/ui/button";

export function PlanButton({ planId, label, variant = "primary" }: { planId: string; label: string; variant?: "primary" | "secondary" }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button
        className="w-full"
        variant={variant}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await startCheckoutAction(planId);
            if (r?.error) setError(r.error);
          })
        }
      >
        {pending && <Loader2 className="animate-spin" />} {label}
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
