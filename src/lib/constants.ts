import type { QuoteStatus, ServiceStatus, VisitStatus } from "./types";

export type Tone = "gray" | "blue" | "indigo" | "amber" | "green" | "red" | "violet" | "cyan";

export const SERVICE_STATUS: Record<ServiceStatus, { label: string; tone: Tone }> = {
  requested: { label: "Solicitado", tone: "gray" },
  quoted: { label: "Presupuestado", tone: "violet" },
  approved: { label: "Aprobado", tone: "cyan" },
  scheduled: { label: "Programado", tone: "blue" },
  in_progress: { label: "En ejecución", tone: "amber" },
  completed: { label: "Finalizado", tone: "green" },
  cancelled: { label: "Cancelado", tone: "red" },
};
export const SERVICE_STATUS_ORDER: ServiceStatus[] = [
  "requested",
  "quoted",
  "approved",
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
];

export const QUOTE_STATUS: Record<QuoteStatus, { label: string; tone: Tone }> = {
  draft: { label: "Borrador", tone: "gray" },
  sent: { label: "Enviado", tone: "blue" },
  accepted: { label: "Aceptado", tone: "green" },
  rejected: { label: "Rechazado", tone: "red" },
  expired: { label: "Vencido", tone: "amber" },
};

export const VISIT_STATUS: Record<VisitStatus, { label: string; tone: Tone }> = {
  scheduled: { label: "Agendada", tone: "blue" },
  completed: { label: "Realizada", tone: "green" },
  cancelled: { label: "Cancelada", tone: "red" },
};

export const SPECIALTIES = [
  "Electricidad",
  "Plomería",
  "Gas",
  "Refrigeración",
  "Aire acondicionado",
  "Instalaciones",
  "Mantenimiento general",
  "Cerrajería",
  "Pintura",
  "Albañilería",
  "Carpintería",
  "Herrería",
  "Electrodomésticos",
  "Redes y cámaras",
  "Energía solar",
];

export const SERVICE_TYPES = [
  "Instalación",
  "Reparación",
  "Mantenimiento",
  "Revisión / diagnóstico",
  "Urgencia",
  "Presupuesto en domicilio",
];

export const CURRENCIES = [
  { code: "ARS", label: "Peso argentino (ARS)" },
  { code: "USD", label: "Dólar estadounidense (USD)" },
  { code: "UYU", label: "Peso uruguayo (UYU)" },
  { code: "CLP", label: "Peso chileno (CLP)" },
  { code: "MXN", label: "Peso mexicano (MXN)" },
  { code: "COP", label: "Peso colombiano (COP)" },
  { code: "PEN", label: "Sol peruano (PEN)" },
  { code: "EUR", label: "Euro (EUR)" },
];

export const TIMEZONES = [
  "America/Argentina/Buenos_Aires",
  "America/Argentina/Cordoba",
  "America/Argentina/Mendoza",
  "America/Montevideo",
  "America/Santiago",
  "America/Sao_Paulo",
  "America/Asuncion",
  "America/La_Paz",
  "America/Lima",
  "America/Bogota",
  "America/Mexico_City",
  "America/New_York",
  "Europe/Madrid",
];

export const WEEKDAYS: { key: string; label: string }[] = [
  { key: "mon", label: "Lunes" },
  { key: "tue", label: "Martes" },
  { key: "wed", label: "Miércoles" },
  { key: "thu", label: "Jueves" },
  { key: "fri", label: "Viernes" },
  { key: "sat", label: "Sábado" },
  { key: "sun", label: "Domingo" },
];
