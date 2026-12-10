import Link from "next/link";
import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Creá tu cuenta gratis</h1>
      <p className="mb-8 mt-1.5 text-sm text-muted">
        Sin tarjeta. ¿Ya tenés cuenta?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
          Ingresá
        </Link>
      </p>
      <SignUpForm />
    </>
  );
}
