import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  CalendarCheck2,
  CalendarPlus,
  FilePlus2,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  StickyNote,
  Trash2,
  Wrench,
} from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { deleteClientAction } from "@/lib/actions/clients";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink, Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { str } from "@/components/ui/pagination";
import { QUOTE_STATUS, SERVICE_STATUS, SERVICE_TYPES, VISIT_STATUS } from "@/lib/constants";
import { addDaysKey, formatDateOnly, formatDateTime, formatMoney, fullName, initials, todayIn, toDateKey, whatsappLink, zonedToIso } from "@/lib/format";
import { signedPhotoUrls } from "@/lib/photos";
import type { Client, Quote, Service, ServicePhoto, Visit } from "@/lib/types";

export const metadata: Metadata = { title: "Ficha de cliente" };

type TimelineEntry = {
  kind: "service" | "quote" | "visit";
  date: string; // YYYY-MM-DD
  sortKey: string;
  id: string;
};

export default async function ClientDetailPage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const session = await getSession();
  const { business, plan } = session;
  const tz = business.timezone;
  const supabase = await createClient();

  const { data: clientRow } = await supabase.from("clients").select("*").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!clientRow) notFound();
  const client = clientRow as Client;

  // Filtros del historial
  const today = todayIn(tz);
  const historyLimited = !plan.features.full_history;
  const minDate = historyLimited ? addDaysKey(today, -180) : undefined;
  let from = str(sp.desde);
  const to = str(sp.hasta);
  const type = str(sp.tipo);
  const show = str(sp.ver) ?? "todo";
  if (minDate && (!from || from < minDate)) from = minDate;

  let sq = supabase.from("services").select("*").eq("client_id", id).order("service_date", { ascending: false });
  let qq = supabase.from("quotes").select("*").eq("client_id", id).order("issue_date", { ascending: false });
  let vq = supabase.from("visits").select("*").eq("client_id", id).order("scheduled_at", { ascending: false });
  if (from) {
    sq = sq.gte("service_date", from);
    qq = qq.gte("issue_date", from);
    vq = vq.gte("scheduled_at", zonedToIso(from, "00:00", tz));
  }
  if (to) {
    sq = sq.lte("service_date", to);
    qq = qq.lte("issue_date", to);
    vq = vq.lte("scheduled_at", zonedToIso(to, "23:59", tz));
  }
  if (type) sq = sq.eq("service_type", type);

  const [{ data: servicesData }, { data: quotesData }, { data: visitsData }, { data: allServiceTypes }] = await Promise.all([
    sq,
    qq,
    vq,
    supabase.from("services").select("service_type").eq("client_id", id),
  ]);
  const services = (servicesData ?? []) as Service[];
  const quotes = (quotesData ?? []) as Quote[];
  const visits = (visitsData ?? []) as Visit[];

  const { data: photosData } = services.length
    ? await supabase.from("service_photos").select("*").in("service_id", services.map((s) => s.id))
    : { data: [] };
  const photos = (photosData ?? []) as ServicePhoto[];
  const urls = await signedPhotoUrls(supabase, photos.map((p) => p.storage_path));

  const totalBilled = services.filter((s) => s.status === "completed").reduce((a, s) => a + Number(s.total_price), 0);
  const totalPaid = services.reduce((a, s) => a + Number(s.amount_paid), 0);
  const pendingVisits = visits.filter((v) => v.status === "scheduled" && new Date(v.scheduled_at) >= new Date());

  const entries: TimelineEntry[] = [
    ...(show === "todo" || show === "servicios" ? services.map((s) => ({ kind: "service" as const, date: s.service_date, sortKey: s.service_date + s.created_at, id: s.id })) : []),
    ...(show === "todo" || show === "presupuestos" ? (type ? [] : quotes).map((q) => ({ kind: "quote" as const, date: q.issue_date, sortKey: q.issue_date + q.created_at, id: q.id })) : []),
    ...(show === "todo" || show === "visitas" ? (type ? [] : visits).map((v) => ({ kind: "visit" as const, date: toDateKey(v.scheduled_at, tz), sortKey: toDateKey(v.scheduled_at, tz) + v.scheduled_at, id: v.id })) : []),
  ].sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));

  const byId = {
    service: new Map(services.map((s) => [s.id, s])),
    quote: new Map(quotes.map((q) => [q.id, q])),
    visit: new Map(visits.map((v) => [v.id, v])),
  };
  const types = [...new Set([...SERVICE_TYPES, ...(allServiceTypes ?? []).map((s) => s.service_type as string)])];
  const wa = client.whatsapp || client.phone;
  const cur = business.currency;

  return (
    <>
      <PageHeader
        back={{ href: "/clientes", label: "Clientes" }}
        title={
          <span className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white">{initials(fullName(client))}</span>
            {fullName(client)}
          </span>
        }
        description={`Cliente desde ${formatDateTime(client.created_at, tz, { hour: undefined, minute: undefined })}`}
        actions={
          <>
            <ButtonLink href={`/clientes/${id}/editar`} variant="secondary">
              <Pencil /> Editar
            </ButtonLink>
            <ConfirmButton
              action={deleteClientAction.bind(null, id)}
              title="¿Eliminar este cliente?"
              description="Se eliminarán también sus servicios, presupuestos, visitas y fotos. Esta acción no se puede deshacer."
              confirmLabel="Eliminar definitivamente"
            >
              <Trash2 className="text-red-600" /> Eliminar
            </ConfirmButton>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <ButtonLink href={`/presupuestos/nuevo?cliente=${id}`} variant="secondary" className="h-auto flex-col py-3">
          <FilePlus2 className="text-brand-600" /> Presupuesto
        </ButtonLink>
        <ButtonLink href={`/agenda/nueva?cliente=${id}`} variant="secondary" className="h-auto flex-col py-3">
          <CalendarPlus className="text-brand-600" /> Agendar visita
        </ButtonLink>
        <ButtonLink href={`/servicios/nuevo?cliente=${id}`} variant="secondary" className="h-auto flex-col py-3">
          <Wrench className="text-brand-600" /> Registrar trabajo
        </ButtonLink>
        {wa ? (
          <a href={whatsappLink(wa, `Hola ${client.first_name}, `)} target="_blank" rel="noreferrer" className="inline-flex h-auto flex-col items-center justify-center gap-2 rounded-lg bg-[#1fa855] py-3 text-sm font-medium text-white hover:bg-[#178a45]">
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        ) : (
          <Button variant="secondary" disabled className="h-auto flex-col py-3">
            <MessageCircle /> Sin WhatsApp
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Datos de contacto" />
            <dl className="space-y-3.5 p-5 text-sm">
              <InfoRow icon={Phone} label="Teléfono">
                {client.phone ? <a href={`tel:${client.phone}`} className="hover:text-brand-600">{client.phone}</a> : "—"}
              </InfoRow>
              <InfoRow icon={MessageCircle} label="WhatsApp">{client.whatsapp ?? client.phone ?? "—"}</InfoRow>
              <InfoRow icon={Mail} label="Email">
                {client.email ? <a href={`mailto:${client.email}`} className="break-all hover:text-brand-600">{client.email}</a> : "—"}
              </InfoRow>
              <InfoRow icon={MapPin} label="Dirección">
                {client.address ? (
                  <a
                    className="hover:text-brand-600"
                    target="_blank"
                    rel="noreferrer"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([client.address, client.city].filter(Boolean).join(", "))}`}
                  >
                    {[client.address, client.city].filter(Boolean).join(", ")}
                  </a>
                ) : (
                  client.city ?? "—"
                )}
              </InfoRow>
              {client.notes && (
                <InfoRow icon={StickyNote} label="Observaciones">
                  <span className="whitespace-pre-line">{client.notes}</span>
                </InfoRow>
              )}
            </dl>
          </Card>
          <Card>
            <CardHeader title="Resumen" />
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-b-2xl bg-line">
              <Mini label="Servicios" value={services.length} />
              <Mini label="Presupuestos" value={quotes.length} />
              <Mini label="Facturado" value={formatMoney(totalBilled, cur)} />
              <Mini label="Cobrado" value={formatMoney(totalPaid, cur)} />
            </div>
          </Card>
          {pendingVisits.length > 0 && (
            <Card>
              <CardHeader title="Próximas visitas" />
              <ul className="divide-y divide-line">
                {pendingVisits.map((v) => (
                  <li key={v.id} className="px-5 py-3 text-sm">
                    <p className="font-medium">{formatDateTime(v.scheduled_at, tz)}</p>
                    <p className="text-muted">{v.description ?? "Visita"}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card>
          <CardHeader title="Historial" description="Servicios, presupuestos y visitas en orden cronológico" />
          <form method="get" className="grid gap-2 border-b border-line p-4 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            <select name="ver" defaultValue={show} className="input" aria-label="Mostrar">
              <option value="todo">Todo</option>
              <option value="servicios">Servicios</option>
              <option value="presupuestos">Presupuestos</option>
              <option value="visitas">Visitas</option>
            </select>
            <select name="tipo" defaultValue={type ?? ""} className="input" aria-label="Tipo de servicio">
              <option value="">Todos los tipos</option>
              {types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input type="date" name="desde" defaultValue={str(sp.desde)} min={minDate} className="input" aria-label="Desde" />
            <input type="date" name="hasta" defaultValue={to} className="input" aria-label="Hasta" />
            <Button type="submit" variant="secondary">
              Filtrar
            </Button>
          </form>
          {historyLimited && (
            <p className="border-b border-line bg-brand-50/60 px-5 py-2.5 text-xs text-brand-800 dark:bg-brand-500/10 dark:text-brand-300">
              Con el plan Gratis ves los últimos 6 meses. <Link href="/suscripcion" className="font-semibold underline">Pasate a Profesional</Link> para el historial completo.
            </p>
          )}
          {entries.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted">No hay actividad para los filtros elegidos.</p>
          ) : (
            <ol className="relative space-y-0 p-5">
              {entries.map((e, i) => {
                const last = i === entries.length - 1;
                return (
                  <li key={e.kind + e.id} className="relative flex gap-4 pb-6">
                    {!last && <span className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-px bg-line" />}
                    <TimelineIcon kind={e.kind} />
                    <div className="min-w-0 flex-1 pt-1">
                      {e.kind === "service" && (() => {
                        const s = byId.service.get(e.id)!;
                        const ph = photos.filter((p) => p.service_id === s.id);
                        return (
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link href={`/servicios/${s.id}`} className="font-medium hover:text-brand-600">{s.service_type}</Link>
                              <Badge tone={SERVICE_STATUS[s.status].tone}>{SERVICE_STATUS[s.status].label}</Badge>
                              <span className="ml-auto text-xs text-muted">{formatDateOnly(s.service_date)}</span>
                            </div>
                            {(s.requested_work || s.problem_description) && <p className="mt-1 text-sm text-muted">{s.requested_work || s.problem_description}</p>}
                            {s.materials_used && <p className="mt-1 text-xs text-muted"><span className="font-medium text-ink">Materiales:</span> {s.materials_used}</p>}
                            {s.notes && <p className="mt-1 text-xs text-muted"><span className="font-medium text-ink">Obs. técnicas:</span> {s.notes}</p>}
                            <p className="mt-1 text-xs text-muted">
                              Total {formatMoney(s.total_price, cur)} · Cobrado {formatMoney(s.amount_paid, cur)}
                            </p>
                            {ph.length > 0 && (
                              <div className="mt-2 flex gap-2 overflow-x-auto">
                                {ph.map((p) =>
                                  urls.get(p.storage_path) ? (
                                    <a key={p.id} href={urls.get(p.storage_path)} target="_blank" rel="noreferrer">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img src={urls.get(p.storage_path)} alt={p.caption ?? "Foto del trabajo"} className="size-16 rounded-lg object-cover ring-1 ring-line" />
                                    </a>
                                  ) : null,
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                      {e.kind === "quote" && (() => {
                        const q = byId.quote.get(e.id)!;
                        return (
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={`/presupuestos/${q.id}`} className="font-medium hover:text-brand-600">
                              Presupuesto #{q.number} · {q.title}
                            </Link>
                            <Badge tone={QUOTE_STATUS[q.status].tone}>{QUOTE_STATUS[q.status].label}</Badge>
                            <span className="ml-auto text-xs text-muted">{formatDateOnly(q.issue_date)}</span>
                            <p className="w-full text-sm text-muted">{formatMoney(q.total, cur)}</p>
                          </div>
                        );
                      })()}
                      {e.kind === "visit" && (() => {
                        const v = byId.visit.get(e.id)!;
                        return (
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={`/agenda?fecha=${toDateKey(v.scheduled_at, tz)}`} className="font-medium hover:text-brand-600">
                              Visita · {formatDateTime(v.scheduled_at, tz)}
                            </Link>
                            <Badge tone={VISIT_STATUS[v.status].tone}>{VISIT_STATUS[v.status].label}</Badge>
                            {v.description && <p className="w-full text-sm text-muted">{v.description}</p>}
                          </div>
                        );
                      })()}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}

function InfoRow({ icon: Icon, label, children }: { icon: typeof Phone; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted" />
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="text-ink">{children}</dd>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 truncate text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function TimelineIcon({ kind }: { kind: TimelineEntry["kind"] }) {
  const map = {
    service: { icon: Wrench, cls: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400" },
    quote: { icon: FileText, cls: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300" },
    visit: { icon: CalendarCheck2, cls: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
  }[kind];
  return (
    <span className={`relative z-10 grid size-9 shrink-0 place-items-center rounded-full ring-4 ring-surface ${map.cls}`}>
      <map.icon className="size-4" />
    </span>
  );
}
