import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { loadFormOptions } from "@/lib/options";
import { loadOpenServices } from "@/lib/services-options";
import { PageHeader } from "@/components/ui/page-header";
import { VisitForm } from "@/components/agenda/visit-form";
import { str } from "@/components/ui/pagination";
import { todayIn } from "@/lib/format";

export const metadata: Metadata = { title: "Agendar visita" };

export default async function NewVisitPage({ searchParams }: PageProps<"/agenda/nueva">) {
  const sp = await searchParams;
  const session = await getSession();
  const [{ clients, technicians }, services] = await Promise.all([loadFormOptions(session.business.id), loadOpenServices(session.business.id)]);
  const date = str(sp.fecha) ?? todayIn(session.business.timezone);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Agendar visita" back={{ href: "/agenda", label: "Agenda" }} />
      <VisitForm
        clients={clients}
        technicians={technicians}
        services={services}
        defaults={{ client_id: str(sp.cliente), service_id: str(sp.servicio), date, time: str(sp.hora) ?? "09:00" }}
        returnTo={`/agenda/nueva?fecha=${date}`}
      />
    </div>
  );
}
