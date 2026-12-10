import type { Metadata } from "next";
import { ResetForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function ResetPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Elegí una nueva contraseña</h1>
      <p className="mb-8 mt-1.5 text-sm text-muted">Vas a usarla para ingresar a ServiceTrack.</p>
      <ResetForm />
    </>
  );
}
