"use client";
import { useActionState, useState } from "react";
import { saveVisitAction } from "@/lib/actions/visits";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink } from "@/components/ui/button";
import { ClientPicker } from "@/components/forms/client-picker";
import type { Option } from "@/lib/options";
import type { ActionState, Visit } from "@/lib/types";

export function VisitForm({
  visit,
  clients,
  technicians,
  services,
  defaults,
  returnTo,
}: {
  visit?: Visit;
  clients: Option[];
  technicians: Option[];
  services: { id: string; label: string; client_id: string }[];
  defaults: { client_id?: string; service_id?: string; date: string; time: string };
  returnTo: string;
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveVisitAction.bind(null, visit?.id ?? null), {});
  const fe = state.fieldErrors ?? {};
  const [clientId, setClientId] = useState(visit?.client_id ?? defaults.client_id ?? "");
  const [address, setAddress] = useState(visit?.address ?? clients.find((c) => c.id === clientId)?.address ?? "");
  const clientServices = services.filter((s) => s.client_id === clientId);
  return (
    <form action={action} className="card space-y-5 p-5 sm:p-6" noValidate>
      <FormError message={state.error} />
      <Field label="Cliente" error={fe.client_id} required>
        <ClientPicker
          clients={clients}
          defaultValue={clientId}
          invalid={!!fe.client_id}
          returnTo={returnTo}
          onChange={(c) => {
            setClientId(c?.id ?? "");
            if (c?.address) setAddress(c.address);
          }}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Fecha" name="date" error={fe.date} required>
          <Input name="date" type="date" defaultValue={defaults.date} />
        </Field>
        <Field label="Horario" name="time" error={fe.time} required>
          <Input name="time" type="time" step={900} defaultValue={defaults.time} />
        </Field>
        <Field label="Duración" name="duration_minutes" error={fe.duration_minutes}>
          <Select name="duration_minutes" defaultValue={String(visit?.duration_minutes ?? 60)}>
            {[30, 45, 60, 90, 120, 180, 240, 480].map((m) => (
              <option key={m} value={m}>
                {m < 60 ? `${m} min` : `${m / 60} h`}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Dirección" name="address" error={fe.address}>
        <Input name="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Dónde es la visita" />
      </Field>
      <Field label="Trabajo a realizar" name="description" error={fe.description}>
        <Textarea name="description" defaultValue={visit?.description ?? ""} placeholder="Ej.: Revisar pérdida en baño, llevar llave de paso" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Técnico asignado" name="technician_id" error={fe.technician_id}>
          <Select name="technician_id" defaultValue={visit?.technician_id ?? technicians[0]?.id ?? ""}>
            <option value="">Sin asignar</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Servicio asociado" name="service_id" error={fe.service_id} hint="Opcional">
          <Select name="service_id" defaultValue={visit?.service_id ?? defaults.service_id ?? ""} key={clientId}>
            <option value="">Ninguno</option>
            {clientServices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Notas internas" name="notes" error={fe.notes}>
        <Textarea name="notes" defaultValue={visit?.notes ?? ""} />
      </Field>
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <ButtonLink href="/agenda" variant="secondary">
          Cancelar
        </ButtonLink>
        <SubmitButton>{visit ? "Reprogramar visita" : "Agendar visita"}</SubmitButton>
      </div>
    </form>
  );
}
