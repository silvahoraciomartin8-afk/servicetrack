"use client";
import { useActionState } from "react";
import { createTicketAction } from "@/lib/actions/support";
import { Field, FormError, FormSuccess, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export function TicketForm() {
  const [state, action] = useActionState(createTicketAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" key={state.ok ? "sent" : "form"} noValidate>
      <FormError message={state.error} />
      <FormSuccess message={state.message} />
      <Field label="Asunto" name="subject" error={fe.subject} required>
        <Input name="subject" placeholder="Ej.: No puedo descargar un PDF" />
      </Field>
      <Field label="Contanos qué pasó" name="message" error={fe.message} required>
        <Textarea name="message" rows={5} />
      </Field>
      <div className="flex justify-end">
        <SubmitButton pendingText="Enviando…">Enviar consulta</SubmitButton>
      </div>
    </form>
  );
}
