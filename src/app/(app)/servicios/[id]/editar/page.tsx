import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions } from "@/lib/options";
import { PageHeader } from "@/components/ui/page-header";
import { ServiceForm } from "@/components/services/service-form";
import { todayIn } from "@/lib/format";
import type { Service } from "@/lib/types";

export const metadata: Metadata = { title: "Editar servicio" };

export default async function EditServicePage({ params }: PageProps<"/servicios/[id]/editar">) {
  const { id } = await params;
  const session = await getSession();
  const supabase = await createClient();
  const { data } = await supabase.from("services").select("*").eq("id", id).eq("business_id", session.business.id).maybeSingle();
  if (!data) notFound();
  const { clients, technicians } = await loadFormOptions(session.business.id);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Editar servicio" back={{ href: `/servicios/${id}`, label: "Volver al servicio" }} />
      <ServiceForm
        service={data as Service}
        clients={clients}
        technicians={technicians}
        today={todayIn(session.business.timezone)}
        currency={session.business.currency}
        returnTo={`/servicios/${id}/editar`}
      />
    </div>
  );
}
