import Link from "next/link";
import type { Metadata } from "next";
import { Search, Wrench } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination, pageParam, sanitizeSearch, str } from "@/components/ui/pagination";
import { SERVICE_STATUS, SERVICE_STATUS_ORDER, SERVICE_TYPES } from "@/lib/constants";
import { formatDateOnly, formatMoney, fullName } from "@/lib/format";
import type { ServiceStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Servicios" };
const PAGE_SIZE = 20;

export default async function ServicesPage({ searchParams }: PageProps<"/servicios">) {
  const sp = await searchParams;
  const status = str(sp.estado);
  const type = str(sp.tipo);
  const q = str(sp.q);
  const from = str(sp.desde);
  const to = str(sp.hasta);
  const page = pageParam(sp.pagina);
  const session = await getSession();
  const supabase = await createClient();

  let query = supabase
    .from("services")
    .select("*, client:clients!inner(id, first_name, last_name), technician:technicians(name)", { count: "exact" })
    .eq("business_id", session.business.id);
  if (status === "pendientes") query = query.in("status", ["requested", "quoted", "approved", "scheduled", "in_progress"]);
  else if (status && SERVICE_STATUS_ORDER.includes(status as ServiceStatus)) query = query.eq("status", status);
  if (type) query = query.eq("service_type", type);
  if (from) query = query.gte("service_date", from);
  if (to) query = query.lte("service_date", to);
  if (q) {
    const s = sanitizeSearch(q);
    if (s) query = query.or(`first_name.ilike.*${s}*,last_name.ilike.*${s}*`, { referencedTable: "clients" });
  }
  const { data, count } = await query
    .order("service_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const services = data ?? [];
  const cur = session.business.currency;
  const filtered = Boolean(status || type || q || from || to);

  return (
    <>
      <PageHeader
        title="Servicios"
        description="Trabajos solicitados, en curso y realizados"
        actions={
          <ButtonLink href="/servicios/nuevo">
            <Wrench /> Registrar servicio
          </ButtonLink>
        }
      />
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {[{ k: undefined, l: "Todos" }, { k: "pendientes", l: "Pendientes" }, ...SERVICE_STATUS_ORDER.map((s) => ({ k: s, l: SERVICE_STATUS[s].label }))].map((t) => (
          <Link
            key={t.l}
            href={t.k ? `/servicios?estado=${t.k}` : "/servicios"}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium ${status === t.k ? "border-navy-900 bg-navy-900 text-white dark:border-brand-500 dark:bg-brand-600" : "border-line bg-surface text-muted hover:text-ink"}`}
          >
            {t.l}
          </Link>
        ))}
      </div>
      <div className="card">
        <form method="get" className="grid gap-2 border-b border-line p-4 sm:grid-cols-[1fr_180px_150px_150px_auto]">
          {status && <input type="hidden" name="estado" value={status} />}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Buscar por cliente" className="input pl-9" type="search" />
          </div>
          <select name="tipo" defaultValue={type ?? ""} className="input" aria-label="Tipo">
            <option value="">Todos los tipos</option>
            {SERVICE_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input type="date" name="desde" defaultValue={from} className="input" aria-label="Desde" />
          <input type="date" name="hasta" defaultValue={to} className="input" aria-label="Hasta" />
          <Button variant="secondary" type="submit">
            Filtrar
          </Button>
        </form>
        {services.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={filtered ? "Sin resultados" : "Todavía no registraste servicios"}
            description={filtered ? "Probá con otros filtros." : "Registrá cada trabajo para tener el historial de tus clientes y tus ingresos."}
            action={!filtered && <ButtonLink href="/servicios/nuevo">Registrar servicio</ButtonLink>}
          />
        ) : (
          <ul className="divide-y divide-line">
            {services.map((s) => (
              <li key={s.id}>
                <Link href={`/servicios/${s.id}`} className="flex flex-col gap-1 px-5 py-3.5 hover:bg-bg/60 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{s.service_type}</span>
                      <Badge tone={SERVICE_STATUS[s.status as ServiceStatus].tone}>{SERVICE_STATUS[s.status as ServiceStatus].label}</Badge>
                    </div>
                    <p className="truncate text-sm text-muted">
                      {fullName(s.client)}
                      {s.technician?.name ? ` · ${s.technician.name}` : ""}
                      {s.requested_work ? ` · ${s.requested_work}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-sm sm:text-right">
                    <span className="text-muted">{formatDateOnly(s.service_date)}</span>
                    <span className="w-28 font-medium tabular-nums">{formatMoney(s.total_price, cur)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} basePath="/servicios" params={{ estado: status, tipo: type, q, desde: from, hasta: to }} />
      </div>
    </>
  );
}
