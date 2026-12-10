"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { dbErrorMessage, fieldErrors, serviceSchema, SERVICE_STATUSES } from "@/lib/validation";
import { PHOTOS_BUCKET } from "@/lib/photos";
import type { ActionState, ServiceStatus } from "@/lib/types";

export async function saveServiceAction(id: string | null, _: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  const parsed = serviceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  let serviceId = id;
  if (id) {
    const { error } = await supabase.from("services").update(parsed.data).eq("id", id).eq("business_id", session.business.id);
    if (error) return { error: dbErrorMessage(error.message) };
  } else {
    const { data, error } = await supabase
      .from("services")
      .insert({ ...parsed.data, business_id: session.business.id })
      .select("id")
      .single();
    if (error) return { error: dbErrorMessage(error.message) };
    serviceId = data.id;
  }
  revalidatePath("/servicios");
  redirect(`/servicios/${serviceId}${id ? "" : "?nuevo=1"}`);
}

export async function updateServiceStatusAction(id: string, status: ServiceStatus) {
  if (!SERVICE_STATUSES.includes(status)) return { error: "Estado inválido" };
  const session = await getSession();
  const supabase = await createClient();
  const { error } = await supabase.from("services").update({ status }).eq("id", id).eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath(`/servicios/${id}`);
  revalidatePath("/servicios");
  return { ok: true };
}

export async function registerPaymentAction(id: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const amount = Number(formData.get("amount_paid"));
  if (!Number.isFinite(amount) || amount < 0) return { fieldErrors: { amount_paid: ["Importe inválido"] } };
  const session = await getSession();
  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({ amount_paid: Math.round(amount * 100) / 100 })
    .eq("id", id)
    .eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  revalidatePath(`/servicios/${id}`);
  return { ok: true, message: "Cobro registrado." };
}

export async function deleteServiceAction(id: string) {
  const session = await getSession();
  const supabase = await createClient();
  const { data: photos } = await supabase.from("service_photos").select("storage_path").eq("service_id", id);
  const { error } = await supabase.from("services").delete().eq("id", id).eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  if (photos?.length) await supabase.storage.from(PHOTOS_BUCKET).remove(photos.map((p) => p.storage_path));
  revalidatePath("/servicios");
  redirect("/servicios");
}

/** Registra una foto ya subida a Storage (la subida se hace desde el navegador). */
export async function addServicePhotoAction(serviceId: string, path: string, caption: string | null) {
  const session = await getSession();
  if (!path.startsWith(`${session.business.id}/${serviceId}/`)) return { error: "Ruta de archivo inválida" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("service_photos")
    .insert({ business_id: session.business.id, service_id: serviceId, storage_path: path, caption });
  if (error) {
    await supabase.storage.from(PHOTOS_BUCKET).remove([path]);
    return { error: dbErrorMessage(error.message) };
  }
  revalidatePath(`/servicios/${serviceId}`);
  return { ok: true };
}

export async function deleteServicePhotoAction(photoId: string) {
  const session = await getSession();
  const supabase = await createClient();
  const { data: photo } = await supabase
    .from("service_photos")
    .select("id, service_id, storage_path")
    .eq("id", photoId)
    .eq("business_id", session.business.id)
    .maybeSingle();
  if (!photo) return { error: "Foto no encontrada" };
  const { error } = await supabase.from("service_photos").delete().eq("id", photoId);
  if (error) return { error: dbErrorMessage(error.message) };
  await supabase.storage.from(PHOTOS_BUCKET).remove([photo.storage_path]);
  revalidatePath(`/servicios/${photo.service_id}`);
  return { ok: true };
}
