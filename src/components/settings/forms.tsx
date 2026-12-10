"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import {
  addTechnicianAction,
  setLogoAction,
  toggleTechnicianAction,
  updateBusinessAction,
  updateNotificationPrefsAction,
  updateProfileAction,
  updateQuoteSettingsAction,
  updateWorkingHoursAction,
} from "@/lib/actions/settings";
import { createClient } from "@/lib/supabase/client";
import { Field, FormError, FormSuccess, Input, Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import { CURRENCIES, SPECIALTIES, TIMEZONES, WEEKDAYS } from "@/lib/constants";
import type { ActionState, Business, NotificationPrefs, Profile, Technician } from "@/lib/types";

function Feedback({ state }: { state: ActionState }) {
  return (
    <>
      <FormError message={state.error} />
      <FormSuccess message={state.message} />
    </>
  );
}

export function BusinessForm({ business }: { business: Business }) {
  const [state, action] = useActionState(updateBusinessAction, {});
  const fe = state.fieldErrors ?? {};
  const customSpecialties = business.specialties.filter((s) => !SPECIALTIES.includes(s));
  return (
    <form action={action} className="space-y-5" noValidate>
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre del negocio" name="name" error={fe.name} required className="sm:col-span-2">
          <Input name="name" defaultValue={business.name} />
        </Field>
        <Field label="Teléfono" name="phone" error={fe.phone}>
          <Input name="phone" type="tel" defaultValue={business.phone ?? ""} />
        </Field>
        <Field label="WhatsApp" name="whatsapp" error={fe.whatsapp}>
          <Input name="whatsapp" type="tel" defaultValue={business.whatsapp ?? ""} />
        </Field>
        <Field label="Email comercial" name="email" error={fe.email}>
          <Input name="email" type="email" defaultValue={business.email ?? ""} />
        </Field>
        <Field label="CUIT / identificación fiscal" name="tax_id" error={fe.tax_id}>
          <Input name="tax_id" defaultValue={business.tax_id ?? ""} />
        </Field>
        <Field label="Dirección" name="address" error={fe.address}>
          <Input name="address" defaultValue={business.address ?? ""} />
        </Field>
        <Field label="Localidad" name="city" error={fe.city}>
          <Input name="city" defaultValue={business.city ?? ""} />
        </Field>
        <Field label="Moneda" name="currency" error={fe.currency}>
          <Select name="currency" defaultValue={business.currency}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Zona horaria" name="timezone" error={fe.timezone}>
          <Select name="timezone" defaultValue={business.timezone}>
            {[...new Set([business.timezone, ...TIMEZONES])].map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <fieldset>
        <legend className="label">Especialidades</legend>
        <div className="flex flex-wrap gap-2">
          {SPECIALTIES.map((s) => (
            <label key={s} className="cursor-pointer">
              <input type="checkbox" name="specialties" value={s} defaultChecked={business.specialties.includes(s)} className="peer sr-only" />
              <span className="inline-block rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted transition peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/20">
                {s}
              </span>
            </label>
          ))}
        </div>
        <Input name="custom_specialty" className="mt-3" placeholder="Otras (separadas por coma)" defaultValue={customSpecialties.join(", ")} />
      </fieldset>
      <div className="flex justify-end">
        <SubmitButton>Guardar datos del negocio</SubmitButton>
      </div>
    </form>
  );
}

export function LogoUploader({ business }: { business: Business }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError("El logo puede pesar hasta 2 MB.");
    if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) return setError("Usá PNG, JPG, WEBP o SVG.");
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
    const path = `${business.id}/logo-${Date.now()}.${ext}`;
    const { error: e } = await supabase.storage.from("logos").upload(path, file, { contentType: file.type, upsert: true });
    if (e) {
      setError("No se pudo subir el logo: " + e.message);
      setBusy(false);
      return;
    }
    const { data } = supabase.storage.from("logos").getPublicUrl(path);
    const r = await setLogoAction(data.publicUrl);
    if (r?.error) setError(r.error);
    setBusy(false);
  }
  return (
    <div className="flex items-center gap-4">
      <div className="grid size-20 place-items-center overflow-hidden rounded-2xl border border-line bg-white">
        {business.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={business.logo_url} alt="Logo" className="size-full object-contain p-1.5" />
        ) : (
          <ImageUp className="size-6 text-slate-400" />
        )}
      </div>
      <div className="space-y-2">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="animate-spin" /> : <ImageUp />} {business.logo_url ? "Cambiar logo" : "Subir logo"}
          </Button>
          {business.logo_url && (
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => start(async () => void (await setLogoAction(null)))}>
              <Trash2 /> Quitar
            </Button>
          )}
        </div>
        <p className="text-xs text-muted">PNG o JPG cuadrado, hasta 2 MB. Aparece en tus presupuestos.</p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export function ProfileForm({ profile, email }: { profile: Profile; email: string }) {
  const [state, action] = useActionState(updateProfileAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre y apellido" name="full_name" error={fe.full_name} required>
          <Input name="full_name" defaultValue={profile.full_name} />
        </Field>
        <Field label="Teléfono personal" name="phone" error={fe.phone}>
          <Input name="phone" type="tel" defaultValue={profile.phone ?? ""} />
        </Field>
        <Field label="Email de acceso" name="email_ro" hint="Para cambiarlo escribinos a soporte.">
          <Input name="email_ro" defaultValue={email} disabled />
        </Field>
      </div>
      <div className="flex justify-end">
        <SubmitButton>Guardar perfil</SubmitButton>
      </div>
    </form>
  );
}

export function QuoteSettingsForm({ business }: { business: Business }) {
  const [state, action] = useActionState(updateQuoteSettingsAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <Feedback state={state} />
      <Field label="Validez por defecto (días)" name="quote_validity_days" error={fe.quote_validity_days} className="max-w-xs">
        <Input name="quote_validity_days" type="number" min={1} max={365} defaultValue={business.quote_validity_days} />
      </Field>
      <Field label="Condiciones comerciales por defecto" name="quote_terms" error={fe.quote_terms} hint="Se cargan automáticamente en cada presupuesto nuevo.">
        <Textarea name="quote_terms" rows={5} defaultValue={business.quote_terms} />
      </Field>
      <Field label="Pie del PDF" name="quote_footer" error={fe.quote_footer} hint="Plan Profesional: reemplaza la leyenda de ServiceTrack. Ej.: Matrícula N.º 1234 · Garantía 6 meses">
        <Input name="quote_footer" defaultValue={business.quote_footer ?? ""} />
      </Field>
      <div className="flex justify-end">
        <SubmitButton>Guardar</SubmitButton>
      </div>
    </form>
  );
}

export function WorkingHoursForm({ business }: { business: Business }) {
  const [state, action] = useActionState(updateWorkingHoursAction, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <Feedback state={state} />
      <div className="divide-y divide-line rounded-xl border border-line">
        {WEEKDAYS.map(({ key, label }) => {
          const d = business.working_hours?.[key] ?? { enabled: false, from: "09:00", to: "18:00" };
          return (
            <div key={key} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <label className="flex w-32 items-center gap-2 text-sm font-medium">
                <input type="checkbox" name={`${key}_enabled`} defaultChecked={d.enabled} className="size-4 accent-brand-600" /> {label}
              </label>
              <input type="time" name={`${key}_from`} defaultValue={d.from} className="input w-32" aria-label={`${label} desde`} />
              <span className="text-sm text-muted">a</span>
              <input type="time" name={`${key}_to`} defaultValue={d.to} className="input w-32" aria-label={`${label} hasta`} />
            </div>
          );
        })}
      </div>
      <div className="flex justify-end">
        <SubmitButton>Guardar horarios</SubmitButton>
      </div>
    </form>
  );
}

const PREFS: { key: keyof NotificationPrefs; label: string; desc: string; soon?: boolean }[] = [
  { key: "upcoming_visits", label: "Próximas visitas", desc: "Visitas en las próximas 24 horas." },
  { key: "pending_quotes", label: "Presupuestos sin respuesta", desc: "Enviados hace más de 3 días." },
  { key: "expiring_quotes", label: "Presupuestos por vencer", desc: "Vencen en los próximos 2 días." },
  { key: "pending_services", label: "Servicios pendientes", desc: "Solicitados o aprobados hace más de 2 días sin programar." },
  { key: "overdue_services", label: "Trabajos atrasados", desc: "Programados o en ejecución con fecha vencida." },
  { key: "whatsapp_reminders", label: "Recordatorios automáticos por WhatsApp", desc: "Envía un recordatorio al cliente el día anterior a la visita (requiere configurar WhatsApp Business).", soon: true },
];

export function NotificationPrefsForm({ prefs, whatsappReady }: { prefs: NotificationPrefs; whatsappReady: boolean }) {
  const [state, action] = useActionState(updateNotificationPrefsAction, {});
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <ul className="divide-y divide-line rounded-xl border border-line">
        {PREFS.map((p) => (
          <li key={p.key}>
            <label className="flex cursor-pointer items-start justify-between gap-4 px-4 py-3.5">
              <span>
                <span className="text-sm font-medium">
                  {p.label}
                  {p.soon && !whatsappReady && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">Requiere configuración</span>}
                </span>
                <span className="block text-xs text-muted">{p.desc}</span>
              </span>
              <input type="checkbox" name={p.key} defaultChecked={prefs?.[p.key] ?? !p.soon} className="mt-1 size-4 accent-brand-600" />
            </label>
          </li>
        ))}
      </ul>
      <div className="flex justify-end">
        <SubmitButton>Guardar preferencias</SubmitButton>
      </div>
    </form>
  );
}

export function TechniciansManager({ technicians, canAdd, limit }: { technicians: Technician[]; canAdd: boolean; limit: number }) {
  const [state, action] = useActionState(addTechnicianAction, {});
  const [pending, start] = useTransition();
  const fe = state.fieldErrors ?? {};
  const active = technicians.filter((t) => t.is_active).length;
  return (
    <div className="space-y-5">
      <ul className="divide-y divide-line rounded-xl border border-line">
        {technicians.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className={`text-sm font-medium ${t.is_active ? "" : "text-muted line-through"}`}>{t.name}</p>
              <p className="text-xs text-muted">{[t.specialty, t.phone, t.email].filter(Boolean).join(" · ") || "Sin datos"}</p>
            </div>
            {t.user_id ? (
              <span className="text-xs text-muted">Titular</span>
            ) : (
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(async () => void (await toggleTechnicianAction(t.id, !t.is_active)))}>
                {t.is_active ? "Desactivar" : "Activar"}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">
        {active} de {limit} técnicos activos en tu plan.
      </p>
      {canAdd ? (
        <form action={action} className="space-y-4 rounded-xl border border-dashed border-line p-4" noValidate>
          <p className="text-sm font-semibold">Agregar técnico</p>
          <Feedback state={state} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre" name="name" error={fe.name} required>
              <Input name="name" />
            </Field>
            <Field label="Especialidad" name="specialty">
              <Input name="specialty" />
            </Field>
            <Field label="Teléfono" name="phone" error={fe.phone}>
              <Input name="phone" type="tel" />
            </Field>
            <Field label="Email" name="email" error={fe.email}>
              <Input name="email" type="email" />
            </Field>
          </div>
          <div className="flex justify-end">
            <SubmitButton>Agregar</SubmitButton>
          </div>
        </form>
      ) : null}
    </div>
  );
}
