import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, MessageCircle, Trash2 } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions } from "@/lib/options";
import { loadOpenServices } from "@/lib/services-options";
import { deleteVisitAction } from "@/lib/actions/visits";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { VisitForm } from "@/components/agenda/visit-form";
import { VisitStatusButtons } from "@/components/agenda/visit-actions";
import { VISIT_STATUS } from "@/lib/constants";
import { formatDateTime, fullName, isoToZoned, whatsappLink } from "@/lib/format";
import type { Visit } from "@/lib/types";

export const metadata: Metadata = { title: "Visita" };

export default async function VisitPage({ params }: PageProps<"/agenda/visita/[id]">) {
  const { id } = await params;
  const session = await getSession();
  const tz = session.business.timezone;
  const supabase = await createClient();
  const { data } = await supabase
    .from("visits")
    .select("*, client:clients(id, first_name, last_name, phone, whatsapp)")
    .eq("id", id)
    .eq("business_id", session.business.id)
    .maybeSingle();
  if (!data) notFound();
  const visit = data as Visit & { client: { id: string; first_name: string; last_name: string; phone: string | null; whatsapp: string | null } };
  const [{ clients, technicians }, services] = await Promise.all([loadFormOptions(session.business.id), loadOpenServices(session.business.id)]);
  const z = isoToZoned(visit.scheduled_at, tz);
  const wa = visit.client.whatsapp || visit.client.phone;
  const reminder = `Hola ${visit.client.first_name}! Te recuerdo la visita programada para el ${formatDateTime(visit.scheduled_at, tz)}${visit.address ? ` en ${visit.address}` : ""}. ${session.business.name}`;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={{ href: `/agenda?fecha=${z.date}&vista=dia`, label: "Agenda" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Visita · {fullName(visit.client)} <Badge tone={VISIT_STATUS[visit.status].tone}>{VISIT_STATUS[visit.status].label}</Badge>
          </span>
        }
        description={formatDateTime(visit.scheduled_at, tz)}
        actions={
          <>
            {wa && (
              <a href={whatsappLink(wa, reminder)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1fa855] px-4 text-sm font-medium text-white hover:bg-[#178a45]">
                <MessageCircle className="size-4" /> Enviar recordatorio
              </a>
            )}
            <ConfirmButton action={deleteVisitAction.bind(null, id)} title="¿Eliminar esta visita?" confirmLabel="Eliminar">
              <Trash2 className="text-red-600" />
            </ConfirmButton>
          </>
        }
      />
      <Card className="mb-6 space-y-3 p-5">
        <VisitStatusButtons id={visit.id} status={visit.status} />
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <Link href={`/clientes/${visit.client.id}`} className="text-brand-600 hover:underline dark:text-brand-400">Ver ficha del cliente</Link>
          {visit.service_id && <Link href={`/servicios/${visit.service_id}`} className="text-brand-600 hover:underline dark:text-brand-400">Ver servicio</Link>}
          {visit.address && (
            <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(visit.address)}`} className="inline-flex items-center gap-1 hover:text-ink">
              <MapPin className="size-3.5" /> Cómo llegar
            </a>
          )}
        </div>
      </Card>
      <h2 className="mb-3 text-[15px] font-semibold">Reprogramar o editar</h2>
      <VisitForm visit={visit} clients={clients} technicians={technicians} services={services} defaults={{ date: z.date, time: z.time }} returnTo={`/agenda/visita/${id}`} />
    </div>
  );
}
