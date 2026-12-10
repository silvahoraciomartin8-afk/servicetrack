import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function loadOpenServices(businessId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("services")
    .select("id, client_id, service_type, service_date, status")
    .eq("business_id", businessId)
    .not("status", "in", "(completed,cancelled)")
    .order("service_date", { ascending: false })
    .limit(500);
  return (data ?? []).map((s) => ({ id: s.id as string, client_id: s.client_id as string, label: `${s.service_type} (${String(s.service_date).split("-").reverse().join("/")})` }));
}
