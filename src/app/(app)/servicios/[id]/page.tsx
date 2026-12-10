import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarPlus, FileText, MapPin, MessageCircle, Pencil, Trash2, User } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { deleteServiceAction } from "@/lib/actions/services";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { FormSuccess } from "@/components/ui/field";
import { ServiceStatusChanger } from "@/components/services/status-changer";
import { DeletePhotoButton, PhotoUploader } from "@/components/services/photo-uploader";
import { PaymentForm } from "@/components/services/payment-form";
import { SERVICE_STATUS, VISIT_STATUS } from "@/lib/constants";
import { formatDateOnly, formatDateTime, formatMoney, fullName, whatsappLink } from "@/lib/format";
import { signedPhotoUrls } from "@/lib/photos";
import type { Service, ServicePhoto, Visit } from "@/lib/types";

export const metadata: Metadata = { title: "Servicio" };

export default async function ServiceDetailPage({ params, searchParams }: PageProps<"/servicios/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const session = await getSession();
  const { business } = session;
  const supabase = await createClient();
  const { data } = await supabase
    .from("services")
    .select("*, client:clients(*), technician:technicians(name), quote:quotes(id, number, title)")
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();
  if (!data) notFound();
  const s = data as Service & {
    client: { id: string; first_name: string; last_name: string; phone: string | null; whatsapp: string | null };
    technician: { name: string } | null;
    quote: { id: string; number: number; title: string } | null;
  };
  const [{ data: photosData }, { data: visitsData }] = await Promise.all([
    supabase.from("service_photos").select("*").eq("service_id", id).order("created_at"),
    supabase.from("visits").select("*").eq("service_id", id).order("scheduled_at", { ascending: false }),
  ]);
  const photos = (photosData ?? []) as ServicePhoto[];
  const visits = (visitsData ?? []) as Visit[];
  const urls = await signedPhotoUrls(supabase, photos.map((p) => p.storage_path));
  const cur = business.currency;
  const balance = Number(s.total_price) - Number(s.amount_paid);
  const wa = s.client.whatsapp || s.client.phone;

  return (
    <>
      <PageHeader
        back={{ href: "/servicios", label: "Servicios" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {s.service_type} <Badge tone={SERVICE_STATUS[s.status].tone}>{SERVICE_STATUS[s.status].label}</Badge>
          </span>
        }
        description={`${fullName(s.client)} · ${formatDateOnly(s.service_date)}`}
        actions={
          <>
            {wa && (
              <a
                href={whatsappLink(wa, `Hola ${s.client.first_name}, te escribo por el trabajo de ${s.service_type.toLowerCase()}.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1fa855] px-4 text-sm font-medium text-white hover:bg-[#178a45]"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            )}
            <ButtonLink href={`/agenda/nueva?cliente=${s.client_id}&servicio=${s.id}`} variant="secondary">
              <CalendarPlus /> Agendar visita
            </ButtonLink>
            <ButtonLink href={`/servicios/${id}/editar`} variant="secondary">
              <Pencil /> Editar
            </ButtonLink>
            <ConfirmButton
              action={deleteServiceAction.bind(null, id)}
              title="¿Eliminar este servicio?"
              description="Se eliminarán también sus fotos. Esta acción no se puede deshacer."
              confirmLabel="Eliminar"
            >
              <Trash2 className="text-red-600" />
            </ConfirmButton>
          </>
        }
      />
      {sp.nuevo && (
        <div className="mb-4">
          <FormSuccess message="Servicio registrado. Podés sumar fotos del trabajo abajo." />
        </div>
      )}

      <Card className="mb-6 p-5">
        <p className="mb-3 text-[13px] font-medium text-muted">Actualizar estado</p>
        <ServiceStatusChanger id={s.id} status={s.status} />
        {s.completed_at && <p className="mt-3 text-xs text-muted">Finalizado el {formatDateTime(s.completed_at, business.timezone)}</p>}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Detalle del trabajo" />
            <dl className="grid gap-5 p-5 text-sm sm:grid-cols-2">
              <Item label="Cliente">
                <Link href={`/clientes/${s.client_id}`} className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline dark:text-brand-400">
                  <User className="size-3.5" /> {fullName(s.client)}
                </Link>
              </Item>
              <Item label="Técnico responsable">{s.technician?.name ?? "Sin asignar"}</Item>
              <Item label="Dirección">
                {s.address ? (
                  <a className="inline-flex items-center gap-1.5 hover:text-brand-600" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`}>
                    <MapPin className="size-3.5" /> {s.address}
                  </a>
                ) : (
                  "—"
                )}
              </Item>
              <Item label="Presupuesto de origen">
                {s.quote ? (
                  <Link href={`/presupuestos/${s.quote.id}`} className="inline-flex items-center gap-1.5 text-brand-600 hover:underline dark:text-brand-400">
                    <FileText className="size-3.5" /> #{s.quote.number} · {s.quote.title}
                  </Link>
                ) : (
                  "—"
                )}
              </Item>
              <Item label="Descripción del problema" wide>{s.problem_description || "—"}</Item>
              <Item label="Trabajo solicitado" wide>{s.requested_work || "—"}</Item>
              <Item label="Materiales utilizados" wide>{s.materials_used || "—"}</Item>
              <Item label="Observaciones técnicas" wide>{s.notes || "—"}</Item>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Fotografías del trabajo" description="Antes, durante y después. Solo vos podés verlas." />
            <div className="grid grid-cols-3 gap-3 p-5 sm:grid-cols-4 md:grid-cols-5">
              {photos.map((p) => (
                <div key={p.id} className="group relative aspect-square overflow-hidden rounded-xl ring-1 ring-line">
                  {urls.get(p.storage_path) && (
                    <a href={urls.get(p.storage_path)} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={urls.get(p.storage_path)} alt={p.caption ?? "Foto del trabajo"} className="size-full object-cover" />
                    </a>
                  )}
                  <DeletePhotoButton photoId={p.id} />
                </div>
              ))}
              <PhotoUploader businessId={business.id} serviceId={s.id} />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Importes" />
            <dl className="space-y-2.5 p-5 text-sm">
              <Row label="Materiales" value={formatMoney(s.materials_cost, cur)} />
              <Row label="Mano de obra" value={formatMoney(s.labor_cost, cur)} />
              <div className="border-t border-line pt-2.5">
                <Row label="Precio total" value={formatMoney(s.total_price, cur)} strong />
              </div>
              <Row label="Cobrado" value={formatMoney(s.amount_paid, cur)} />
              <Row label="Saldo" value={formatMoney(balance, cur)} tone={balance > 0 ? "text-amber-600" : "text-emerald-600"} />
            </dl>
            <div className="border-t border-line p-5">
              <PaymentForm id={s.id} amountPaid={Number(s.amount_paid)} total={Number(s.total_price)} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Visitas" />
            {visits.length === 0 ? (
              <p className="p-5 text-sm text-muted">Sin visitas asociadas.</p>
            ) : (
              <ul className="divide-y divide-line">
                {visits.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
                    <span>{formatDateTime(v.scheduled_at, business.timezone)}</span>
                    <Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function Item({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="whitespace-pre-line text-ink">{children}</dd>
    </div>
  );
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-base font-semibold" : ""} ${tone ?? ""}`}>{value}</dd>
    </div>
  );
}
