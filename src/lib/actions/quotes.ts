"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { dbErrorMessage, fieldErrors, quoteSchema } from "@/lib/validation";
import { computeQuoteTotals } from "@/lib/quote-math";
import { addDaysKey, todayIn } from "@/lib/format";
import type { ActionState, Quote, QuoteItem } from "@/lib/types";

export async function saveQuoteAction(id: string | null, _: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "No se pudieron leer los ítems del presupuesto." };
  }
  const raw = Object.fromEntries(formData);
  const parsed = quoteSchema.safeParse({ ...raw, items });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), error: "Revisá los campos marcados." };
  const { items: lines, ...q } = parsed.data;
  const totals = computeQuoteTotals(lines, q.discount_type, q.discount_value);
  const supabase = await createClient();

  const payload = {
    ...q,
    labor_subtotal: totals.labor,
    materials_subtotal: totals.materials,
    discount_amount: totals.discount,
    total: totals.total,
  };

  let quoteId = id;
  if (id) {
    const { data: existing } = await supabase.from("quotes").select("status").eq("id", id).eq("business_id", session.business.id).maybeSingle();
    if (!existing) return { error: "Presupuesto no encontrado." };
    if (existing.status === "accepted" || existing.status === "rejected")
      return { error: "Este presupuesto ya fue respondido. Duplicalo para hacer cambios." };
    const { error } = await supabase
      .from("quotes")
      .update({ ...payload, status: existing.status === "expired" ? "draft" : existing.status })
      .eq("id", id);
    if (error) return { error: dbErrorMessage(error.message) };
    const { error: delErr } = await supabase.from("quote_items").delete().eq("quote_id", id);
    if (delErr) return { error: dbErrorMessage(delErr.message) };
  } else {
    const { data, error } = await supabase
      .from("quotes")
      .insert({ ...payload, number: 0, business_id: session.business.id, status: "draft" })
      .select("id")
      .single();
    if (error) return { error: dbErrorMessage(error.message) };
    quoteId = data.id;
  }

  const { error: itemsErr } = await supabase.from("quote_items").insert(
    lines.map((l, i) => ({ ...l, quote_id: quoteId, business_id: session.business.id, position: i })),
  );
  if (itemsErr) return { error: dbErrorMessage(itemsErr.message) };

  revalidatePath("/presupuestos");
  redirect(`/presupuestos/${quoteId}`);
}

async function loadOwnQuote(id: string) {
  const session = await getSession();
  const supabase = await createClient();
  const { data } = await supabase.from("quotes").select("*").eq("id", id).eq("business_id", session.business.id).maybeSingle();
  return { session, supabase, quote: data as Quote | null };
}

export async function markQuoteSentAction(id: string) {
  const { supabase, quote } = await loadOwnQuote(id);
  if (!quote) return { error: "Presupuesto no encontrado" };
  if (quote.status === "draft" || quote.status === "expired") {
    const { error } = await supabase.from("quotes").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", id);
    if (error) return { error: dbErrorMessage(error.message) };
  }
  revalidatePath(`/presupuestos/${id}`);
  revalidatePath("/presupuestos");
  return { ok: true };
}

export async function setQuoteResponseAction(id: string, accepted: boolean) {
  const { supabase, quote } = await loadOwnQuote(id);
  if (!quote) return { error: "Presupuesto no encontrado" };
  const { error } = await supabase
    .from("quotes")
    .update({
      status: accepted ? "accepted" : "rejected",
      responded_at: new Date().toISOString(),
      sent_at: quote.sent_at ?? new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath(`/presupuestos/${id}`);
  revalidatePath("/presupuestos");
  return { ok: true };
}

export async function reopenQuoteAction(id: string) {
  const { supabase, quote } = await loadOwnQuote(id);
  if (!quote) return { error: "Presupuesto no encontrado" };
  const { error } = await supabase.from("quotes").update({ status: "draft", responded_at: null }).eq("id", id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath(`/presupuestos/${id}`);
  return { ok: true };
}

export async function duplicateQuoteAction(id: string) {
  const { session, supabase, quote } = await loadOwnQuote(id);
  if (!quote) return { error: "Presupuesto no encontrado" };
  const { data: items } = await supabase.from("quote_items").select("*").eq("quote_id", id).order("position");
  const today = todayIn(session.business.timezone);
  const { data: created, error } = await supabase
    .from("quotes")
    .insert({
      business_id: quote.business_id,
      client_id: quote.client_id,
      number: 0,
      title: quote.title,
      status: "draft",
      issue_date: today,
      valid_until: addDaysKey(today, session.business.quote_validity_days),
      discount_type: quote.discount_type,
      discount_value: quote.discount_value,
      labor_subtotal: quote.labor_subtotal,
      materials_subtotal: quote.materials_subtotal,
      discount_amount: quote.discount_amount,
      total: quote.total,
      terms: quote.terms,
      notes: quote.notes,
    })
    .select("id")
    .single();
  if (error) return { error: dbErrorMessage(error.message) };
  if (items?.length) {
    const { error: e2 } = await supabase.from("quote_items").insert(
      (items as QuoteItem[]).map((i) => ({
        quote_id: created.id,
        business_id: quote.business_id,
        kind: i.kind,
        description: i.description,
        quantity: i.quantity,
        unit_price: i.unit_price,
        position: i.position,
      })),
    );
    if (e2) return { error: dbErrorMessage(e2.message) };
  }
  revalidatePath("/presupuestos");
  redirect(`/presupuestos/${created.id}/editar`);
}

export async function deleteQuoteAction(id: string) {
  const { supabase, quote } = await loadOwnQuote(id);
  if (!quote) return { error: "Presupuesto no encontrado" };
  const { error } = await supabase.from("quotes").delete().eq("id", id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/presupuestos");
  redirect("/presupuestos");
}

export async function convertQuoteAction(id: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const date = String(formData.get("service_date") ?? "");
  const technician = String(formData.get("technician_id") ?? "") || null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { fieldErrors: { service_date: ["Elegí una fecha"] } };
  const { supabase, quote } = await loadOwnQuote(id);
  if (!quote) return { error: "Presupuesto no encontrado" };
  const { data, error } = await supabase.rpc("convert_quote_to_service", {
    qid: id,
    p_date: date,
    p_technician: technician,
  });
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/servicios");
  const time = String(formData.get("time") ?? "");
  if (formData.get("schedule_visit") === "on" && /^\d{2}:\d{2}$/.test(time)) {
    redirect(`/agenda/nueva?cliente=${quote.client_id}&servicio=${data}&fecha=${date}&hora=${time}`);
  }
  redirect(`/servicios/${data}?nuevo=1`);
}
