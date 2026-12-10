import type { Plan } from "@/lib/types";

export function planFeatureList(p: Pick<Plan, "id" | "max_clients" | "max_quotes_per_month" | "max_technicians" | "features">) {
  const f = p.features;
  const list: string[] = [];
  if (p.id === "business") list.push("Todas las funciones del plan Profesional");
  list.push(p.max_clients ? `Hasta ${p.max_clients} clientes` : "Clientes ilimitados");
  list.push(p.max_quotes_per_month ? `Hasta ${p.max_quotes_per_month} presupuestos por mes` : "Presupuestos ilimitados");
  if (p.id !== "business") list.push("Registro de servicios con fotos");
  if (f.custom_pdf && p.id !== "business") list.push("PDF con tu logo y pie personalizado");
  if (f.full_history && p.id !== "business") list.push("Historial completo de clientes");
  else if (!f.full_history) list.push("Historial de los últimos 6 meses");
  list.push(f.advanced_agenda ? (p.id === "business" ? "Agenda por técnico" : "Agenda avanzada (vista semanal)") : "Agenda básica (día y mes)");
  if (f.stats && p.id !== "business") list.push("Estadísticas e ingresos");
  if (f.team) list.push(`Hasta ${p.max_technicians} técnicos`, "Asignación de trabajos y panel de equipo");
  if (f.advanced_reports) list.push("Reportes avanzados");
  return list;
}
