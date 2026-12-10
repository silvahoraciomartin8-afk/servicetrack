"use client";
import { useActionState } from "react";
import { registerPaymentAction } from "@/lib/actions/services";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/types";

export function PaymentForm({ id, amountPaid, total }: { id: string; amountPaid: number; total: number }) {
  const [state, action] = useActionState<ActionState, FormData>(registerPaymentAction.bind(null, id), {});
  return (
    <form action={action} className="space-y-2">
      <label htmlFor="amount_paid" className="label">
        Registrar cobro (total cobrado)
      </label>
      <div className="flex gap-2">
        <input id="amount_paid" name="amount_paid" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={amountPaid || total} className="input" />
        <SubmitButton variant="secondary" pendingText="…">
          Guardar
        </SubmitButton>
      </div>
      {state.fieldErrors?.amount_paid && <p className="text-xs text-red-600">{state.fieldErrors.amount_paid[0]}</p>}
      {state.error && <p className="text-xs text-red-600">{state.error}</p>}
      {state.message && <p className="text-xs text-emerald-600">{state.message}</p>}
    </form>
  );
}
