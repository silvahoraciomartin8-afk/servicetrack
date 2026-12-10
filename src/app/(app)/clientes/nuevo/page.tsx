import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ClientForm } from "@/components/clients/client-form";
import { str } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Nuevo cliente" };

export default async function NewClientPage({ searchParams }: PageProps<"/clientes/nuevo">) {
  const sp = await searchParams;
  const next = str(sp.volver);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Nuevo cliente" back={{ href: next ?? "/clientes", label: "Volver" }} />
      <ClientForm next={next} cancelHref={next ?? "/clientes"} />
    </div>
  );
}
