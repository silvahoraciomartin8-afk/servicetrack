import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, Clock, Download, MessageCircle, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadPublicQuote } from "@/lib/public-quote";
import { PublicRespond } from "@/components/quotes/public-respond";
import { formatDateOnly, formatMoney, whatsappLink } from "@/lib/format";
import { LogoMark } from "@/components/app/logo";

export const metadata: Metadata = { title: "Presupuesto", robots: { index: false } };

export default async function PublicQuotePage({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const data = await loadPublicQuote(supabase, token);
  if (!data) notFound();
  const { quote, items, client, business, customBranding } = data;
  const cur = business.currency;
  const contactPhone = business.whatsapp || business.phone;

  return (
    <div className="min-h-dvh bg-bg px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="card overflow-hidden">
          <div className="bg-navy-950 px-6 py-6 text-white">
            <div className="flex items-center gap-3">
              {customBranding && business.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={business.logo_url} alt="" className="size-12 rounded-lg bg-white object-contain p-1" />
              ) : null}
              <div>
                <p className="text-lg font-semibold">{business.name}</p>
                <p className="text-sm text-navy-200">{[business.address, business.city].filter(Boolean).join(", ")}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-brand-300">Presupuesto N.º {String(quote.number).padStart(5, "0")}</p>
                <h1 className="mt-1 text-2xl font-semibold">{quote.title}</h1>
                <p className="mt-1 text-sm text-navy-200">Para {client.first_name} {client.last_name}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-navy-300">Total</p>
                <p className="text-3xl font-semibold tabular-nums">{formatMoney(quote.total, cur)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6">
            {quote.status === "accepted" && (
              <Banner tone="green" icon={CheckCircle2} text="¡Presupuesto aceptado! El profesional se va a comunicar con vos para coordinar." />
            )}
            {quote.status === "rejected" && <Banner tone="red" icon={XCircle} text="Este presupuesto fue rechazado." />}
            {quote.status === "expired" && <Banner tone="amber" icon={Clock} text="Este presupuesto está vencido. Consultá al profesional por uno actualizado." />}

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted">Emitido</p>
                <p className="font-medium">{formatDateOnly(quote.issue_date)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Válido hasta</p>
                <p className="font-medium">{formatDateOnly(quote.valid_until)}</p>
              </div>
            </div>

            {(["labor", "material"] as const).map((k) => {
              const list = items.filter((i) => i.kind === k);
              if (!list.length) return null;
              return (
                <div key={k}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-600">{k === "labor" ? "Mano de obra" : "Materiales"}</p>
                  <ul className="divide-y divide-line rounded-xl border border-line">
                    {list.map((i, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                        <span>
                          {i.description}
                          <span className="block text-xs text-muted">
                            {Number(i.quantity)} × {formatMoney(i.unit_price, cur)}
                          </span>
                        </span>
                        <span className="font-medium tabular-nums">{formatMoney(Number(i.quantity) * Number(i.unit_price), cur)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}

            <dl className="space-y-1.5 rounded-xl bg-bg p-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Mano de obra</dt><dd className="tabular-nums">{formatMoney(quote.labor_subtotal, cur)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Materiales</dt><dd className="tabular-nums">{formatMoney(quote.materials_subtotal, cur)}</dd></div>
              {Number(quote.discount_amount) > 0 && <div className="flex justify-between"><dt className="text-muted">Descuento</dt><dd className="tabular-nums">− {formatMoney(quote.discount_amount, cur)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(quote.total, cur)}</dd></div>
            </dl>

            {quote.notes && <Block title="Observaciones" text={quote.notes} />}
            {quote.terms && <Block title="Condiciones" text={quote.terms} />}

            {quote.status === "sent" && <PublicRespond token={token} />}

            <div className="flex flex-col gap-2 sm:flex-row">
              <a href={`/api/public/quotes/${token}/pdf?descargar=1`} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-line bg-surface text-sm font-medium hover:bg-navy-50 dark:hover:bg-navy-800/60">
                <Download className="size-4" /> Descargar PDF
              </a>
              {contactPhone && (
                <a
                  href={whatsappLink(contactPhone, `Hola! Te consulto por el presupuesto #${quote.number} (${quote.title}).`)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#1fa855] text-sm font-medium text-white hover:bg-[#178a45]"
                >
                  <MessageCircle className="size-4" /> Consultar por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted">
          <LogoMark className="size-5" /> Presupuesto enviado con ServiceTrack
        </p>
      </div>
    </div>
  );
}

function Banner({ tone, icon: Icon, text }: { tone: "green" | "red" | "amber"; icon: typeof CheckCircle2; text: string }) {
  const cls = {
    green: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    red: "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300",
    amber: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  }[tone];
  return (
    <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${cls}`}>
      <Icon className="size-4 shrink-0" /> {text}
    </div>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  return (
    <div className="text-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</p>
      <p className="mt-1 whitespace-pre-line">{text}</p>
    </div>
  );
}
