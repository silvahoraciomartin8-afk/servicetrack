import type { Metadata } from "next";
import { AlertTriangle, Check, CreditCard } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { cancelSubscriptionAction } from "@/lib/actions/billing";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { FormSuccess } from "@/components/ui/field";
import { PlanButton } from "@/components/billing/plan-button";
import { planFeatureList } from "@/components/billing/plan-features";
import { cn } from "@/components/ui/cn";
import { mercadoPago } from "@/lib/billing";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Suscripción" };

const SUB_STATUS = {
  active: { label: "Activa", tone: "green" },
  trialing: { label: "Prueba", tone: "blue" },
  past_due: { label: "Pago pendiente", tone: "amber" },
  cancelled: { label: "Cancelada", tone: "red" },
  expired: { label: "Vencida", tone: "red" },
} as const;

export default async function SubscriptionPage({ searchParams }: PageProps<"/suscripcion">) {
  const sp = await searchParams;
  const session = await getSession();
  const { subscription: sub, plan: current, business } = session;
  const supabase = await createClient();
  const [{ data: plansData }, { data: payments }] = await Promise.all([
    supabase.from("plans").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("payments").select("*").eq("business_id", business.id).order("created_at", { ascending: false }).limit(24),
  ]);
  const plans = (plansData ?? []) as Plan[];
  const configured = mercadoPago.isConfigured();
  const expiredPaid = sub.plan_id !== current.id;

  return (
    <>
      <PageHeader title="Suscripción" description="Tu plan, pagos y facturación" />
      {sp.pago === "retorno" && (
        <div className="mb-4">
          <FormSuccess message="¡Gracias! Estamos confirmando el pago con Mercado Pago. Tu plan se actualiza automáticamente en unos instantes." />
        </div>
      )}
      {!configured && (
        <div className="mb-4 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="size-4 shrink-0" />
          Los cobros online todavía no están activados en esta instalación. El administrador debe configurar Mercado Pago (ver README).
        </div>
      )}

      <Card className="mb-6">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <CreditCard className="size-5" />
            </span>
            <div>
              <p className="flex items-center gap-2 text-lg font-semibold">
                Plan {current.name}
                <Badge tone={SUB_STATUS[sub.status].tone}>{SUB_STATUS[sub.status].label}</Badge>
              </p>
              <p className="text-sm text-muted">
                {current.id === "free"
                  ? "Plan gratuito, sin vencimiento."
                  : sub.current_period_end
                    ? `${sub.cancel_at_period_end ? "Finaliza" : "Se renueva"} el ${formatDateTime(sub.current_period_end, business.timezone, { hour: undefined, minute: undefined })}`
                    : "Renovación mensual"}
                {sub.pending_plan_id && sub.pending_plan_id !== sub.plan_id && " · Pago en proceso"}
              </p>
              {expiredPaid && <p className="mt-1 text-sm text-amber-600">Tu suscripción {sub.plan_id} venció: se aplican los límites del plan gratis hasta que se regularice el pago.</p>}
            </div>
          </div>
          {current.id !== "free" && !sub.cancel_at_period_end && session.role === "owner" && (
            <ConfirmButton
              action={cancelSubscriptionAction}
              title="¿Cancelar la suscripción?"
              description="Vas a seguir teniendo acceso a las funciones de tu plan hasta el final del período pago. Después pasás al plan Gratis sin perder tus datos."
              confirmLabel="Cancelar suscripción"
              size="sm"
            >
              Cancelar suscripción
            </ConfirmButton>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = p.id === current.id;
          const highlight = p.id === "pro";
          return (
            <div key={p.id} className={cn("card relative flex flex-col p-6", highlight && "ring-2 ring-brand-600")}>
              {highlight && <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">Más elegido</span>}
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-1 min-h-10 text-sm text-muted">{p.description}</p>
              <p className="mt-4">
                <span className="text-3xl font-semibold tracking-tight">{p.price_ars > 0 ? formatMoney(p.price_ars, "ARS") : "Gratis"}</span>
                {p.price_ars > 0 && <span className="text-sm text-muted"> /mes</span>}
              </p>
              {p.price_usd > 0 && <p className="text-xs text-muted">o USD {p.price_usd}/mes fuera de Argentina</p>}
              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {planFeatureList(p).map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand-600" /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                {isCurrent ? (
                  <div className="rounded-lg border border-line py-2.5 text-center text-sm font-medium text-muted">Tu plan actual</div>
                ) : p.id === "free" ? (
                  <p className="text-center text-xs text-muted">Si cancelás tu suscripción volvés a este plan sin perder datos.</p>
                ) : (
                  <PlanButton planId={p.id} label={`Elegir ${p.name}`} variant={highlight ? "primary" : "secondary"} />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-center text-xs text-muted">Pagos procesados de forma segura por Mercado Pago. Débito automático mensual, cancelás cuando quieras.</p>

      <Card className="mt-8">
        <CardHeader title="Historial de pagos" />
        {!payments?.length ? (
          <p className="p-5 text-sm text-muted">Todavía no hay pagos registrados.</p>
        ) : (
          <ul className="divide-y divide-line">
            {payments.map((pay) => (
              <li key={pay.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span>{formatDateTime(pay.paid_at ?? pay.created_at, business.timezone)}</span>
                <span className="text-muted">Plan {plans.find((p) => p.id === pay.plan_id)?.name ?? pay.plan_id}</span>
                <Badge tone={pay.status === "approved" ? "green" : pay.status === "pending" ? "amber" : "red"}>
                  {pay.status === "approved" ? "Aprobado" : pay.status === "pending" ? "Pendiente" : pay.status === "refunded" ? "Reintegrado" : "Rechazado"}
                </Badge>
                <span className="font-medium tabular-nums">{formatMoney(pay.amount, pay.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
