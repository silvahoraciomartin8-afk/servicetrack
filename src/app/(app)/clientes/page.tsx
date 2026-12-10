import Link from "next/link";
import type { Metadata } from "next";
import { MessageCircle, Phone, Search, UserPlus, Users } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink, Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSuccess } from "@/components/ui/field";
import { Pagination, pageParam, sanitizeSearch, str } from "@/components/ui/pagination";
import { formatDateTime, fullName, initials, whatsappLink } from "@/lib/format";
import type { Client } from "@/lib/types";

export const metadata: Metadata = { title: "Clientes" };
const PAGE_SIZE = 20;

export default async function ClientsPage({ searchParams }: PageProps<"/clientes">) {
  const sp = await searchParams;
  const q = str(sp.q);
  const city = str(sp.localidad);
  const order = str(sp.orden) ?? "recientes";
  const page = pageParam(sp.pagina);
  const session = await getSession();
  const supabase = await createClient();

  let query = supabase
    .from("clients")
    .select("*", { count: "exact" })
    .eq("business_id", session.business.id);
  if (q) {
    const s = sanitizeSearch(q);
    if (s) query = query.or(`first_name.ilike.*${s}*,last_name.ilike.*${s}*,phone.ilike.*${s}*,whatsapp.ilike.*${s}*,email.ilike.*${s}*`);
  }
  if (city) query = query.eq("city", city);
  query =
    order === "nombre"
      ? query.order("first_name").order("last_name")
      : query.order("created_at", { ascending: order === "antiguos" });
  const { data, count } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const clients = (data ?? []) as Client[];

  const { data: citiesRaw } = await supabase
    .from("clients")
    .select("city")
    .eq("business_id", session.business.id)
    .not("city", "is", null)
    .limit(1000);
  const cities = [...new Set((citiesRaw ?? []).map((c) => c.city as string).filter(Boolean))].sort();

  const limit = session.plan.max_clients;
  const totalAll = q || city ? null : count;

  return (
    <>
      <PageHeader
        title="Clientes"
        description={
          limit && totalAll !== null
            ? `${totalAll} de ${limit} clientes de tu plan ${session.plan.name}`
            : "Toda la información de tus clientes en un solo lugar"
        }
        actions={
          <ButtonLink href="/clientes/nuevo">
            <UserPlus /> Nuevo cliente
          </ButtonLink>
        }
      />
      {sp.eliminado && (
        <div className="mb-4">
          <FormSuccess message="Cliente eliminado." />
        </div>
      )}
      <div className="card">
        <form className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row" method="get">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Buscar por nombre, teléfono o email" className="input pl-9" type="search" />
          </div>
          <select name="localidad" defaultValue={city ?? ""} className="input sm:w-48">
            <option value="">Todas las localidades</option>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select name="orden" defaultValue={order} className="input sm:w-40">
            <option value="recientes">Más recientes</option>
            <option value="antiguos">Más antiguos</option>
            <option value="nombre">Nombre A-Z</option>
          </select>
          <Button type="submit" variant="secondary">
            Filtrar
          </Button>
        </form>

        {clients.length === 0 ? (
          <EmptyState
            icon={Users}
            title={q || city ? "Sin resultados" : "Todavía no tenés clientes"}
            description={q || city ? "Probá con otra búsqueda o quitá los filtros." : "Registrá tu primer cliente en menos de un minuto."}
            action={
              !(q || city) && (
                <ButtonLink href="/clientes/nuevo">
                  <UserPlus /> Registrar cliente
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-medium">Cliente</th>
                    <th className="px-5 py-3 font-medium">Contacto</th>
                    <th className="px-5 py-3 font-medium">Localidad</th>
                    <th className="px-5 py-3 font-medium">Alta</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {clients.map((c) => (
                    <tr key={c.id} className="group hover:bg-bg/60">
                      <td className="px-5 py-3">
                        <Link href={`/clientes/${c.id}`} className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy-100 text-xs font-semibold text-navy-700 dark:bg-navy-800 dark:text-navy-100">
                            {initials(fullName(c))}
                          </span>
                          <span className="font-medium text-ink group-hover:text-brand-600">{fullName(c)}</span>
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-muted">
                        <div>{c.phone ?? "—"}</div>
                        {c.email && <div className="text-xs">{c.email}</div>}
                      </td>
                      <td className="px-5 py-3 text-muted">{c.city ?? "—"}</td>
                      <td className="px-5 py-3 text-muted">{formatDateTime(c.created_at, session.business.timezone, { hour: undefined, minute: undefined })}</td>
                      <td className="px-5 py-3 text-right">
                        {(c.whatsapp || c.phone) && (
                          <a
                            href={whatsappLink(c.whatsapp || c.phone, `Hola ${c.first_name}, `)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-grid size-8 place-items-center rounded-lg text-[#1fa855] hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                            title="Escribir por WhatsApp"
                          >
                            <MessageCircle className="size-4" />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {clients.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <Link href={`/clientes/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-100 text-xs font-semibold text-navy-700 dark:bg-navy-800 dark:text-navy-100">
                      {initials(fullName(c))}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{fullName(c)}</span>
                      <span className="block truncate text-xs text-muted">{[c.phone, c.city].filter(Boolean).join(" · ") || "Sin datos de contacto"}</span>
                    </span>
                  </Link>
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="grid size-9 place-items-center rounded-lg text-muted" aria-label="Llamar">
                      <Phone className="size-4" />
                    </a>
                  )}
                  {(c.whatsapp || c.phone) && (
                    <a href={whatsappLink(c.whatsapp || c.phone, `Hola ${c.first_name}, `)} target="_blank" rel="noreferrer" className="grid size-9 place-items-center rounded-lg text-[#1fa855]" aria-label="WhatsApp">
                      <MessageCircle className="size-4" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} basePath="/clientes" params={{ q, localidad: city, orden: order }} />
      </div>
    </>
  );
}
