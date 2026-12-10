"use client";
import { useActionState, useState } from "react";
import { Hammer, Package, Plus, Trash2 } from "lucide-react";
import { saveQuoteAction } from "@/lib/actions/quotes";
import { computeQuoteTotals, type QuoteLine } from "@/lib/quote-math";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button, ButtonLink } from "@/components/ui/button";
import { ClientPicker } from "@/components/forms/client-picker";
import { formatMoney } from "@/lib/format";
import type { Option } from "@/lib/options";
import type { ActionState, Quote, QuoteItem } from "@/lib/types";

type Row = { key: string; kind: "labor" | "material"; description: string; quantity: string; unit_price: string };

const newRow = (kind: Row["kind"]): Row => ({
  key: Math.random().toString(36).slice(2),
  kind,
  description: "",
  quantity: "1",
  unit_price: "",
});

export function QuoteEditor({
  quote,
  items,
  clients,
  defaultClientId,
  defaults,
  currency,
  returnTo,
}: {
  quote?: Quote;
  items?: QuoteItem[];
  clients: Option[];
  defaultClientId?: string;
  defaults: { issue_date: string; valid_until: string; terms: string };
  currency: string;
  returnTo: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveQuoteAction.bind(null, quote?.id ?? null), {});
  const fe = state.fieldErrors ?? {};
  const [rows, setRows] = useState<Row[]>(
    items?.length
      ? items.map((i) => ({ key: i.id, kind: i.kind, description: i.description, quantity: String(i.quantity), unit_price: String(i.unit_price) }))
      : [newRow("labor")],
  );
  const [discountType, setDiscountType] = useState<"percent" | "amount">(quote?.discount_type ?? "percent");
  const [discountValue, setDiscountValue] = useState(String(quote?.discount_value ?? 0));

  const lines: QuoteLine[] = rows
    .filter((r) => r.description.trim())
    .map((r) => ({ kind: r.kind, description: r.description.trim(), quantity: Number(r.quantity) || 0, unit_price: Number(r.unit_price) || 0 }));
  const totals = computeQuoteTotals(lines, discountType, Number(discountValue) || 0);

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const remove = (key: string) => setRows((rs) => rs.filter((r) => r.key !== key));

  const section = (kind: Row["kind"]) => {
    const list = rows.filter((r) => r.kind === kind);
    const Icon = kind === "labor" ? Hammer : Package;
    return (
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Icon className="size-4 text-brand-600" /> {kind === "labor" ? "Trabajos / mano de obra" : "Materiales"}
          </h3>
          <span className="text-sm tabular-nums text-muted">{formatMoney(kind === "labor" ? totals.labor : totals.materials, currency)}</span>
        </div>
        <div className="space-y-2">
          {list.map((r) => {
            const sub = (Number(r.quantity) || 0) * (Number(r.unit_price) || 0);
            return (
              <div key={r.key} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-line bg-bg/40 p-2.5 sm:grid-cols-[1fr_90px_130px_110px_auto] sm:items-center sm:border-0 sm:bg-transparent sm:p-0">
                <input
                  value={r.description}
                  onChange={(e) => update(r.key, { description: e.target.value })}
                  placeholder={kind === "labor" ? "Ej.: Instalación de tablero" : "Ej.: Cable 2.5 mm (m)"}
                  className="input col-span-2 sm:col-span-1"
                  aria-label="Descripción"
                />
                <input
                  value={r.quantity}
                  onChange={(e) => update(r.key, { quantity: e.target.value })}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  className="input"
                  aria-label="Cantidad"
                  placeholder="Cant."
                />
                <input
                  value={r.unit_price}
                  onChange={(e) => update(r.key, { unit_price: e.target.value })}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  className="input"
                  aria-label="Precio unitario"
                  placeholder="Precio unit."
                />
                <span className="self-center text-right text-sm font-medium tabular-nums max-sm:col-span-1">{formatMoney(sub, currency)}</span>
                <button type="button" onClick={() => remove(r.key)} className="grid size-9 place-items-center justify-self-end rounded-lg text-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10" aria-label="Quitar ítem">
                  <Trash2 className="size-4" />
                </button>
              </div>
            );
          })}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setRows((rs) => [...rs, newRow(kind)])}>
          <Plus /> Agregar {kind === "labor" ? "trabajo" : "material"}
        </Button>
      </div>
    );
  };

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
      <input type="hidden" name="items" value={JSON.stringify(lines)} />
      <div className="space-y-6">
        <FormError message={state.error} />
        <section className="card space-y-4 p-5 sm:p-6">
          <Field label="Cliente" error={fe.client_id} required>
            <ClientPicker clients={clients} defaultValue={quote?.client_id ?? defaultClientId} invalid={!!fe.client_id} returnTo={returnTo} />
          </Field>
          <Field label="Título" name="title" error={fe.title} required>
            <Input name="title" defaultValue={quote?.title ?? ""} placeholder="Ej.: Instalación eléctrica cocina" invalid={!!fe.title} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Fecha de emisión" name="issue_date" error={fe.issue_date}>
              <Input name="issue_date" type="date" defaultValue={quote?.issue_date ?? defaults.issue_date} />
            </Field>
            <Field label="Vence el" name="valid_until" error={fe.valid_until}>
              <Input name="valid_until" type="date" defaultValue={quote?.valid_until ?? defaults.valid_until} invalid={!!fe.valid_until} />
            </Field>
          </div>
        </section>

        <section className="card space-y-6 p-5 sm:p-6">
          {section("labor")}
          <div className="border-t border-line" />
          {section("material")}
          {fe.items && <p className="text-sm text-red-600">{fe.items[0]}</p>}
        </section>

        <section className="card space-y-4 p-5 sm:p-6">
          <Field label="Condiciones del servicio" name="terms" error={fe.terms} hint="Podés cambiar el texto por defecto en Configuración.">
            <Textarea name="terms" rows={4} defaultValue={quote?.terms ?? defaults.terms} />
          </Field>
          <Field label="Observaciones" name="notes" error={fe.notes}>
            <Textarea name="notes" defaultValue={quote?.notes ?? ""} placeholder="Notas visibles para el cliente" />
          </Field>
        </section>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold">Resumen</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Mano de obra</dt>
              <dd className="tabular-nums">{formatMoney(totals.labor, currency)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Materiales</dt>
              <dd className="tabular-nums">{formatMoney(totals.materials, currency)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(totals.subtotal, currency)}</dd>
            </div>
          </dl>
          <div className="mt-4">
            <span className="label">Descuento</span>
            <div className="flex gap-2">
              <Select name="discount_type" value={discountType} onChange={(e) => setDiscountType(e.target.value as "percent" | "amount")} className="w-24" aria-label="Tipo de descuento">
                <option value="percent">%</option>
                <option value="amount">$</option>
              </Select>
              <Input name="discount_value" type="number" inputMode="decimal" min="0" step="0.01" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} aria-label="Descuento" invalid={!!fe.discount_value} />
            </div>
            {fe.discount_value && <p className="mt-1 text-xs text-red-600">{fe.discount_value[0]}</p>}
            {totals.discount > 0 && <p className="mt-1 text-xs text-muted">− {formatMoney(totals.discount, currency)}</p>}
          </div>
          <div className="mt-5 rounded-xl bg-navy-950 p-4 text-white dark:bg-brand-600/20">
            <p className="text-xs text-navy-200">Total</p>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(totals.total, currency)}</p>
          </div>
          <div className="mt-5 flex flex-col gap-2">
            <SubmitButton size="lg">{quote ? "Guardar cambios" : "Guardar presupuesto"}</SubmitButton>
            <ButtonLink href={quote ? `/presupuestos/${quote.id}` : "/presupuestos"} variant="secondary">
              Cancelar
            </ButtonLink>
          </div>
        </div>
      </aside>
    </form>
  );
}
