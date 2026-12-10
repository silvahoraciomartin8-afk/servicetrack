"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import type { Option } from "@/lib/options";
import { cn } from "@/components/ui/cn";

/** Selector de cliente con búsqueda, pensado para el celular. */
export function ClientPicker({
  clients,
  defaultValue,
  name = "client_id",
  invalid,
  returnTo,
  onChange,
}: {
  clients: Option[];
  defaultValue?: string | null;
  name?: string;
  invalid?: boolean;
  returnTo: string;
  onChange?: (c: Option | null) => void;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(!defaultValue);
  const selected = clients.find((c) => c.id === value) ?? null;
  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    const list = s ? clients.filter((c) => c.label.toLowerCase().includes(s) || (c.sub ?? "").includes(s)) : clients;
    return list.slice(0, 30);
  }, [q, clients]);

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      {selected && !open ? (
        <div className={cn("flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2.5", invalid && "border-red-500")}>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{selected.label}</p>
            <p className="truncate text-xs text-muted">{[selected.sub, selected.address].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p>
          </div>
          <button type="button" className="text-[13px] font-medium text-brand-600 hover:underline dark:text-brand-400" onClick={() => setOpen(true)}>
            Cambiar
          </button>
        </div>
      ) : (
        <div className={cn("rounded-lg border border-line bg-surface", invalid && "border-red-500")}>
          <div className="relative border-b border-line">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar cliente por nombre o teléfono…"
              className="w-full rounded-t-lg bg-transparent py-2.5 pl-9 pr-3 text-sm outline-none"
              aria-label="Buscar cliente"
            />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => {
                    setValue(c.id);
                    setOpen(false);
                    onChange?.(c);
                  }}
                  className={cn("flex w-full flex-col px-3 py-2 text-left hover:bg-navy-50 dark:hover:bg-navy-800/60", c.id === value && "bg-brand-50 dark:bg-brand-500/10")}
                >
                  <span className="text-sm font-medium">{c.label}</span>
                  {c.sub && <span className="text-xs text-muted">{c.sub}</span>}
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-3 text-sm text-muted">No hay clientes que coincidan.</li>}
          </ul>
          <Link
            href={`/clientes/nuevo?volver=${encodeURIComponent(returnTo)}`}
            className="flex items-center gap-2 border-t border-line px-3 py-2.5 text-sm font-medium text-brand-600 hover:bg-navy-50 dark:text-brand-400 dark:hover:bg-navy-800/60"
          >
            <UserPlus className="size-4" /> Registrar cliente nuevo
          </Link>
        </div>
      )}
    </div>
  );
}
