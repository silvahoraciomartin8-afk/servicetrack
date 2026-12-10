"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { fieldErrors, passwordSchema, signInSchema, signUpSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

function translateAuthError(message: string) {
  if (/invalid login credentials/i.test(message)) return "Email o contraseña incorrectos.";
  if (/email not confirmed/i.test(message)) return "Tenés que confirmar tu email. Revisá tu bandeja de entrada.";
  if (/already registered|already been registered/i.test(message)) return "Ya existe una cuenta con ese email.";
  if (/rate limit/i.test(message)) return "Demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (/same.*password/i.test(message)) return "La nueva contraseña debe ser distinta de la anterior.";
  if (/weak|password/i.test(message)) return "La contraseña es demasiado débil.";
  return "No pudimos completar la operación. Probá de nuevo.";
}

function safeNext(next: FormDataEntryValue | null) {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/panel";
}

export async function signInAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: translateAuthError(error.message) };
  redirect(safeNext(formData.get("next")));
}

export async function signUpAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { email, password, full_name, business_name } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, business_name: business_name || full_name },
      emailRedirectTo: `${env.siteUrl()}/auth/confirm?next=/panel`,
    },
  });
  if (error) return { error: translateAuthError(error.message) };
  if (data.session) redirect("/panel?bienvenida=1");
  return {
    ok: true,
    message: `¡Listo! Te enviamos un email a ${email} para confirmar tu cuenta.`,
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestResetAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { fieldErrors: { email: ["Email inválido"] } };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${env.siteUrl()}/auth/confirm?next=/restablecer`,
  });
  if (error && /rate limit/i.test(error.message)) return { error: translateAuthError(error.message) };
  // Por seguridad respondemos igual exista o no la cuenta.
  return { ok: true, message: "Si el email está registrado, vas a recibir un enlace para crear una nueva contraseña." };
}

export async function updatePasswordAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { fieldErrors: { password: [password.error.issues[0].message] } };
  if (formData.get("password") !== formData.get("confirm"))
    return { fieldErrors: { confirm: ["Las contraseñas no coinciden"] } };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: translateAuthError(error.message) };
  return { ok: true, message: "Contraseña actualizada correctamente." };
}
