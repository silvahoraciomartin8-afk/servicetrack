"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function respondPublicQuoteAction(token: string, accept: boolean) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_public_quote", { token, accept });
  if (error) return { error: "No pudimos registrar tu respuesta. Probá de nuevo." };
  revalidatePath(`/p/${token}`);
  return { ok: true, status: data as string };
}
