import Link from "next/link";
import type { Metadata } from "next";
import { FilePlus2, FileText, Search } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination, pageParam, sanitizeSearch, str } from "@/components/ui/pagination";
import { QUOTE_STATUS } from "@/lib/constants";
import { formatDateOnly, formatMoney, fullName } from "@/lib/format";
import type { QuoteStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Presupuestos" };
const PAGE_SIZE = 20;

export default async function QuotesPage({ searchParams }: PageProps<"/presupuestos">) {
  const sp = await searchParams;
  const status = str(sp.estado) as QuoteStatus | undefined;
  const q = str(sp.q);
  const page = pageParam(sp.pagina);
  const session = await getSession();
  const supabase = await createClient();

  let query = supabase
    .from("quotes")
    .select("id, number, title, status, issue_date, valid_until, total, client:clients!inner(first_name, last_name)", { count: "exact" })
    .eq("business_id", session.business.id);
  if (status && status in QUOTE_STATUS) query = query.eq("status", status);
  if (q) {
    const s = sanitizeSearch(q);
    if (/^\d+$/.test(s)) query = query.eq("number", Number(s));
    else if (s) query = query.or(`first_name.ilike.*${s}*,last_name.ilike.*${s}*`, { referencedTable: "clients" });
  }
  const { data, count } = await query.order("number", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const quotes = data ?? [];

  const limit = session.plan.max_quotes_per_month;
  let usedThisMonth: number | null = null;
  if (limit) {
    const now = new Date();
    const { count: c } = await supabase
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .eq("business_id", session.business.id)
      .gte("created_at", new Date(now.getFullYear(), now.getMonth(), 1).toISOString());
    usedThisMonth = c ?? 0;
  }
  const cur = session.business.currency;

  return (
    <>
      <PageHeader
        title="Presupuestos"
        description={limit ? `${usedThisMonth} de ${limit} presupuestos este mes (plan ${session.plan.name})` : "Creá, enviá y seguí tus presupuestos"}
        actions={
          <ButtonLink href="/presupuestos/nuevo">
            <FilePlus2 /> Nuevo presupuesto
          </ButtonLink>
        }
      />
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {[{ k: undefined, l: "Todos" }, ...(Object.keys(QUOTE_STATUS) as QuoteStatus[]).map((k) => ({ k, l: QUOTE_STATUS[k].label }))].map((t) => (
          <Link
            key={t.l}
            href={t.k ? `/presupuestos?estado=${t.k}` : "/presupuestos"}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium ${status === t.k ? "border-navy-900 bg-navy-900 text-white dark:border-brand-500 dark:bg-brand-600" : "border-line bg-surface text-muted hover:text-ink"}`}
          >
            {t.l}
          </Link>
        ))}
      </div>
      <div className="card">
        <form method="get" className="flex gap-2 border-b border-line p-4">
          {status && <input type="hidden" name="estado" value={status} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Buscar por cliente o número" className="input pl-9" type="search" />
          </div>
          <Button variant="secondary" type="submit">
            Buscar
          </Button>
        </form>
        {quotes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={status || q ? "Sin resultados" : "Todavía no creaste presupuestos"}
            description={status || q ? "Probá con otros filtros." : "Armá un presupuesto profesional y mandalo por WhatsApp en minutos."}
            action={!(status || q) && <ButtonLink href="/presupuestos/nuevo">Crear presupuesto</ButtonLink>}
          />
        ) : (
          <ul className="divide-y divide-line">
            {quotes.map((qt) => (
              <li key={qt.id}>
                <Link href={`/presupuestos/${qt.id}`} className="flex flex-col gap-1 px-5 py-3.5 hover:bg-bg/60 sm:flex-row sm:items-center sm:gap-4">
                  <span className="w-16 font-mono text-xs text-muted">#{String(qt.number).padStart(5, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{qt.title}</p>
                    <p className="truncate text-sm text-muted">{fullName(qt.client as unknown as { first_name: string; last_name: string })}</p>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Badge tone={QUOTE_STATUS[qt.status as QuoteStatus].tone}>{QUOTE_STATUS[qt.status as QuoteStatus].label}</Badge>
                    <span className="hidden text-muted sm:inline">vence {formatDateOnly(qt.valid_until)}</span>
                    <span className="ml-auto w-28 text-right font-medium tabular-nums">{formatMoney(qt.total, cur)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} basePath="/presupuestos" params={{ estado: status, q }} />
      </div>
    </>
  );
}
