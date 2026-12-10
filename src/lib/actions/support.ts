"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { dbErrorMessage, fieldErrors, ticketSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function createTicketAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  const parsed = ticketSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase
    .from("support_tickets")
    .insert({ ...parsed.data, business_id: session.business.id, user_id: session.userId });
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/soporte");
  return { ok: true, message: "¡Recibimos tu consulta! Te respondemos a la brevedad por acá y por email." };
}
