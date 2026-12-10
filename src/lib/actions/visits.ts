"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { dbErrorMessage, fieldErrors, visitSchema } from "@/lib/validation";
import { zonedToIso } from "@/lib/format";
import type { ActionState, VisitStatus } from "@/lib/types";

export async function saveVisitAction(id: string | null, _: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  const parsed = visitSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { date, time, ...rest } = parsed.data;
  const scheduled_at = zonedToIso(date, time, session.business.timezone);
  const supabase = await createClient();
  const payload = { ...rest, scheduled_at };
  if (id) {
    const { error } = await supabase
      .from("visits")
      .update({ ...payload, status: "scheduled", reminder_sent_at: null })
      .eq("id", id)
      .eq("business_id", session.business.id);
    if (error) return { error: dbErrorMessage(error.message) };
  } else {
    const { error } = await supabase.from("visits").insert({ ...payload, business_id: session.business.id });
    if (error) return { error: dbErrorMessage(error.message) };
    if (rest.service_id) {
      // Si el servicio estaba aprobado o solicitado, pasa a programado.
      await supabase
        .from("services")
        .update({ status: "scheduled", service_date: date })
        .eq("id", rest.service_id)
        .in("status", ["requested", "quoted", "approved"]);
    }
  }
  revalidatePath("/agenda");
  redirect(`/agenda?fecha=${date}&ok=${id ? "reprogramada" : "agendada"}`);
}

export async function setVisitStatusAction(id: string, status: VisitStatus) {
  if (!["scheduled", "completed", "cancelled"].includes(status)) return { error: "Estado inválido" };
  const session = await getSession();
  const supabase = await createClient();
  const { error } = await supabase.from("visits").update({ status }).eq("id", id).eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/agenda");
  revalidatePath(`/agenda/visita/${id}`);
  return { ok: true };
}

export async function deleteVisitAction(id: string) {
  const session = await getSession();
  const supabase = await createClient();
  const { error } = await supabase.from("visits").delete().eq("id", id).eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/agenda");
  redirect("/agenda");
}
