import "server-only";
import { env } from "@/lib/env";
import { whatsappNumber } from "@/lib/format";

/**
 * Integración con WhatsApp Business Platform (Cloud API de Meta).
 *
 * Mientras no haya credenciales, la app usa enlaces wa.me (el profesional envía el mensaje
 * desde su propio WhatsApp). Con credenciales, el cron diario envía recordatorios automáticos
 * usando una plantilla aprobada por Meta. Ver README → "WhatsApp Business".
 */
export function isWhatsAppConfigured() {
  return Boolean(env.whatsappToken() && env.whatsappPhoneNumberId());
}

const GRAPH = "https://graph.facebook.com/v21.0";

export async function sendWhatsAppTemplate(params: {
  to: string;
  template: string;
  language?: string;
  bodyParams: string[];
}) {
  if (!isWhatsAppConfigured()) return { ok: false as const, error: "WhatsApp no configurado" };
  const to = whatsappNumber(params.to);
  if (!to) return { ok: false as const, error: "Número inválido" };
  const res = await fetch(`${GRAPH}/${env.whatsappPhoneNumberId()}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.whatsappToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: params.template,
        language: { code: params.language ?? "es_AR" },
        components: [{ type: "body", parameters: params.bodyParams.map((text) => ({ type: "text", text })) }],
      },
    }),
  });
  if (!res.ok) return { ok: false as const, error: `WhatsApp API ${res.status}: ${await res.text()}` };
  return { ok: true as const };
}
