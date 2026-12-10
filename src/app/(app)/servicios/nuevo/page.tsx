import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { loadFormOptions } from "@/lib/options";
import { PageHeader } from "@/components/ui/page-header";
import { ServiceForm } from "@/components/services/service-form";
import { str } from "@/components/ui/pagination";
import { todayIn } from "@/lib/format";

export const metadata: Metadata = { title: "Registrar servicio" };

export default async function NewServicePage({ searchParams }: PageProps<"/servicios/nuevo">) {
  const sp = await searchParams;
  const session = await getSession();
  const { clients, technicians } = await loadFormOptions(session.business.id);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Registrar servicio" back={{ href: "/servicios", label: "Servicios" }} />
      <ServiceForm
        clients={clients}
        technicians={technicians}
        defaultClientId={str(sp.cliente)}
        today={todayIn(session.business.timezone)}
        currency={session.business.currency}
        returnTo="/servicios/nuevo"
      />
    </div>
  );
}
