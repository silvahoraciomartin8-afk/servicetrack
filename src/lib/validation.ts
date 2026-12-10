import { z } from "zod";

const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .optional()
    .transform((v) => (v ? v : null));

const phone = z
  .string()
  .trim()
  .max(30)
  .optional()
  .refine((v) => !v || /^[+\d\s()-]{6,30}$/.test(v), "Teléfono inválido")
  .transform((v) => (v ? v : null));

const email = z
  .string()
  .trim()
  .max(200)
  .optional()
  .refine((v) => !v || z.email().safeParse(v).success, "Email inválido")
  .transform((v) => (v ? v.toLowerCase() : null));

const money = z.coerce
  .number({ message: "Ingresá un número" })
  .min(0, "No puede ser negativo")
  .max(999_999_999, "Importe demasiado alto")
  .transform((v) => Math.round(v * 100) / 100);

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");
const uuid = z.uuid("Seleccioná una opción válida");
const optionalUuid = z
  .string()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || z.uuid().safeParse(v).success, "Opción inválida");

export const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "Máximo 72 caracteres");

export const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Ingresá tu nombre").max(120),
  business_name: z.string().trim().max(120).optional(),
  email: z.email("Email inválido").trim().toLowerCase(),
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: z.email("Email inválido").trim().toLowerCase(),
  password: z.string().min(1, "Ingresá tu contraseña"),
});

export const clientSchema = z.object({
  first_name: z.string().trim().min(1, "El nombre es obligatorio").max(100),
  last_name: z.string().trim().max(100).default(""),
  phone,
  whatsapp: phone,
  email,
  address: optionalText(200),
  city: optionalText(100),
  notes: optionalText(2000),
});

export const SERVICE_STATUSES = [
  "requested",
  "quoted",
  "approved",
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export const serviceSchema = z.object({
  client_id: uuid,
  technician_id: optionalUuid,
  service_type: z.string().trim().min(2, "Indicá el tipo de servicio").max(120),
  problem_description: optionalText(3000),
  requested_work: optionalText(3000),
  address: optionalText(200),
  service_date: dateKey,
  materials_used: optionalText(3000),
  materials_cost: money,
  labor_cost: money,
  total_price: money,
  amount_paid: money,
  status: z.enum(SERVICE_STATUSES),
  notes: optionalText(3000),
});

export const quoteItemSchema = z.object({
  kind: z.enum(["labor", "material"]),
  description: z.string().trim().min(1, "Describí el ítem").max(300),
  quantity: z.coerce.number().positive("Cantidad mayor a 0").max(1_000_000),
  unit_price: money,
});

export const quoteSchema = z
  .object({
    client_id: uuid,
    title: z.string().trim().min(2, "Poné un título").max(150),
    issue_date: dateKey,
    valid_until: dateKey,
    discount_type: z.enum(["percent", "amount"]),
    discount_value: money,
    terms: optionalText(4000),
    notes: optionalText(4000),
    items: z.array(quoteItemSchema).min(1, "Agregá al menos un trabajo o material").max(100),
  })
  .refine((q) => q.valid_until >= q.issue_date, {
    message: "El vencimiento debe ser posterior a la emisión",
    path: ["valid_until"],
  })
  .refine((q) => q.discount_type !== "percent" || q.discount_value <= 100, {
    message: "El descuento no puede superar el 100%",
    path: ["discount_value"],
  });

export const visitSchema = z.object({
  client_id: uuid,
  service_id: optionalUuid,
  technician_id: optionalUuid,
  date: dateKey,
  time: z.string().regex(/^\d{2}:\d{2}$/, "Horario inválido"),
  duration_minutes: z.coerce.number().int().min(15).max(1440),
  address: optionalText(200),
  description: optionalText(2000),
  notes: optionalText(2000),
});

export const technicianSchema = z.object({
  name: z.string().trim().min(2, "Ingresá el nombre").max(120),
  phone,
  email,
  specialty: optionalText(100),
});

export const businessSchema = z.object({
  name: z.string().trim().min(2, "Ingresá el nombre del negocio").max(120),
  phone,
  whatsapp: phone,
  email,
  address: optionalText(200),
  city: optionalText(100),
  tax_id: optionalText(40),
  currency: z.string().length(3),
  timezone: z.string().min(3).max(60),
  specialties: z.array(z.string().trim().min(1).max(60)).max(20),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Ingresá tu nombre").max(120),
  phone,
});

export const quoteSettingsSchema = z.object({
  quote_terms: z.string().trim().max(4000),
  quote_validity_days: z.coerce.number().int().min(1).max(365),
  quote_footer: optionalText(500),
});

export const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Contanos el asunto").max(150),
  message: z.string().trim().min(10, "Describí el problema con un poco más de detalle").max(5000),
});

/** Convierte errores de Zod en { campo: [mensajes] } */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** Traduce errores de la base a mensajes para el usuario. */
export function dbErrorMessage(message: string | undefined) {
  if (!message) return "Ocurrió un error inesperado. Probá de nuevo.";
  const m = message.match(/PLAN_LIMIT_\w+: (.*)/);
  if (m) return m[1] + " Mejorá tu plan desde Suscripción.";
  if (message.includes("row-level security")) return "No tenés permiso para realizar esta acción (¿tu cuenta está suspendida?).";
  if (message.includes("violates foreign key")) return "El registro está relacionado con otros datos.";
  return message;
}
