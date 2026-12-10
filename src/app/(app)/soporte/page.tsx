import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TicketForm } from "@/components/support/ticket-form";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Soporte" };

export default async function SupportPage() {
  const session = await getSession();
  const supabase = await createClient();
  const { data: tickets } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("business_id", session.business.id)
    .order("created_at", { ascending: false });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Soporte" description="¿Tenés una duda o un problema? Escribinos." />
      <Card className="mb-6">
        <CardHeader title="Nueva consulta" />
        <CardBody>
          <TicketForm />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Tus consultas" />
        {!tickets?.length ? (
          <p className="p-5 text-sm text-muted">No enviaste consultas todavía.</p>
        ) : (
          <ul className="divide-y divide-line">
            {tickets.map((t) => (
              <li key={t.id} className="space-y-2 px-5 py-4">
                <div className="flex items-center gap-2">
                  <p className="flex-1 font-medium">{t.subject}</p>
                  <Badge tone={t.status === "open" ? "amber" : t.status === "answered" ? "blue" : "gray"}>
                    {t.status === "open" ? "Abierta" : t.status === "answered" ? "Respondida" : "Cerrada"}
                  </Badge>
                </div>
                <p className="whitespace-pre-line text-sm text-muted">{t.message}</p>
                <p className="text-xs text-muted">{formatDateTime(t.created_at, session.business.timezone)}</p>
                {t.admin_reply && (
                  <div className="rounded-lg border-l-2 border-brand-500 bg-brand-50/60 px-3 py-2 text-sm dark:bg-brand-500/10">
                    <p className="mb-1 text-xs font-semibold text-brand-700 dark:text-brand-300">Respuesta de ServiceTrack</p>
                    <p className="whitespace-pre-line">{t.admin_reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
