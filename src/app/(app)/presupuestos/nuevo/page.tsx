import Link from "next/link";
import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions } from "@/lib/options";
import { PageHeader } from "@/components/ui/page-header";
import { QuoteEditor } from "@/components/quotes/quote-editor";
import { str } from "@/components/ui/pagination";
import { addDaysKey, todayIn } from "@/lib/format";

export const metadata: Metadata = { title: "Nuevo presupuesto" };

export default async function NewQuotePage({ searchParams }: PageProps<"/presupuestos/nuevo">) {
  const sp = await searchParams;
  const session = await getSession();
  const { business, plan } = session;
  const { clients } = await loadFormOptions(business.id);
  const today = todayIn(business.timezone);

  let limitReached = false;
  if (plan.max_quotes_per_month) {
    const supabase = await createClient();
    const now = new Date();
    const { count } = await supabase
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .eq("business_id", business.id)
      .gte("created_at", new Date(now.getFullYear(), now.getMonth(), 1).toISOString());
    limitReached = (count ?? 0) >= plan.max_quotes_per_month;
  }

  return (
    <>
      <PageHeader title="Nuevo presupuesto" back={{ href: "/presupuestos", label: "Presupuestos" }} />
      {limitReached && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Alcanzaste los {plan.max_quotes_per_month} presupuestos del mes de tu plan {plan.name}.{" "}
          <Link href="/suscripcion" className="font-semibold underline">
            Pasate a Profesional
          </Link>{" "}
          para crear presupuestos ilimitados.
        </div>
      )}
      <QuoteEditor
        clients={clients}
        defaultClientId={str(sp.cliente)}
        defaults={{ issue_date: today, valid_until: addDaysKey(today, business.quote_validity_days), terms: business.quote_terms }}
        currency={business.currency}
        returnTo="/presupuestos/nuevo"
      />
    </>
  );
}
