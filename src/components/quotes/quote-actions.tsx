"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { CalendarPlus, Check, Copy, Loader2, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import {
  convertQuoteAction,
  duplicateQuoteAction,
  markQuoteSentAction,
  reopenQuoteAction,
  setQuoteResponseAction,
} from "@/lib/actions/quotes";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import type { Option } from "@/lib/options";
import type { ActionState, QuoteStatus } from "@/lib/types";

export function ShareWhatsAppButton({ id, href, status }: { id: string; href: string; status: QuoteStatus }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        if (status === "draft" || status === "expired") void markQuoteSentAction(id);
      }}
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1fa855] px-4 text-sm font-medium text-white shadow-sm hover:bg-[#178a45]"
    >
      <MessageCircle className="size-4" /> Enviar por WhatsApp
    </a>
  );
}

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string } | unknown>) =>
    start(async () => {
      setError(null);
      const r = (await fn()) as { error?: string } | undefined;
      if (r?.error) setError(r.error);
    });
  return { pending, error, run };
}

export function QuoteStatusActions({ id, status }: { id: string; status: QuoteStatus }) {
  const { pending, error, run } = useRun();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {(status === "draft" || status === "expired") && (
          <Button variant="secondary" disabled={pending} onClick={() => run(() => markQuoteSentAction(id))}>
            <Send /> Marcar como enviado
          </Button>
        )}
        {(status === "sent" || status === "expired" || status === "draft") && (
          <>
            <Button variant="success" disabled={pending} onClick={() => run(() => setQuoteResponseAction(id, true))}>
              <Check /> Aceptado
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => run(() => setQuoteResponseAction(id, false))}>
              <X className="text-red-600" /> Rechazado
            </Button>
          </>
        )}
        {(status === "accepted" || status === "rejected") && (
          <Button variant="ghost" disabled={pending} onClick={() => run(() => reopenQuoteAction(id))}>
            <RotateCcw /> Volver a borrador
          </Button>
        )}
        <Button variant="ghost" disabled={pending} onClick={() => run(() => duplicateQuoteAction(id))}>
          <Copy /> Duplicar
        </Button>
        {pending && <Loader2 className="size-4 animate-spin self-center text-muted" />}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function ConvertToService({ id, technicians, today }: { id: string; technicians: Option[]; today: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<ActionState, FormData>(convertQuoteAction.bind(null, id), {});
  const [schedule, setSchedule] = useState(true);
  return (
    <>
      <Button onClick={() => ref.current?.showModal()}>
        <CalendarPlus /> Convertir en servicio programado
      </Button>
      <dialog ref={ref} className="m-auto w-[min(94vw,440px)] rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-navy-950/50">
        <form action={action} className="space-y-4 p-5">
          <div>
            <h2 className="text-base font-semibold">Programar el trabajo</h2>
            <p className="mt-1 text-sm text-muted">Creamos el servicio con los trabajos, materiales e importes del presupuesto.</p>
          </div>
          <FormError message={state.error} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha" name="service_date" error={state.fieldErrors?.service_date}>
              <Input name="service_date" type="date" defaultValue={today} required />
            </Field>
            <Field label="Hora de visita" name="time">
              <Input name="time" type="time" defaultValue="09:00" disabled={!schedule} />
            </Field>
          </div>
          <Field label="Técnico" name="technician_id">
            <Select name="technician_id" defaultValue={technicians[0]?.id ?? ""}>
              <option value="">Sin asignar</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="schedule_visit" checked={schedule} onChange={(e) => setSchedule(e.target.checked)} className="size-4 accent-brand-600" />
            Agendar también la visita en la agenda
          </label>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => ref.current?.close()}>
              Cancelar
            </Button>
            <SubmitButton pendingText="Creando…">Crear servicio</SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <Check /> : <Copy />} {copied ? "¡Copiado!" : "Copiar enlace"}
    </Button>
  );
}
