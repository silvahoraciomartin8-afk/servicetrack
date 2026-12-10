import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { ClientForm } from "@/components/clients/client-form";
import type { Client } from "@/lib/types";

export const metadata: Metadata = { title: "Editar cliente" };

export default async function EditClientPage({ params }: PageProps<"/clientes/[id]/editar">) {
  const { id } = await params;
  const session = await getSession();
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("*").eq("id", id).eq("business_id", session.business.id).maybeSingle();
  if (!data) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Editar cliente" back={{ href: `/clientes/${id}`, label: "Volver a la ficha" }} />
      <ClientForm client={data as Client} cancelHref={`/clientes/${id}`} />
    </div>
  );
}
