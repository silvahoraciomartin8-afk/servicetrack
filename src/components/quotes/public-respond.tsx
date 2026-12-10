"use client";
import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { respondPublicQuoteAction } from "@/lib/actions/public";
import { Button } from "@/components/ui/button";

export function PublicRespond({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [choice, setChoice] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const go = (accept: boolean) => {
    if (!accept && !confirm("¿Seguro que querés rechazar este presupuesto?")) return;
    setChoice(accept);
    start(async () => {
      const r = await respondPublicQuoteAction(token, accept);
      if (r.error) setError(r.error);
    });
  };
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="success" size="lg" disabled={pending} onClick={() => go(true)}>
          {pending && choice ? <Loader2 className="animate-spin" /> : <Check />} Aceptar presupuesto
        </Button>
        <Button variant="secondary" size="lg" disabled={pending} onClick={() => go(false)}>
          {pending && choice === false ? <Loader2 className="animate-spin" /> : <X />} Rechazar
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
