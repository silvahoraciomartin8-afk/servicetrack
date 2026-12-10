"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarPlus, FilePlus2, Plus, UserPlus, Wrench } from "lucide-react";

const ITEMS = [
  { href: "/clientes/nuevo", label: "Nuevo cliente", icon: UserPlus },
  { href: "/presupuestos/nuevo", label: "Nuevo presupuesto", icon: FilePlus2 },
  { href: "/agenda/nueva", label: "Agendar visita", icon: CalendarPlus },
  { href: "/servicios/nuevo", label: "Registrar servicio", icon: Wrench },
];

export function QuickCreate() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
        aria-expanded={open}
      >
        <Plus className="size-4" /> <span className="hidden sm:inline">Crear</span>
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-40 w-56 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop">
          {ITEMS.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-navy-50 dark:hover:bg-navy-800/60"
            >
              <i.icon className="size-4 text-brand-600 dark:text-brand-400" /> {i.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
