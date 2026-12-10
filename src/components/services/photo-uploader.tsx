"use client";
import { useRef, useState, useTransition } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addServicePhotoAction, deleteServicePhotoAction } from "@/lib/actions/services";

/** Reduce la imagen en el navegador (máx. 1600 px) para subir rápido desde el celular. */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/heic") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob ?? file;
  } catch {
    return file;
  }
}

export function PhotoUploader({ businessId, serviceId }: { businessId: string; serviceId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    for (const file of Array.from(files).slice(0, 10)) {
      if (file.size > 20 * 1024 * 1024) {
        setError("Cada foto puede pesar hasta 20 MB.");
        continue;
      }
      const blob = await compress(file);
      const ext = blob.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() ?? "jpg");
      const path = `${businessId}/${serviceId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("service-photos").upload(path, blob, {
        contentType: blob.type || file.type,
        upsert: false,
      });
      if (upErr) {
        setError("No se pudo subir la foto: " + upErr.message);
        continue;
      }
      const res = await addServicePhotoAction(serviceId, path, null);
      if (res?.error) setError(res.error);
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple capture="environment" className="hidden" onChange={(e) => onFiles(e.target.files)} />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-xs font-medium text-muted transition hover:border-brand-400 hover:text-brand-600 disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
        {busy ? "Subiendo…" : "Agregar fotos"}
      </button>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function DeletePhotoButton({ photoId }: { photoId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm("¿Eliminar esta foto?")) start(async () => void (await deleteServicePhotoAction(photoId)));
      }}
      className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md bg-navy-950/70 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100 max-sm:opacity-100"
      aria-label="Eliminar foto"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
    </button>
  );
}
