import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Business, Plan, Profile, Subscription } from "@/lib/types";

export interface SessionContext {
  userId: string;
  email: string;
  profile: Profile;
  business: Business;
  role: "owner" | "technician";
  subscription: Subscription;
  plan: Plan;
}

/** Plan efectivo: si la suscripción venció (con 3 días de gracia) se aplica el plan gratis. */
export function effectivePlanId(sub: Subscription | null): Subscription["plan_id"] {
  if (!sub) return "free";
  const okStatus = ["active", "trialing", "past_due"].includes(sub.status);
  const grace = 3 * 24 * 3600 * 1000;
  const notExpired = !sub.current_period_end || new Date(sub.current_period_end).getTime() > Date.now() - grace;
  return okStatus && notExpired ? sub.plan_id : "free";
}

/** Datos de sesión (memorizados por request). Redirige a /login si no hay usuario. */
export const getSession = cache(async (): Promise<SessionContext> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).single(),
    supabase
      .from("business_members")
      .select("role, business:businesses(*)")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!profile || !membership?.business) {
    // Usuario sin negocio (no debería pasar: lo crea el trigger de alta)
    redirect("/login?error=cuenta");
  }
  const business = membership.business as unknown as Business;

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("business_id", business.id)
    .single();

  const planId = effectivePlanId(subscription as Subscription | null);
  const { data: plan } = await supabase.from("plans").select("*").eq("id", planId).single();

  return {
    userId: auth.user.id,
    email: auth.user.email ?? "",
    profile: profile as Profile,
    business,
    role: membership.role as "owner" | "technician",
    subscription: subscription as Subscription,
    plan: plan as Plan,
  };
});

export async function requireAdmin() {
  const session = await getSession();
  if (!session.profile.is_admin) redirect("/panel");
  return session;
}

export function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
