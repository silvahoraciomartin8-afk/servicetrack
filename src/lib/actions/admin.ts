"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/session";
import { dbErrorMessage } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function setBusinessStatusAction(businessId: string, status: "active" | "suspended") {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("businesses").update({ status }).eq("id", businessId);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/admin");
  return { ok: true };
}

export async function setSubscriptionPlanAction(businessId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const plan = String(formData.get("plan_id"));
  const months = Number(formData.get("months") ?? 1);
  if (!["free", "pro", "business"].includes(plan)) return { error: "Plan inválido" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("subscriptions")
    .update({
      plan_id: plan,
      status: "active",
      provider: plan === "free" ? null : "manual",
      cancel_at_period_end: false,
      current_period_start: new Date().toISOString(),
      current_period_end: plan === "free" ? null : new Date(Date.now() + Math.max(1, months) * 30 * 86400000).toISOString(),
    })
    .eq("business_id", businessId);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/admin");
  return { ok: true, message: "Plan actualizado." };
}

export async function updatePlanAction(planId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const num = (k: string) => {
    const v = String(formData.get(k) ?? "").trim();
    return v === "" ? null : Number(v);
  };
  const price_ars = num("price_ars");
  const price_usd = num("price_usd");
  if (price_ars === null || price_usd === null || price_ars < 0 || price_usd < 0) return { error: "Precios inválidos" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("plans")
    .update({
      name: String(formData.get("name") ?? "").trim() || undefined,
      description: String(formData.get("description") ?? "").trim() || null,
      price_ars,
      price_usd,
      max_clients: num("max_clients"),
      max_quotes_per_month: num("max_quotes_per_month"),
      max_technicians: num("max_technicians") ?? 1,
      is_active: formData.get("is_active") === "on",
    })
    .eq("id", planId);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/admin");
  return { ok: true, message: "Plan guardado." };
}

export async function replyTicketAction(ticketId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const reply = String(formData.get("reply") ?? "").trim();
  const close = formData.get("close") === "on";
  if (reply.length < 2) return { error: "Escribí una respuesta" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("support_tickets")
    .update({ admin_reply: reply, replied_at: new Date().toISOString(), status: close ? "closed" : "answered" })
    .eq("id", ticketId);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/admin");
  return { ok: true, message: "Respuesta enviada." };
}
