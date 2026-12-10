import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Download, Eye, Pencil, Trash2, Wrench } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { deleteQuoteAction } from "@/lib/actions/quotes";
import { loadFormOptions } from "@/lib/options";
import { PageHeader } from "@/components/ui/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ConvertToService, CopyLinkButton, QuoteStatusActions, ShareWhatsAppButton } from "@/components/quotes/quote-actions";
import { QUOTE_STATUS } from "@/lib/constants";
import { env } from "@/lib/env";
import { formatDateOnly, formatDateTime, formatMoney, fullName, todayIn, whatsappLink } from "@/lib/format";
import type { Quote, QuoteItem } from "@/lib/types";

export const metadata: Metadata = { title: "Presupuesto" };

export default async function QuoteDetailPage({ params }: PageProps<"/presupuestos/[id]">) {
  const { id } = await params;
  const session = await getSession();
  const { business } = session;
  const supabase = await createClient();
  const { data } = await supabase
    .from("quotes")
    .select("*, client:clients(id, first_name, last_name, phone, whatsapp, email, address, city)")
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();
  if (!data) notFound();
  const quote = data as Quote & {
    client: { id: string; first_name: string; last_name: string; phone: string | null; whatsapp: string | null; email: string | null; address: string | null; city: string | null };
  };
  const [{ data: itemsData }, { data: services }, { technicians }] = await Promise.all([
    supabase.from("quote_items").select("*").eq("quote_id", id).order("position"),
    supabase.from("services").select("id, status, service_date").eq("quote_id", id),
    loadFormOptions(business.id),
  ]);
  const items = (itemsData ?? []) as QuoteItem[];
  const cur = business.currency;
  const publicUrl = `${env.siteUrl()}/p/${quote.share_token}`;
  const message = `Hola ${quote.client.first_name}! Te comparto el presupuesto #${quote.number} "${quote.title}" por ${formatMoney(quote.total, cur)}, válido hasta el ${formatDateOnly(quote.valid_until)}.\n\nPodés verlo, descargarlo y aceptarlo acá: ${publicUrl}\n\n${business.name}`;
  const canEdit = quote.status !== "accepted" && quote.status !== "rejected";

  return (
    <>
      <PageHeader
        back={{ href: "/presupuestos", label: "Presupuestos" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Presupuesto #{String(quote.number).padStart(5, "0")}
            <Badge tone={QUOTE_STATUS[quote.status].tone}>{QUOTE_STATUS[quote.status].label}</Badge>
          </span>
        }
        description={`${quote.title} · ${fullName(quote.client)}`}
        actions={
          <>
            <ShareWhatsAppButton id={quote.id} status={quote.status} href={whatsappLink(quote.client.whatsapp || quote.client.phone, message)} />
            <a href={`/api/quotes/${quote.id}/pdf?descargar=1`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium shadow-xs hover:bg-navy-50 dark:hover:bg-navy-800/60">
              <Download className="size-4" /> PDF
            </a>
            {canEdit && (
              <ButtonLink href={`/presupuestos/${id}/editar`} variant="secondary">
                <Pencil /> Editar
              </ButtonLink>
            )}
            <ConfirmButton
              action={deleteQuoteAction.bind(null, id)}
              title="¿Eliminar este presupuesto?"
              description="Esta acción no se puede deshacer. Los servicios creados a partir de él se conservan."
              confirmLabel="Eliminar"
            >
              <Trash2 className="text-red-600" />
            </ConfirmButton>
          </>
        }
      />

      <Card className="mb-6 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[13px] font-medium text-muted">Seguimiento</p>
            <p className="mt-0.5 text-sm">
              {quote.status === "draft" && "Todavía no lo enviaste. Compartilo por WhatsApp y se marca como enviado."}
              {quote.status === "sent" && `Enviado ${quote.sent_at ? "el " + formatDateTime(quote.sent_at, business.timezone) : ""}. Esperando respuesta del cliente.`}
              {quote.status === "accepted" && `Aceptado ${quote.responded_at ? "el " + formatDateTime(quote.responded_at, business.timezone) : ""}.`}
              {quote.status === "rejected" && `Rechazado ${quote.responded_at ? "el " + formatDateTime(quote.responded_at, business.timezone) : ""}.`}
              {quote.status === "expired" && "Venció sin respuesta. Podés editarlo para extender la fecha y reenviarlo."}
            </p>
          </div>
          <QuoteStatusActions id={quote.id} status={quote.status} />
        </div>
        {quote.status === "accepted" && (
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            {services && services.length > 0 ? (
              <p className="text-sm">
                Ya generaste{" "}
                {services.map((s, i) => (
                  <Link key={s.id} href={`/servicios/${s.id}`} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline dark:text-brand-400">
                    <Wrench className="size-3.5" /> servicio{services.length > 1 ? ` ${i + 1}` : ""}
                  </Link>
                ))}{" "}
                a partir de este presupuesto.
              </p>
            ) : (
              <p className="text-sm text-muted">El cliente aceptó. Convertilo en un trabajo programado.</p>
            )}
            <ConvertToService id={quote.id} technicians={technicians} today={todayIn(business.timezone)} />
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title={quote.title} description={`Emitido el ${formatDateOnly(quote.issue_date)} · Vence el ${formatDateOnly(quote.valid_until)}`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-2.5 font-medium">Descripción</th>
                  <th className="px-5 py-2.5 text-right font-medium">Cant.</th>
                  <th className="px-5 py-2.5 text-right font-medium">Unitario</th>
                  <th className="px-5 py-2.5 text-right font-medium">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {(["labor", "material"] as const).map((k) => {
                  const list = items.filter((i) => i.kind === k);
                  if (!list.length) return null;
                  return [
                    <tr key={k}>
                      <td colSpan={4} className="bg-bg/60 px-5 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">
                        {k === "labor" ? "Mano de obra" : "Materiales"}
                      </td>
                    </tr>,
                    ...list.map((i) => (
                      <tr key={i.id} className="border-b border-line">
                        <td className="px-5 py-2.5">{i.description}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{Number(i.quantity)}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{formatMoney(i.unit_price, cur)}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{formatMoney(Number(i.quantity) * Number(i.unit_price), cur)}</td>
                      </tr>
                    )),
                  ];
                })}
              </tbody>
            </table>
          </div>
          <dl className="ml-auto w-full max-w-xs space-y-1.5 p-5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Mano de obra</dt><dd className="tabular-nums">{formatMoney(quote.labor_subtotal, cur)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Materiales</dt><dd className="tabular-nums">{formatMoney(quote.materials_subtotal, cur)}</dd></div>
            {Number(quote.discount_amount) > 0 && (
              <div className="flex justify-between"><dt className="text-muted">Descuento</dt><dd className="tabular-nums">− {formatMoney(quote.discount_amount, cur)}</dd></div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(quote.total, cur)}</dd></div>
          </dl>
          {(quote.terms || quote.notes) && (
            <div className="space-y-3 border-t border-line p-5 text-sm">
              {quote.notes && (<div><p className="text-xs font-medium uppercase tracking-wide text-muted">Observaciones</p><p className="mt-1 whitespace-pre-line">{quote.notes}</p></div>)}
              {quote.terms && (<div><p className="text-xs font-medium uppercase tracking-wide text-muted">Condiciones</p><p className="mt-1 whitespace-pre-line">{quote.terms}</p></div>)}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Cliente" />
            <div className="space-y-1 p-5 text-sm">
              <Link href={`/clientes/${quote.client.id}`} className="font-medium text-brand-600 hover:underline dark:text-brand-400">{fullName(quote.client)}</Link>
              <p className="text-muted">{quote.client.phone ?? "Sin teléfono"}</p>
              {quote.client.email && <p className="text-muted">{quote.client.email}</p>}
              {(quote.client.address || quote.client.city) && <p className="text-muted">{[quote.client.address, quote.client.city].filter(Boolean).join(", ")}</p>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Enlace para el cliente" description="Puede verlo, descargar el PDF y aceptarlo online." />
            <div className="space-y-3 p-5">
              {quote.status === "draft" ? (
                <p className="text-sm text-muted">El enlace se activa cuando el presupuesto se envía.</p>
              ) : (
                <>
                  <p className="break-all rounded-lg bg-bg px-3 py-2 font-mono text-xs text-muted">{publicUrl}</p>
                  <div className="flex gap-2">
                    <CopyLinkButton url={publicUrl} />
                    <a href={`/p/${quote.share_token}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-muted hover:bg-navy-50 hover:text-ink dark:hover:bg-navy-800/60">
                      <Eye className="size-4" /> Ver
                    </a>
                  </div>
                </>
              )}
              <a href={`/api/quotes/${quote.id}/pdf`} target="_blank" rel="noreferrer" className="block text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
                Vista previa del PDF →
              </a>
              {!session.plan.features.custom_pdf && (
                <p className="text-xs text-muted">
                  Con el plan Profesional tu PDF lleva tu logo y pie personalizado. <Link href="/suscripcion" className="font-medium underline">Ver planes</Link>
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
