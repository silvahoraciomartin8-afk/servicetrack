"use client";
import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { setVisitStatusAction } from "@/lib/actions/visits";
import { Button } from "@/components/ui/button";
import type { VisitStatus } from "@/lib/types";

export function VisitStatusButtons({ id, status }: { id: string; status: VisitStatus }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = (s: VisitStatus) =>
    start(async () => {
      const r = await setVisitStatusAction(id, s);
      setError(r?.error ?? null);
    });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "scheduled" ? (
          <>
            <Button variant="success" disabled={pending} onClick={() => set("completed")}>
              <CheckCircle2 /> Marcar como realizada
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => set("cancelled")}>
              <XCircle className="text-red-600" /> Cancelar visita
            </Button>
          </>
        ) : (
          <Button variant="secondary" disabled={pending} onClick={() => set("scheduled")}>
            <RotateCcw /> Volver a agendada
          </Button>
        )}
        {pending && <Loader2 className="size-4 animate-spin self-center" />}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
