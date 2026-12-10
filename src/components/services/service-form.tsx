"use client";
import { useActionState, useState } from "react";
import { saveServiceAction } from "@/lib/actions/services";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { ClientPicker } from "@/components/forms/client-picker";
import { SERVICE_STATUS, SERVICE_STATUS_ORDER, SERVICE_TYPES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import type { Option } from "@/lib/options";
import type { ActionState, Service } from "@/lib/types";

export function ServiceForm({
  service,
  clients,
  technicians,
  defaultClientId,
  today,
  currency,
  returnTo,
}: {
  service?: Service;
  clients: Option[];
  technicians: Option[];
  defaultClientId?: string;
  today: string;
  currency: string;
  returnTo: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveServiceAction.bind(null, service?.id ?? null), {});
  const fe = state.fieldErrors ?? {};
  const [address, setAddress] = useState(service?.address ?? clients.find((c) => c.id === defaultClientId)?.address ?? "");
  const [materials, setMaterials] = useState(String(service?.materials_cost ?? 0));
  const [labor, setLabor] = useState(String(service?.labor_cost ?? 0));
  const [total, setTotal] = useState(String(service?.total_price ?? 0));
  const [totalTouched, setTotalTouched] = useState(Boolean(service));
  const sum = (Number(materials) || 0) + (Number(labor) || 0);

  const recalc = (m: string, l: string) => {
    if (!totalTouched) setTotal(String((Number(m) || 0) + (Number(l) || 0)));
  };

  return (
    <form action={action} className="space-y-6" noValidate>
      <FormError message={state.error} />
      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-[15px] font-semibold">Cliente y trabajo</h2>
        <Field label="Cliente" error={fe.client_id} required>
          <ClientPicker
            clients={clients}
            defaultValue={service?.client_id ?? defaultClientId}
            invalid={!!fe.client_id}
            returnTo={returnTo}
            onChange={(c) => c?.address && !address && setAddress(c.address)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de servicio" name="service_type" error={fe.service_type} required>
            <Input name="service_type" list="service-types" defaultValue={service?.service_type} placeholder="Ej.: Instalación" invalid={!!fe.service_type} />
            <datalist id="service-types">
              {SERVICE_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>
          <Field label="Estado" name="status" error={fe.status}>
            <Select name="status" defaultValue={service?.status ?? "requested"}>
              {SERVICE_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {SERVICE_STATUS[s].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Fecha" name="service_date" error={fe.service_date} required>
            <Input name="service_date" type="date" defaultValue={service?.service_date ?? today} />
          </Field>
          <Field label="Técnico responsable" name="technician_id" error={fe.technician_id}>
            <Select name="technician_id" defaultValue={service?.technician_id ?? technicians[0]?.id ?? ""}>
              <option value="">Sin asignar</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Dirección del servicio" name="address" error={fe.address} className="sm:col-span-2">
            <Input name="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Dirección donde se realiza el trabajo" />
          </Field>
          <Field label="Descripción del problema" name="problem_description" error={fe.problem_description}>
            <Textarea name="problem_description" defaultValue={service?.problem_description ?? ""} placeholder="Qué le pasa / qué reportó el cliente" />
          </Field>
          <Field label="Trabajo solicitado" name="requested_work" error={fe.requested_work}>
            <Textarea name="requested_work" defaultValue={service?.requested_work ?? ""} placeholder="Qué hay que hacer" />
          </Field>
        </div>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-[15px] font-semibold">Materiales e importes</h2>
        <Field label="Materiales utilizados" name="materials_used" error={fe.materials_used}>
          <Textarea name="materials_used" defaultValue={service?.materials_used ?? ""} placeholder="Ej.: 10 m cable 2.5 mm, 2 tomas dobles, 1 térmica 20A" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Costo de materiales" name="materials_cost" error={fe.materials_cost}>
            <Input
              name="materials_cost"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={materials}
              onChange={(e) => {
                setMaterials(e.target.value);
                recalc(e.target.value, labor);
              }}
            />
          </Field>
          <Field label="Mano de obra" name="labor_cost" error={fe.labor_cost}>
            <Input
              name="labor_cost"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={labor}
              onChange={(e) => {
                setLabor(e.target.value);
                recalc(materials, e.target.value);
              }}
            />
          </Field>
          <Field
            label="Precio total"
            name="total_price"
            error={fe.total_price}
            hint={totalTouched && Number(total) !== sum ? (
              <button type="button" className="text-brand-600 hover:underline" onClick={() => { setTotal(String(sum)); setTotalTouched(false); }}>
                Usar suma: {formatMoney(sum, currency)}
              </button>
            ) : "Se calcula solo"}
          >
            <Input
              name="total_price"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={total}
              onChange={(e) => {
                setTotal(e.target.value);
                setTotalTouched(true);
              }}
            />
          </Field>
          <Field label="Importe cobrado" name="amount_paid" error={fe.amount_paid}>
            <Input name="amount_paid" type="number" inputMode="decimal" step="0.01" min="0" defaultValue={service?.amount_paid ?? 0} />
          </Field>
        </div>
        <Field label="Observaciones técnicas" name="notes" error={fe.notes}>
          <Textarea name="notes" defaultValue={service?.notes ?? ""} placeholder="Detalles técnicos, garantías, recomendaciones…" />
        </Field>
        <p className="text-xs text-muted">Las fotografías del trabajo se agregan desde la ficha del servicio después de guardarlo.</p>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <ButtonLink href={service ? `/servicios/${service.id}` : "/servicios"} variant="secondary">
          Cancelar
        </ButtonLink>
        <SubmitButton>{service ? "Guardar cambios" : "Registrar servicio"}</SubmitButton>
      </div>
    </form>
  );
}
