import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mercadoPago, parseReference } from "@/lib/billing/mercadopago";

/**
 * Webhook de Mercado Pago para suscripciones.
 * Configurar en el panel de MP → Webhooks: URL = https://TU-DOMINIO/api/webhooks/mercadopago
 * Eventos: "Planes y suscripciones" (subscription_preapproval y subscription_authorized_payment).
 * Siempre volvemos a consultar el recurso a la API: nunca confiamos en el cuerpo recibido.
 */
export async function POST(request: NextRequest) {
  const url = request.nextUrl;
  let body: { type?: string; topic?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await request.json();
  } catch {
    // MP a veces envía solo query params
  }
  const type = body.type ?? body.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const id = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (!type || !id) return NextResponse.json({ ignored: true });

  if (!mercadoPago.verifySignature({ xSignature: request.headers.get("x-signature"), xRequestId: request.headers.get("x-request-id"), dataId: url.searchParams.get("data.id") ?? id })) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  }

  const db = createAdminClient();
  try {
    if (type === "subscription_preapproval" || type === "preapproval") {
      const pre = await mercadoPago.getPreapproval(id);
      const { businessId, planId } = parseReference(pre.external_reference);
      if (!businessId || !planId) return NextResponse.json({ ignored: true });

      if (pre.status === "authorized") {
        await db
          .from("subscriptions")
          .update({
            plan_id: planId,
            pending_plan_id: null,
            status: "active",
            provider: "mercadopago",
            provider_subscription_id: pre.id,
            cancel_at_period_end: false,
            current_period_start: new Date().toISOString(),
            current_period_end: pre.next_payment_date ?? new Date(Date.now() + 31 * 86400000).toISOString(),
          })
          .eq("business_id", businessId);
      } else if (pre.status === "cancelled" || pre.status === "paused") {
        // Mantiene el acceso hasta el fin del período ya pago.
        await db
          .from("subscriptions")
          .update({ cancel_at_period_end: true, status: pre.status === "paused" ? "past_due" : "cancelled", pending_plan_id: null })
          .eq("business_id", businessId)
          .eq("provider_subscription_id", pre.id);
      }
    } else if (type === "subscription_authorized_payment") {
      const pay = await mercadoPago.getAuthorizedPayment(id);
      const pre = await mercadoPago.getPreapproval(pay.preapproval_id);
      const { businessId, planId } = parseReference(pre.external_reference);
      const { data: sub } = await db.from("subscriptions").select("id").eq("business_id", businessId).maybeSingle();
      const approved = pay.status === "processed" && (pay.payment?.status ?? "approved") === "approved";
      await db.from("payments").upsert(
        {
          business_id: businessId,
          subscription_id: sub?.id ?? null,
          plan_id: planId,
          provider: "mercadopago",
          provider_payment_id: String(pay.id),
          amount: pay.transaction_amount,
          currency: pay.currency_id ?? "ARS",
          status: approved ? "approved" : pay.status === "cancelled" ? "rejected" : "pending",
          paid_at: approved ? (pay.last_modified ?? pay.date_created) : null,
          raw: pay,
        },
        { onConflict: "provider,provider_payment_id" },
      );
      if (approved) {
        await db
          .from("subscriptions")
          .update({
            status: "active",
            plan_id: planId,
            current_period_end: pre.next_payment_date ?? new Date(Date.now() + 31 * 86400000).toISOString(),
          })
          .eq("business_id", businessId);
      } else if (pay.status === "recycling") {
        await db.from("subscriptions").update({ status: "past_due" }).eq("business_id", businessId);
      }
    }
  } catch (e) {
    console.error("Webhook MP error", e);
    return NextResponse.json({ error: "Error procesando el evento" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
