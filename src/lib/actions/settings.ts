"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import {
  businessSchema,
  dbErrorMessage,
  fieldErrors,
  profileSchema,
  quoteSettingsSchema,
  technicianSchema,
} from "@/lib/validation";
import { WEEKDAYS } from "@/lib/constants";
import type { ActionState } from "@/lib/types";

async function ownerOnly() {
  const session = await getSession();
  if (session.role !== "owner") throw new Error("Solo el titular puede cambiar la configuración del negocio.");
  return session;
}

function done(msg = "Cambios guardados.") {
  revalidatePath("/", "layout");
  return { ok: true, message: msg };
}

export async function updateBusinessAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await ownerOnly();
  const specialties = formData.getAll("specialties").map(String);
  const custom = String(formData.get("custom_specialty") ?? "").trim();
  if (custom) specialties.push(...custom.split(",").map((s) => s.trim()).filter(Boolean));
  const parsed = businessSchema.safeParse({ ...Object.fromEntries(formData), specialties: [...new Set(specialties)] });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  try {
    Intl.DateTimeFormat("es", { timeZone: parsed.data.timezone });
  } catch {
    return { fieldErrors: { timezone: ["Zona horaria inválida"] } };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("businesses").update(parsed.data).eq("id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  return done();
}

export async function updateProfileAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", session.userId);
  if (error) return { error: dbErrorMessage(error.message) };
  return done();
}

export async function updateQuoteSettingsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await ownerOnly();
  const parsed = quoteSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("businesses").update(parsed.data).eq("id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  return done();
}

export async function updateWorkingHoursAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await ownerOnly();
  const hours: Record<string, { enabled: boolean; from: string; to: string }> = {};
  for (const { key, label } of WEEKDAYS) {
    const from = String(formData.get(`${key}_from`) ?? "09:00");
    const to = String(formData.get(`${key}_to`) ?? "18:00");
    const enabled = formData.get(`${key}_enabled`) === "on";
    if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to)) return { error: `Horario inválido el ${label}` };
    if (enabled && from >= to) return { error: `El ${label} la hora de cierre debe ser posterior a la de apertura` };
    hours[key] = { enabled, from, to };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("businesses").update({ working_hours: hours }).eq("id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  return done();
}

export async function updateNotificationPrefsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await ownerOnly();
  const keys = ["upcoming_visits", "pending_quotes", "expiring_quotes", "pending_services", "overdue_services", "whatsapp_reminders"];
  const prefs = Object.fromEntries(keys.map((k) => [k, formData.get(k) === "on"]));
  const supabase = await createClient();
  const { error } = await supabase.from("businesses").update({ notification_prefs: prefs }).eq("id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  return done();
}

export async function setLogoAction(url: string | null): Promise<{ ok?: boolean; error?: string; message?: string }> {
  const session = await ownerOnly();
  if (url && !url.includes(`/logos/${session.business.id}/`)) return { error: "URL de logo inválida" };
  const supabase = await createClient();
  const { error } = await supabase.from("businesses").update({ logo_url: url }).eq("id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  return done("Logo actualizado.");
}

export async function addTechnicianAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await ownerOnly();
  const parsed = technicianSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("technicians").insert({ ...parsed.data, business_id: session.business.id });
  if (error) return { error: dbErrorMessage(error.message) };
  return done("Técnico agregado.");
}

export async function toggleTechnicianAction(id: string, active: boolean) {
  const session = await ownerOnly();
  const supabase = await createClient();
  const { error } = await supabase.from("technicians").update({ is_active: active }).eq("id", id).eq("business_id", session.business.id);
  if (error) return { error: dbErrorMessage(error.message) };
  done();
  return { ok: true };
}
