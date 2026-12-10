"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/session";
import { providerFor } from "@/lib/billing";
import { env } from "@/lib/env";
import type { Plan } from "@/lib/types";

export async function startCheckoutAction(planId: string) {
  const session = await getSession();
  if (session.role !== "owner") return { error: "Solo el titular puede cambiar el plan." };
  const supabase = await createClient();
  const { data: plan } = await supabase.from("plans").select("*").eq("id", planId).eq("is_active", true).maybeSingle();
  if (!plan || plan.id === "free") return { error: "Plan inválido" };
  const provider = providerFor(session.business.currency);
  if (!provider.isConfigured()) return { error: "Los pagos todavía no están configurados. Escribinos a soporte para activar tu plan." };

  let url: string;
  try {
    const checkout = await provider.createCheckout({
      plan: plan as Plan,
      businessId: session.business.id,
      payerEmail: session.email,
      backUrl: `${env.siteUrl()}/suscripcion?pago=retorno`,
    });
    url = checkout.url;
    // Guardamos el plan elegido como pendiente hasta que el webhook confirme el pago.
    await createAdminClient()
      .from("subscriptions")
      .update({ pending_plan_id: plan.id })
      .eq("business_id", session.business.id);
  } catch (e) {
    console.error(e);
    return { error: "No pudimos iniciar el pago. Probá de nuevo en unos minutos." };
  }
  redirect(url);
}

export async function cancelSubscriptionAction() {
  const session = await getSession();
  if (session.role !== "owner") return { error: "Solo el titular puede cancelar." };
  const sub = session.subscription;
  if (!sub || sub.plan_id === "free") return { error: "No tenés una suscripción paga activa." };
  try {
    if (sub.provider && sub.provider_subscription_id && sub.provider !== "manual") {
      await providerFor(session.business.currency).cancel(sub.provider_subscription_id);
    }
    await createAdminClient().from("subscriptions").update({ cancel_at_period_end: true }).eq("id", sub.id);
  } catch (e) {
    console.error(e);
    return { error: "No pudimos cancelar la suscripción. Escribinos a soporte." };
  }
  revalidatePath("/suscripcion");
  return { ok: true };
}
