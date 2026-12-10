"use client";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "./button";

/** Botón que pide confirmación en un diálogo antes de ejecutar una acción del servidor. */
export function ConfirmButton({
  action,
  title,
  description,
  confirmLabel = "Confirmar",
  variant = "danger",
  children,
  size = "md",
  className,
}: {
  action: () => Promise<unknown>;
  title: string;
  description?: string;
  confirmLabel?: string;
  variant?: "danger" | "primary" | "success";
  children: ReactNode;
  size?: "sm" | "md";
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button type="button" variant={variant === "danger" ? "secondary" : variant} size={size} className={className} onClick={() => ref.current?.showModal()}>
        {children}
      </Button>
      <dialog
        ref={ref}
        className="m-auto w-[min(92vw,420px)] rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-navy-950/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="p-5">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-line bg-bg/50 px-5 py-3">
          <Button type="button" variant="secondary" onClick={() => ref.current?.close()} disabled={pending}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant={variant}
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = (await action()) as { error?: string } | undefined;
                if (res?.error) setError(res.error);
                else ref.current?.close();
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />} {confirmLabel}
          </Button>
        </div>
      </dialog>
    </>
  );
}
