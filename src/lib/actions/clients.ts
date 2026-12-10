"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { clientSchema, dbErrorMessage, fieldErrors } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function saveClientAction(id: string | null, _: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  const parsed = clientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const data = { ...parsed.data, whatsapp: parsed.data.whatsapp ?? parsed.data.phone };
  const supabase = await createClient();

  let clientId = id;
  if (id) {
    const { error } = await supabase.from("clients").update(data).eq("id", id).eq("business_id", session.business.id);
    if (error) return { error: dbErrorMessage(error.message) };
  } else {
    const { data: row, error } = await supabase
      .from("clients")
      .insert({ ...data, business_id: session.business.id })
      .select("id")
      .single();
    if (error) return { error: dbErrorMessage(error.message) };
    clientId = row.id;
  }
  revalidatePath("/clientes");
  const next = formData.get("next");
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//")) {
    redirect(`${next}${next.includes("?") ? "&" : "?"}cliente=${clientId}`);
  }
  redirect(`/clientes/${clientId}`);
}

export async function deleteClientAction(id: string) {
  const session = await getSession();
  const supabase = await createClient();
  const { error } = await supabase.from("clients").delete().eq("id", id).eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath("/clientes");
  redirect("/clientes?eliminado=1");
}
