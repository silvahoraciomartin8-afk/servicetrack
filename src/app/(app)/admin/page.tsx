import Link from "next/link";
import type { Metadata } from "next";
import { Building2, CircleDollarSign, LifeBuoy, Search, ShieldCheck, UserX, Users, TrendingUp } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { str } from "@/components/ui/pagination";
import { AssignPlanForm, PlanEditor, ReplyForm, SuspendButton } from "@/components/admin/admin-forms";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Administración" };

type Overview = {
  users: number;
  businesses: number;
  suspended: number;
  new_last_30: number;
  by_plan: Record<string, number>;
  revenue_month: number;
  revenue_total: number;
  open_tickets: number;
  revenue_by_month: { month: string; revenue: number; signups: number }[];
};

type Account = {
  business_id: string;
  business_name: string;
  owner_name: string;
  owner_email: string;
  status: "active" | "suspended";
  plan_id: string | null;
  subscription_status: string | null;
  current_period_end: string | null;
  created_at: string;
  clients_count: number;
  quotes_count: number;
};

const TABS = [
  { k: "resumen", l: "Resumen" },
  { k: "cuentas", l: "Cuentas" },
  { k: "planes", l: "Planes y precios" },
  { k: "pagos", l: "Pagos" },
  { k: "soporte", l: "Soporte" },
];

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const tab = TABS.some((t) => t.k === sp.tab) ? String(sp.tab) : "resumen";
  const q = str(sp.q);
  const session = await requireAdmin();
  const tz = session.business.timezone;
  const supabase = await createClient();

  const { data: ovData } = await supabase.rpc("admin_overview");
  const ov = ovData as Overview;

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-6 text-brand-600" /> Administración
          </span>
        }
        description="Panel del propietario del SaaS. Solo datos de cuentas y facturación: la información de los clientes finales de cada profesional no es accesible."
      />
      <div className="mb-6 flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.k}
            href={`/admin?tab=${t.k}`}
            className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium", tab === t.k ? "border-navy-900 bg-navy-900 text-white dark:border-brand-500 dark:bg-brand-600" : "border-line bg-surface text-muted hover:text-ink")}
          >
            {t.l}
            {t.k === "soporte" && ov.open_tickets > 0 && ` (${ov.open_tickets})`}
          </Link>
        ))}
      </div>

      {tab === "resumen" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard accent label="Ingresos del mes" value={formatMoney(ov.revenue_month, "ARS")} icon={CircleDollarSign} hint={`Total histórico ${formatMoney(ov.revenue_total, "ARS")}`} />
            <StatCard label="Usuarios registrados" value={ov.users} icon={Users} hint={`${ov.new_last_30} nuevos en 30 días`} />
            <StatCard label="Cuentas suspendidas" value={ov.suspended} icon={UserX} />
            <StatCard label="Tickets abiertos" value={ov.open_tickets} icon={LifeBuoy} href="/admin?tab=soporte" />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Suscripciones activas por plan" />
              <ul className="divide-y divide-line">
                {["free", "pro", "business"].map((p) => (
                  <li key={p} className="flex items-center justify-between px-5 py-3 text-sm">
                    <span className="flex items-center gap-2"><Building2 className="size-4 text-muted" /> {p === "free" ? "Gratis" : p === "pro" ? "Profesional" : "Negocio"}</span>
                    <span className="font-semibold tabular-nums">{ov.by_plan?.[p] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardHeader title="Evolución" description="Ingresos y altas de los últimos 6 meses" />
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="px-5 py-2 font-medium">Mes</th>
                    <th className="px-5 py-2 text-right font-medium">Altas</th>
                    <th className="px-5 py-2 text-right font-medium">Ingresos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ov.revenue_by_month.map((m) => (
                    <tr key={m.month}>
                      <td className="px-5 py-2.5">{m.month}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums">
                        <span className="inline-flex items-center gap-1"><TrendingUp className="size-3 text-muted" /> {m.signups}</span>
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums">{formatMoney(m.revenue, "ARS")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </>
      )}

      {tab === "cuentas" && <Accounts q={q} tz={tz} />}
      {tab === "planes" && <Plans />}
      {tab === "pagos" && <Payments tz={tz} />}
      {tab === "soporte" && <Tickets tz={tz} />}
    </>
  );
}

async function Accounts({ q, tz }: { q?: string; tz: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_accounts", { search: q ?? null });
  const rows = (data ?? []) as Account[];
  return (
    <Card>
      <form method="get" className="flex gap-2 border-b border-line p-4">
        <input type="hidden" name="tab" value="cuentas" />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} placeholder="Buscar por negocio, nombre o email" className="input pl-9" />
        </div>
        <Button variant="secondary" type="submit">Buscar</Button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-medium">Negocio</th>
              <th className="px-4 py-3 font-medium">Titular</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Uso</th>
              <th className="px-4 py-3 font-medium">Alta</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((a) => (
              <tr key={a.business_id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{a.business_name}</p>
                  {a.status === "suspended" && <Badge tone="red">Suspendida</Badge>}
                </td>
                <td className="px-4 py-3">
                  <p>{a.owner_name || "—"}</p>
                  <p className="text-xs text-muted">{a.owner_email}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{a.plan_id}</p>
                  <p className="text-xs text-muted">
                    {a.subscription_status}
                    {a.current_period_end ? ` · hasta ${formatDateTime(a.current_period_end, tz, { hour: undefined, minute: undefined })}` : ""}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  {a.clients_count} clientes · {a.quotes_count} presup.
                </td>
                <td className="px-4 py-3 text-xs text-muted">{formatDateTime(a.created_at, tz, { hour: undefined, minute: undefined })}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <AssignPlanForm businessId={a.business_id} current={a.plan_id} />
                    <SuspendButton businessId={a.business_id} status={a.status} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

async function Plans() {
  const supabase = await createClient();
  const { data } = await supabase.from("plans").select("*").order("sort_order");
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {((data ?? []) as Plan[]).map((p) => (
        <PlanEditor key={p.id} plan={p} />
      ))}
    </div>
  );
}

async function Payments({ tz }: { tz: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("payments").select("*, business:businesses(name)").order("created_at", { ascending: false }).limit(200);
  return (
    <Card>
      <CardHeader title="Pagos recibidos" description="Últimos 200 movimientos" />
      {!data?.length ? (
        <p className="p-5 text-sm text-muted">Sin pagos registrados.</p>
      ) : (
        <ul className="divide-y divide-line">
          {data.map((p) => (
            <li key={p.id} className="grid grid-cols-2 gap-2 px-5 py-3 text-sm sm:grid-cols-5">
              <span>{formatDateTime(p.paid_at ?? p.created_at, tz)}</span>
              <span className="font-medium">{(p.business as { name: string } | null)?.name}</span>
              <span className="text-muted">{p.plan_id} · {p.provider}</span>
              <span>
                <Badge tone={p.status === "approved" ? "green" : p.status === "pending" ? "amber" : "red"}>{p.status}</Badge>
              </span>
              <span className="text-right font-medium tabular-nums">{formatMoney(p.amount, p.currency)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

async function Tickets({ tz }: { tz: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("support_tickets")
    .select("*, business:businesses(name, email)")
    .order("status")
    .order("created_at", { ascending: false })
    .limit(200);
  return (
    <Card>
      <CardHeader title="Tickets de soporte" />
      {!data?.length ? (
        <p className="p-5 text-sm text-muted">No hay tickets.</p>
      ) : (
        <ul className="divide-y divide-line">
          {data.map((t) => (
            <li key={t.id} className="grid gap-4 px-5 py-4 lg:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">{t.subject}</p>
                  <Badge tone={t.status === "open" ? "amber" : t.status === "answered" ? "blue" : "gray"}>{t.status}</Badge>
                </div>
                <p className="text-xs text-muted">
                  {(t.business as { name: string; email: string } | null)?.name} · {(t.business as { email: string } | null)?.email} · {formatDateTime(t.created_at, tz)}
                </p>
                <p className="whitespace-pre-line text-sm">{t.message}</p>
                {t.admin_reply && <p className="mt-2 border-l-2 border-brand-500 pl-3 text-sm text-muted">{t.admin_reply}</p>}
              </div>
              {t.status !== "closed" && <ReplyForm ticketId={t.id} />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
