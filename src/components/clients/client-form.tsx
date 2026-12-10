"use client";
import { useActionState } from "react";
import { saveClientAction } from "@/lib/actions/clients";
import { Field, FormError, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink } from "@/components/ui/button";
import type { ActionState, Client } from "@/lib/types";

export function ClientForm({ client, next, cancelHref }: { client?: Client; next?: string; cancelHref: string }) {
  const [state, action] = useActionState<ActionState, FormData>(saveClientAction.bind(null, client?.id ?? null), {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="card space-y-6 p-5 sm:p-6" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormError message={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" name="first_name" error={fe.first_name} required>
          <Input name="first_name" defaultValue={client?.first_name} autoComplete="given-name" autoFocus={!client} invalid={!!fe.first_name} />
        </Field>
        <Field label="Apellido" name="last_name" error={fe.last_name}>
          <Input name="last_name" defaultValue={client?.last_name} autoComplete="family-name" />
        </Field>
        <Field label="Teléfono" name="phone" error={fe.phone}>
          <Input name="phone" type="tel" inputMode="tel" defaultValue={client?.phone ?? ""} placeholder="11 5555-5555" invalid={!!fe.phone} />
        </Field>
        <Field label="WhatsApp" name="whatsapp" error={fe.whatsapp} hint="Si lo dejás vacío usamos el teléfono.">
          <Input name="whatsapp" type="tel" inputMode="tel" defaultValue={client?.whatsapp ?? ""} invalid={!!fe.whatsapp} />
        </Field>
        <Field label="Email" name="email" error={fe.email} className="sm:col-span-2">
          <Input name="email" type="email" inputMode="email" defaultValue={client?.email ?? ""} invalid={!!fe.email} />
        </Field>
        <Field label="Dirección" name="address" error={fe.address}>
          <Input name="address" defaultValue={client?.address ?? ""} autoComplete="street-address" placeholder="Av. Siempreviva 742" />
        </Field>
        <Field label="Localidad" name="city" error={fe.city}>
          <Input name="city" defaultValue={client?.city ?? ""} autoComplete="address-level2" />
        </Field>
        <Field label="Observaciones" name="notes" error={fe.notes} className="sm:col-span-2">
          <Textarea name="notes" defaultValue={client?.notes ?? ""} placeholder="Ej.: tocar timbre B, tiene perro, horario preferido…" />
        </Field>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <ButtonLink href={cancelHref} variant="secondary">
          Cancelar
        </ButtonLink>
        <SubmitButton>{client ? "Guardar cambios" : "Crear cliente"}</SubmitButton>
      </div>
    </form>
  );
}
