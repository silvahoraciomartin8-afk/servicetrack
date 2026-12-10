import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Ingresar" };

const ERRORS: Record<string, string> = {
  enlace: "El enlace no es válido o ya venció. Pedí uno nuevo.",
  cuenta: "No encontramos los datos de tu cuenta. Escribinos a soporte.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Ingresá a tu cuenta</h1>
      <p className="mb-8 mt-1.5 text-sm text-muted">
        ¿No tenés cuenta?{" "}
        <Link href="/registro" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
          Registrate gratis
        </Link>
      </p>
      <LoginForm next={next} error={error} />
    </>
  );
}
