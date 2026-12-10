import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  FileCheck2,
  FileText,
  Lock,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { IncomeChart, JobsChart, QuotesChart, type MonthlyPoint } from "@/components/dashboard/charts";
import { SERVICE_STATUS } from "@/lib/constants";
import { formatDateOnly, formatDateTime, formatMoney, fullName } from "@/lib/format";
import type { ServiceStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Panel" };

type Stats = {
  clients: number;
  services_completed: number;
  services_pending: number;
  quotes_sent: number;
  quotes_accepted: number;
  income_month: number;
  monthly: MonthlyPoint[];
};

export default async function DashboardPage({ searchParams }: PageProps<"/panel">) {
  const sp = await searchParams;
  const session = await getSession();
  const { business, plan } = session;
  const tz = business.timezone;
  const cur = business.currency;
  const supabase = await createClient();

  const [{ data: statsData, error }, { data: visits }, { data: recent }, { count: upcomingCount }] = await Promise.all([
    supabase.rpc("dashboard_stats", { bid: business.id }),
    supabase
      .from("visits")
      .select("id, scheduled_at, address, description, client:clients(first_name, last_name)")
      .eq("business_id", business.id)
      .eq("status", "scheduled")
      .gte("scheduled_at", new Date().toISOString())
      .order("scheduled_at")
      .limit(5),
    supabase
      .from("services")
      .select("id, service_type, status, service_date, total_price, client:clients(first_name, last_name)")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("visits")
      .select("id", { count: "exact", head: true })
      .eq("business_id", business.id)
      .eq("status", "scheduled")
      .gte("scheduled_at", new Date().toISOString()),
  ]);
  if (error) throw new Error(error.message);
  const stats = statsData as Stats;
  const monthly = stats.monthly.map((m) => ({ ...m, income: Number(m.income) }));
  const acceptance = stats.quotes_sent ? Math.round((stats.quotes_accepted / stats.quotes_sent) * 100) : 0;
  const isNew = stats.clients === 0;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Panel</h1>
          <p className="mt-1 text-sm text-muted">Resumen de tu negocio · {business.name}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <ButtonLink href="/clientes/nuevo" variant="secondary" className="max-sm:h-auto max-sm:flex-col max-sm:py-2.5 max-sm:text-xs">
            <UserPlus className="text-brand-600" /> Cliente
          </ButtonLink>
          <ButtonLink href="/presupuestos/nuevo" variant="secondary" className="max-sm:h-auto max-sm:flex-col max-sm:py-2.5 max-sm:text-xs">
            <FilePlus2 className="text-brand-600" /> Presupuesto
          </ButtonLink>
          <ButtonLink href="/agenda/nueva" variant="secondary" className="max-sm:h-auto max-sm:flex-col max-sm:py-2.5 max-sm:text-xs">
            <CalendarPlus className="text-brand-600" /> Visita
          </ButtonLink>
        </div>
      </div>

      {(isNew || sp.bienvenida) && (
        <Card className="mb-6 overflow-hidden">
          <div className="bg-gradient-to-r from-navy-900 to-navy-800 px-5 py-4 text-white dark:from-brand-700 dark:to-navy-900">
            <p className="font-semibold">¡Bienvenido a ServiceTrack! 👋</p>
            <p className="text-sm text-navy-200">Dejá tu cuenta lista en 3 pasos.</p>
          </div>
          <ol className="grid gap-px bg-line sm:grid-cols-3">
            {[
              { href: "/configuracion", t: "Completá los datos de tu negocio", d: "Logo, teléfono y especialidad para tus presupuestos." },
              { href: "/clientes/nuevo", t: "Registrá tu primer cliente", d: "Nombre y teléfono alcanzan para empezar." },
              { href: "/presupuestos/nuevo", t: "Enviá tu primer presupuesto", d: "En PDF y por WhatsApp, en minutos." },
            ].map((s, i) => (
              <li key={s.href} className="bg-surface">
                <Link href={s.href} className="group flex h-full gap-3 p-4 hover:bg-bg/60">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{i + 1}</span>
                  <span>
                    <span className="flex items-center gap-1 text-sm font-medium group-hover:text-brand-600">{s.t} <ArrowRight className="size-3.5" /></span>
                    <span className="text-xs text-muted">{s.d}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard accent label="Ingresos del mes" value={formatMoney(stats.income_month, cur)} icon={Wallet} hint="Servicios finalizados" />
        <StatCard label="Clientes" value={stats.clients} icon={Users} href="/clientes" hint={plan.max_clients ? `de ${plan.max_clients} en tu plan` : undefined} />
        <StatCard label="Servicios realizados" value={stats.services_completed} icon={CheckCircle2} href="/servicios?estado=completed" />
        <StatCard label="Trabajos pendientes" value={stats.services_pending} icon={ClipboardList} href="/servicios?estado=pendientes" />
        <StatCard label="Presupuestos enviados" value={stats.quotes_sent} icon={FileText} href="/presupuestos" />
        <StatCard label="Presupuestos aceptados" value={stats.quotes_accepted} icon={FileCheck2} href="/presupuestos?estado=accepted" hint={stats.quotes_sent ? `${acceptance}% de aceptación` : undefined} />
        <StatCard label="Próximas visitas" value={upcomingCount ?? 0} icon={CalendarClock} href="/agenda" hint="Agendadas a futuro" />
        <StatCard label="Plan actual" value={plan.name} icon={Wrench} href="/suscripcion" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Ingresos mensuales" description="Últimos 6 meses · servicios finalizados" />
          <Locked locked={!plan.features.stats}>
            <div className="p-3 pt-4">
              <IncomeChart data={monthly} currency={cur} />
            </div>
          </Locked>
        </Card>
        <Card>
          <CardHeader title="Próximas visitas" action={<Link href="/agenda" className="text-[13px] font-medium text-brand-600 hover:underline dark:text-brand-400">Ver agenda</Link>} />
          {!visits?.length ? (
            <div className="p-5 text-sm text-muted">
              No tenés visitas agendadas.{" "}
              <Link href="/agenda/nueva" className="font-medium text-brand-600 hover:underline dark:text-brand-400">Agendar una</Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {visits.map((v) => (
                <li key={v.id}>
                  <Link href={`/agenda/visita/${v.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-bg/60">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                      <CalendarClock className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{fullName(v.client as unknown as { first_name: string; last_name: string })}</span>
                      <span className="block truncate text-xs text-muted">
                        {formatDateTime(v.scheduled_at, tz, { year: undefined })}
                        {v.address ? ` · ${v.address}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Trabajos realizados" description="Cantidad por mes" />
          <Locked locked={!plan.features.stats}>
            <div className="p-3 pt-4">
              <JobsChart data={monthly} />
            </div>
          </Locked>
        </Card>
        <Card>
          <CardHeader title="Presupuestos" description="Aceptados vs. rechazados por mes" />
          <Locked locked={!plan.features.stats}>
            <div className="p-3 pt-4">
              <QuotesChart data={monthly} />
            </div>
          </Locked>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Servicios recientes" action={<Link href="/servicios" className="text-[13px] font-medium text-brand-600 hover:underline dark:text-brand-400">Ver todos</Link>} />
        {!recent?.length ? (
          <p className="p-5 text-sm text-muted">Todavía no registraste servicios.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((s) => (
              <li key={s.id}>
                <Link href={`/servicios/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-bg/60">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.service_type}</p>
                    <p className="truncate text-xs text-muted">
                      {fullName(s.client as unknown as { first_name: string; last_name: string })} · {formatDateOnly(s.service_date)}
                    </p>
                  </div>
                  <Badge tone={SERVICE_STATUS[s.status as ServiceStatus].tone}>{SERVICE_STATUS[s.status as ServiceStatus].label}</Badge>
                  <span className="hidden w-28 text-right text-sm font-medium tabular-nums sm:block">{formatMoney(s.total_price, cur)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function Locked({ locked, children }: { locked: boolean; children: React.ReactNode }) {
  if (!locked) return <>{children}</>;
  return (
    <div className="relative">
      <div className="pointer-events-none select-none opacity-40 blur-[3px]" aria-hidden>
        {children}
      </div>
      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="max-w-xs rounded-xl border border-line bg-surface/95 p-4 text-center shadow-pop">
          <Lock className="mx-auto mb-2 size-5 text-brand-600" />
          <p className="text-sm font-medium">Estadísticas del plan Profesional</p>
          <p className="mt-1 text-xs text-muted">Seguí tus ingresos y tu tasa de aceptación mes a mes.</p>
          <ButtonLink href="/suscripcion" size="sm" className="mt-3">
            Ver planes
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
