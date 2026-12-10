import Link from "next/link";
import type { Metadata } from "next";
import { AlarmClock, CalendarPlus, ChevronLeft, ChevronRight, Lock, MapPin } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { FormSuccess } from "@/components/ui/field";
import { str } from "@/components/ui/pagination";
import { cn } from "@/components/ui/cn";
import { addDaysKey, formatTime, fullName, todayIn, toDateKey, zonedToIso, formatDateTime } from "@/lib/format";
import { addMonthsKey, dayLabel, DAYS_SHORT, daysInRange, monthGrid, monthLabel, startOfMonth, startOfWeek } from "@/lib/calendar";
import type { Visit } from "@/lib/types";

export const metadata: Metadata = { title: "Agenda" };

type VisitRow = Visit & { client: { first_name: string; last_name: string } | null; technician: { name: string } | null };

export default async function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  const sp = await searchParams;
  const session = await getSession();
  const { business, plan } = session;
  const tz = business.timezone;
  const today = todayIn(tz);
  const date = str(sp.fecha) && /^\d{4}-\d{2}-\d{2}$/.test(String(sp.fecha)) ? String(sp.fecha) : today;
  const requested = str(sp.vista) ?? (plan.features.advanced_agenda ? "semana" : "dia");
  const advanced = plan.features.advanced_agenda;
  const view = requested === "semana" && !advanced ? "dia" : (requested as "dia" | "semana" | "mes");
  const tech = advanced ? str(sp.tecnico) : undefined;

  let from: string, to: string;
  if (view === "dia") {
    from = date;
    to = date;
  } else if (view === "semana") {
    from = startOfWeek(date);
    to = addDaysKey(from, 6);
  } else {
    const grid = monthGrid(date);
    from = grid[0];
    to = grid[grid.length - 1];
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const in48hIso = zonedToIso(addDaysKey(today, 2), "23:59", tz);
  let q = supabase
    .from("visits")
    .select("*, client:clients(first_name, last_name), technician:technicians(name)")
    .eq("business_id", business.id)
    .gte("scheduled_at", zonedToIso(from, "00:00", tz))
    .lt("scheduled_at", zonedToIso(addDaysKey(to, 1), "00:00", tz))
    .order("scheduled_at");
  if (tech) q = q.eq("technician_id", tech);
  const [{ data }, { data: upcomingData }, { data: technicians }] = await Promise.all([
    q,
    supabase
      .from("visits")
      .select("*, client:clients(first_name, last_name), technician:technicians(name)")
      .eq("business_id", business.id)
      .eq("status", "scheduled")
      .gte("scheduled_at", nowIso)
      .lte("scheduled_at", in48hIso)
      .order("scheduled_at")
      .limit(5),
    supabase.from("technicians").select("id, name").eq("business_id", business.id).eq("is_active", true),
  ]);
  const visits = (data ?? []) as VisitRow[];
  const upcoming = (upcomingData ?? []) as VisitRow[];
  const byDay = new Map<string, VisitRow[]>();
  visits.forEach((v) => {
    const k = toDateKey(v.scheduled_at, tz);
    byDay.set(k, [...(byDay.get(k) ?? []), v]);
  });

  const step = view === "dia" ? (n: number) => addDaysKey(date, n) : view === "semana" ? (n: number) => addDaysKey(date, 7 * n) : (n: number) => addMonthsKey(startOfMonth(date), n);
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { vista: view, fecha: date, tecnico: tech, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/agenda?${p.toString()}`;
  };
  const title = view === "mes" ? monthLabel(date) : view === "dia" ? dayLabel(date) : `${dayLabel(from)} – ${dayLabel(to)}`;

  return (
    <>
      <PageHeader
        title="Agenda"
        description="Tus visitas programadas"
        actions={
          <ButtonLink href={`/agenda/nueva?fecha=${date}`}>
            <CalendarPlus /> Agendar visita
          </ButtonLink>
        }
      />
      {sp.ok && (
        <div className="mb-4">
          <FormSuccess message={sp.ok === "reprogramada" ? "Visita reprogramada." : "Visita agendada."} />
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-800 dark:text-brand-300">
            <AlarmClock className="size-4" /> Próximas visitas (hoy y los próximos 2 días)
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((v) => (
              <li key={v.id}>
                <Link href={`/agenda/visita/${v.id}`} className="block rounded-xl bg-surface px-3 py-2 text-sm shadow-card hover:ring-1 hover:ring-brand-300">
                  <span className="font-medium">{formatDateTime(v.scheduled_at, tz, { year: undefined })}</span> · {fullName(v.client)}
                  {v.address && <span className="block truncate text-xs text-muted">{v.address}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Link href={link({ fecha: step(-1) })} className="grid size-9 place-items-center rounded-lg border border-line hover:bg-navy-50 dark:hover:bg-navy-800/60" aria-label="Anterior">
              <ChevronLeft className="size-4" />
            </Link>
            <Link href={link({ fecha: today })} className="h-9 rounded-lg border border-line px-3 text-sm font-medium leading-9 hover:bg-navy-50 dark:hover:bg-navy-800/60">
              Hoy
            </Link>
            <Link href={link({ fecha: step(1) })} className="grid size-9 place-items-center rounded-lg border border-line hover:bg-navy-50 dark:hover:bg-navy-800/60" aria-label="Siguiente">
              <ChevronRight className="size-4" />
            </Link>
            <h2 className="ml-2 text-[15px] font-semibold capitalize">{title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {advanced && (technicians?.length ?? 0) > 1 && (
              <form method="get" className="flex">
                <input type="hidden" name="vista" value={view} />
                <input type="hidden" name="fecha" value={date} />
                <select name="tecnico" defaultValue={tech ?? ""} className="input h-9 py-0" aria-label="Técnico">
                  <option value="">Todos los técnicos</option>
                  {technicians!.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button className="ml-1 rounded-lg border border-line px-3 text-sm">Ver</button>
              </form>
            )}
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {(["dia", "semana", "mes"] as const).map((v) => (
                <Link
                  key={v}
                  href={link({ vista: v })}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[13px] font-medium",
                    view === v ? "bg-navy-900 text-white dark:bg-brand-600" : "text-muted hover:text-ink",
                  )}
                >
                  {v === "semana" && !advanced && <Lock className="size-3" />}
                  {v === "dia" ? "Día" : v === "semana" ? "Semana" : "Mes"}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {requested === "semana" && !advanced && (
          <p className="border-b border-line bg-brand-50/60 px-5 py-2.5 text-xs text-brand-800 dark:bg-brand-500/10 dark:text-brand-300">
            La vista semanal y el filtro por técnico son parte de la agenda avanzada. <Link href="/suscripcion" className="font-semibold underline">Ver planes</Link>
          </p>
        )}

        {view === "mes" && (
          <div>
            <div className="grid grid-cols-7 border-b border-line text-center text-xs font-medium text-muted">
              {DAYS_SHORT.map((d) => (
                <div key={d} className="py-2">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthGrid(date).map((d) => {
                const list = byDay.get(d) ?? [];
                const out = d.slice(0, 7) !== date.slice(0, 7);
                return (
                  <Link
                    key={d}
                    href={link({ vista: "dia", fecha: d })}
                    className={cn("min-h-20 border-b border-r border-line p-1.5 text-left hover:bg-bg/60 sm:min-h-28", out && "bg-bg/40 text-muted")}
                  >
                    <span className={cn("inline-grid size-6 place-items-center rounded-full text-xs font-medium", d === today && "bg-brand-600 text-white")}>
                      {Number(d.slice(8))}
                    </span>
                    <div className="mt-1 space-y-1">
                      {list.slice(0, 3).map((v) => (
                        <div key={v.id} className={cn("truncate rounded px-1.5 py-0.5 text-[11px]", chip(v.status))}>
                          <span className="hidden sm:inline">{formatTime(v.scheduled_at, tz)} </span>
                          {v.client?.first_name}
                        </div>
                      ))}
                      {list.length > 3 && <div className="px-1 text-[11px] text-muted">+{list.length - 3} más</div>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {view === "semana" && (
          <div className="grid divide-y divide-line md:grid-cols-7 md:divide-x md:divide-y-0">
            {daysInRange(from, 7).map((d, i) => {
              const list = byDay.get(d) ?? [];
              return (
                <div key={d} className="min-h-24 md:min-h-96">
                  <Link href={link({ vista: "dia", fecha: d })} className={cn("flex items-center justify-between px-3 py-2 text-xs font-medium md:flex-col md:items-start", d === today ? "text-brand-600" : "text-muted")}>
                    <span>{DAYS_SHORT[i]}</span>
                    <span className={cn("text-lg font-semibold", d === today ? "text-brand-600" : "text-ink")}>{Number(d.slice(8))}</span>
                  </Link>
                  <div className="space-y-1.5 px-2 pb-3">
                    {list.map((v) => (
                      <VisitChip key={v.id} v={v} tz={tz} />
                    ))}
                    <Link href={`/agenda/nueva?fecha=${d}`} className="block rounded-lg border border-dashed border-line py-1 text-center text-xs text-muted opacity-60 hover:opacity-100">
                      + Agendar
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === "dia" && (
          <div className="p-4">
            {(byDay.get(date) ?? []).length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-muted">No hay visitas para este día.</p>
                <ButtonLink href={`/agenda/nueva?fecha=${date}`} variant="secondary" className="mt-4">
                  <CalendarPlus /> Agendar visita
                </ButtonLink>
              </div>
            ) : (
              <ol className="space-y-2">
                {(byDay.get(date) ?? []).map((v) => (
                  <li key={v.id}>
                    <Link href={`/agenda/visita/${v.id}`} className="flex gap-4 rounded-xl border border-line p-4 hover:border-brand-300">
                      <div className="w-14 shrink-0 text-center">
                        <p className="text-lg font-semibold tabular-nums">{formatTime(v.scheduled_at, tz)}</p>
                        <p className="text-xs text-muted">{v.duration_minutes} min</p>
                      </div>
                      <div className={cn("w-1 rounded-full", bar(v.status))} />
                      <div className="min-w-0 flex-1">
                        <p className={cn("font-medium", v.status === "cancelled" && "line-through opacity-60")}>{fullName(v.client)}</p>
                        {v.description && <p className="text-sm text-muted">{v.description}</p>}
                        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                          {v.address && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3" /> {v.address}
                            </span>
                          )}
                          {v.technician && <span>Técnico: {v.technician.name}</span>}
                          {v.status !== "scheduled" && <span>{v.status === "completed" ? "Realizada" : "Cancelada"}</span>}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function chip(status: string) {
  return status === "completed"
    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
    : status === "cancelled"
      ? "bg-slate-100 text-slate-500 line-through dark:bg-slate-500/15"
      : "bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200";
}
function bar(status: string) {
  return status === "completed" ? "bg-emerald-500" : status === "cancelled" ? "bg-slate-300" : "bg-brand-500";
}

function VisitChip({ v, tz }: { v: VisitRow; tz: string }) {
  return (
    <Link href={`/agenda/visita/${v.id}`} className={cn("block rounded-lg px-2 py-1.5 text-xs", chip(v.status))}>
      <span className="font-semibold tabular-nums">{formatTime(v.scheduled_at, tz)}</span> {fullName(v.client)}
      {v.description && <span className="block truncate opacity-80">{v.description}</span>}
    </Link>
  );
}
