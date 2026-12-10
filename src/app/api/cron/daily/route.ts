import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { isWhatsAppConfigured, sendWhatsAppTemplate } from "@/lib/integrations/whatsapp";
import { formatDateTime } from "@/lib/format";

/**
 * Tarea diaria (Vercel Cron, ver vercel.json):
 *  1. Genera notificaciones para todos los negocios activos.
 *  2. Marca como vencidas las suscripciones canceladas cuyo período terminó.
 *  3. Si WhatsApp Business está configurado, envía recordatorios de las visitas de mañana.
 */
export async function GET(request: NextRequest) {
  const secret = env.cronSecret();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const db = createAdminClient();
  const { data: businesses } = await db.from("businesses").select("id, name, timezone, notification_prefs").eq("status", "active");
  let notifications = 0;
  for (const b of businesses ?? []) {
    const { data } = await db.rpc("refresh_notifications", { bid: b.id });
    notifications += Number(data ?? 0);
  }

  const now = new Date().toISOString();
  await db
    .from("subscriptions")
    .update({ status: "expired" })
    .in("status", ["cancelled", "past_due"])
    .lt("current_period_end", now);

  let reminders = 0;
  if (isWhatsAppConfigured()) {
    const from = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    const to = new Date(Date.now() + 36 * 3600 * 1000).toISOString();
    const { data: visits } = await db
      .from("visits")
      .select("id, scheduled_at, address, business_id, client:clients(first_name, phone, whatsapp)")
      .eq("status", "scheduled")
      .is("reminder_sent_at", null)
      .gte("scheduled_at", from)
      .lte("scheduled_at", to)
      .limit(500);
    const byId = new Map((businesses ?? []).map((b) => [b.id, b]));
    for (const v of visits ?? []) {
      const b = byId.get(v.business_id);
      const client = v.client as unknown as { first_name: string; phone: string | null; whatsapp: string | null } | null;
      if (!b || !(b.notification_prefs as { whatsapp_reminders?: boolean })?.whatsapp_reminders) continue;
      const phone = client?.whatsapp || client?.phone;
      if (!phone) continue;
      const r = await sendWhatsAppTemplate({
        to: phone,
        template: process.env.WHATSAPP_REMINDER_TEMPLATE || "recordatorio_visita",
        bodyParams: [client!.first_name, formatDateTime(v.scheduled_at, b.timezone), v.address ?? "", b.name],
      });
      if (r.ok) {
        reminders++;
        await db.from("visits").update({ reminder_sent_at: now }).eq("id", v.id);
      }
    }
  }
  return NextResponse.json({ ok: true, businesses: businesses?.length ?? 0, notifications, reminders });
}
