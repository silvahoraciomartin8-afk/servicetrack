import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { loadFormOptions } from "@/lib/options";
import { PageHeader } from "@/components/ui/page-header";
import { QuoteEditor } from "@/components/quotes/quote-editor";
import { addDaysKey, todayIn } from "@/lib/format";
import type { Quote, QuoteItem } from "@/lib/types";

export const metadata: Metadata = { title: "Editar presupuesto" };

export default async function EditQuotePage({ params }: PageProps<"/presupuestos/[id]/editar">) {
  const { id } = await params;
  const session = await getSession();
  const { business } = session;
  const supabase = await createClient();
  const { data } = await supabase.from("quotes").select("*").eq("id", id).eq("business_id", business.id).maybeSingle();
  if (!data) notFound();
  const quote = data as Quote;
  if (quote.status === "accepted" || quote.status === "rejected") redirect(`/presupuestos/${id}`);
  const [{ data: items }, { clients }] = await Promise.all([
    supabase.from("quote_items").select("*").eq("quote_id", id).order("position"),
    loadFormOptions(business.id),
  ]);
  const today = todayIn(business.timezone);
  return (
    <>
      <PageHeader title={`Editar presupuesto #${quote.number}`} back={{ href: `/presupuestos/${id}`, label: "Volver" }} />
      <QuoteEditor
        quote={quote}
        items={(items ?? []) as QuoteItem[]}
        clients={clients}
        defaults={{ issue_date: today, valid_until: addDaysKey(today, business.quote_validity_days), terms: business.quote_terms }}
        currency={business.currency}
        returnTo={`/presupuestos/${id}/editar`}
      />
    </>
  );
}
