"use client";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
      <AlertTriangle className="mx-auto size-8 text-amber-500" />
      <h2 className="mt-4 text-lg font-semibold">Algo salió mal</h2>
      <p className="mt-2 text-sm text-muted">
        No pudimos cargar esta sección. Si el problema sigue, escribinos a soporte{error.digest ? ` indicando el código ${error.digest}` : ""}.
      </p>
      <Button className="mt-6" onClick={reset}>
        Reintentar
      </Button>
    </div>
  );
}
