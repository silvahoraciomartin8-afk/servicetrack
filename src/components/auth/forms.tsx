"use client";
import Link from "next/link";
import { useActionState } from "react";
import {
  requestResetAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
} from "@/lib/actions/auth";
import { Field, FormError, FormSuccess, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink } from "@/components/ui/button";
import type { ActionState } from "@/lib/types";

const initial: ActionState = {};

export function LoginForm({ next, error }: { next?: string; error?: string }) {
  const [state, action] = useActionState(signInAction, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? "/panel"} />
      <FormError message={state.error ?? error} />
      <Field label="Email" name="email" error={state.fieldErrors?.email}>
        <Input name="email" type="email" autoComplete="email" inputMode="email" placeholder="vos@ejemplo.com" required invalid={!!state.fieldErrors?.email} />
      </Field>
      <Field label="Contraseña" name="password" error={state.fieldErrors?.password}>
        <Input name="password" type="password" autoComplete="current-password" required invalid={!!state.fieldErrors?.password} />
      </Field>
      <div className="flex justify-end">
        <Link href="/recuperar" className="text-[13px] font-medium text-brand-600 hover:underline dark:text-brand-400">
          ¿Olvidaste tu contraseña?
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Ingresando…">
        Ingresar
      </SubmitButton>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, initial);
  if (state.ok) return <FormSuccess message={state.message} />;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <Field label="Tu nombre" name="full_name" error={state.fieldErrors?.full_name}>
        <Input name="full_name" autoComplete="name" placeholder="Juan Pérez" required invalid={!!state.fieldErrors?.full_name} />
      </Field>
      <Field label="Nombre de tu negocio" name="business_name" hint="Opcional. Aparece en tus presupuestos.">
        <Input name="business_name" placeholder="Electricidad Pérez" />
      </Field>
      <Field label="Email" name="email" error={state.fieldErrors?.email}>
        <Input name="email" type="email" autoComplete="email" inputMode="email" placeholder="vos@ejemplo.com" required invalid={!!state.fieldErrors?.email} />
      </Field>
      <Field label="Contraseña" name="password" error={state.fieldErrors?.password} hint="Mínimo 8 caracteres.">
        <Input name="password" type="password" autoComplete="new-password" required invalid={!!state.fieldErrors?.password} />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingText="Creando cuenta…">
        Crear cuenta gratis
      </SubmitButton>
      <p className="text-center text-xs text-muted">
        Al registrarte aceptás los términos del servicio y la política de privacidad.
      </p>
    </form>
  );
}

export function RecoverForm() {
  const [state, action] = useActionState(requestResetAction, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <FormSuccess message={state.message} />
      <Field label="Email" name="email" error={state.fieldErrors?.email}>
        <Input name="email" type="email" autoComplete="email" inputMode="email" required invalid={!!state.fieldErrors?.email} />
      </Field>
      <SubmitButton className="w-full" size="lg" pendingText="Enviando…">
        Enviar enlace
      </SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const [state, action] = useActionState(updatePasswordAction, initial);
  if (state.ok)
    return (
      <div className="space-y-4">
        <FormSuccess message={state.message} />
        <ButtonLink href="/panel" className="w-full" size="lg">
          Ir al panel
        </ButtonLink>
      </div>
    );
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <Field label="Nueva contraseña" name="password" error={state.fieldErrors?.password} hint="Mínimo 8 caracteres.">
        <Input name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Repetir contraseña" name="confirm" error={state.fieldErrors?.confirm}>
        <Input name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <SubmitButton className="w-full" size="lg">
        Guardar contraseña
      </SubmitButton>
    </form>
  );
}
