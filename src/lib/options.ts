import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Option = { id: string; label: string; sub?: string | null; address?: string | null };

/** Clientes y técnicos para los selectores de formularios. */
export async function loadFormOptions(businessId: string) {
  const supabase = await createClient();
  const [{ data: clients }, { data: technicians }] = await Promise.all([
    supabase
      .from("clients")
      .select("id, first_name, last_name, phone, address, city")
      .eq("business_id", businessId)
      .order("first_name")
      .limit(2000),
    supabase.from("technicians").select("id, name").eq("business_id", businessId).eq("is_active", true).order("name"),
  ]);
  return {
    clients: (clients ?? []).map((c) => ({
      id: c.id as string,
      label: `${c.first_name} ${c.last_name ?? ""}`.trim(),
      sub: c.phone as string | null,
      address: [c.address, c.city].filter(Boolean).join(", ") || null,
    })) as Option[],
    technicians: (technicians ?? []).map((t) => ({ id: t.id as string, label: t.name as string })) as Option[],
  };
}
