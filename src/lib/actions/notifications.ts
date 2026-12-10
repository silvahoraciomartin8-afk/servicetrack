"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";

export async function openNotificationAction(id: string, link: string | null) {
  const session = await getSession();
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("business_id", session.business.id);
  revalidatePath("/", "layout");
  redirect(link && link.startsWith("/") ? link : "/notificaciones");
}

export async function markAllReadAction() {
  const session = await getSession();
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("business_id", session.business.id).is("read_at", null);
  revalidatePath("/", "layout");
}

export async function clearReadAction() {
  const session = await getSession();
  const supabase = await createClient();
  await supabase.from("notifications").delete().eq("business_id", session.business.id).not("read_at", "is", null);
  revalidatePath("/notificaciones");
}
