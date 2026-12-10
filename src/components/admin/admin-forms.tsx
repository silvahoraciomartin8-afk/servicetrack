"use client";
import { useActionState, useTransition, useState } from "react";
import { Loader2 } from "lucide-react";
import { replyTicketAction, setBusinessStatusAction, setSubscriptionPlanAction, updatePlanAction } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { FormError, FormSuccess, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import type { Plan } from "@/lib/types";

export function SuspendButton({ businessId, status }: { businessId: string; status: "active" | "suspended" }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <Button
        size="sm"
        variant={status === "active" ? "secondary" : "success"}
        disabled={pending}
        onClick={() => {
          if (status === "active" && !confirm("¿Suspender esta cuenta? El usuario podrá ver pero no modificar sus datos.")) return;
          start(async () => {
            const r = await setBusinessStatusAction(businessId, status === "active" ? "suspended" : "active");
            setErr(r?.error ?? null);
          });
        }}
      >
        {pending && <Loader2 className="animate-spin" />}
        {status === "active" ? "Suspender" : "Reactivar"}
      </Button>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </>
  );
}

export function AssignPlanForm({ businessId, current }: { businessId: string; current: string | null }) {
  const [state, action] = useActionState(setSubscriptionPlanAction.bind(null, businessId), {});
  return (
    <form action={action} className="flex items-center gap-1.5">
      <select name="plan_id" defaultValue={current ?? "free"} className="input h-8 w-28 py-0 text-xs" aria-label="Plan">
        <option value="free">Gratis</option>
        <option value="pro">Profesional</option>
        <option value="business">Negocio</option>
      </select>
      <input name="months" type="number" min={1} max={24} defaultValue={1} className="input h-8 w-14 py-0 text-xs" aria-label="Meses" title="Meses" />
      <SubmitButton size="sm" variant="secondary" pendingText="…">
        Asignar
      </SubmitButton>
      {state.error && <span className="text-xs text-red-600">{state.error}</span>}
      {state.message && <span className="text-xs text-emerald-600">✓</span>}
    </form>
  );
}

export function PlanEditor({ plan }: { plan: Plan }) {
  const [state, action] = useActionState(updatePlanAction.bind(null, plan.id), {});
  return (
    <form action={action} className="space-y-3 rounded-xl border border-line p-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs text-muted">{plan.id}</p>
        <label className="flex items-center gap-1.5 text-xs">
          <input type="checkbox" name="is_active" defaultChecked={plan.is_active} className="accent-brand-600" /> Activo
        </label>
      </div>
      <Input name="name" defaultValue={plan.name} aria-label="Nombre" />
      <Textarea name="description" defaultValue={plan.description ?? ""} rows={2} aria-label="Descripción" />
      <div className="grid grid-cols-2 gap-2 text-xs">
        <label>
          Precio ARS
          <Input name="price_ars" type="number" step="0.01" defaultValue={plan.price_ars} />
        </label>
        <label>
          Precio USD
          <Input name="price_usd" type="number" step="0.01" defaultValue={plan.price_usd} />
        </label>
        <label>
          Máx. clientes
          <Input name="max_clients" type="number" defaultValue={plan.max_clients ?? ""} placeholder="Ilimitado" />
        </label>
        <label>
          Presup./mes
          <Input name="max_quotes_per_month" type="number" defaultValue={plan.max_quotes_per_month ?? ""} placeholder="Ilimitado" />
        </label>
        <label>
          Técnicos
          <Input name="max_technicians" type="number" defaultValue={plan.max_technicians} />
        </label>
      </div>
      <FormError message={state.error} />
      <FormSuccess message={state.message} />
      <SubmitButton size="sm" className="w-full">
        Guardar plan
      </SubmitButton>
    </form>
  );
}

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const [state, action] = useActionState(replyTicketAction.bind(null, ticketId), {});
  if (state.ok) return <FormSuccess message={state.message} />;
  return (
    <form action={action} className="space-y-2">
      <Textarea name="reply" rows={3} placeholder="Respuesta al usuario" />
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs">
          <input type="checkbox" name="close" className="accent-brand-600" /> Cerrar ticket
        </label>
        <SubmitButton size="sm">Responder</SubmitButton>
      </div>
      <FormError message={state.error} />
    </form>
  );
}
