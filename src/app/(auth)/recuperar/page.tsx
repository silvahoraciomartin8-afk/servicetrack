import Link from "next/link";
import type { Metadata } from "next";
import { RecoverForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function RecoverPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Recuperá tu contraseña</h1>
      <p className="mb-8 mt-1.5 text-sm text-muted">Te enviamos un enlace para crear una nueva.</p>
      <RecoverForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
          Volver a ingresar
        </Link>
      </p>
    </>
  );
}
