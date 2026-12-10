"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  CreditCard,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/components/ui/cn";
import { Logo } from "./logo";

const MAIN = [
  { href: "/panel", label: "Panel", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/presupuestos", label: "Presupuestos", icon: FileText },
  { href: "/servicios", label: "Servicios", icon: Wrench },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/notificaciones", label: "Notificaciones", icon: Bell },
];
const ACCOUNT = [
  { href: "/configuracion", label: "Configuración", icon: Settings },
  { href: "/suscripcion", label: "Suscripción", icon: CreditCard },
  { href: "/soporte", label: "Soporte", icon: LifeBuoy },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function NavLinks({ isAdmin, unread, onNavigate }: { isAdmin: boolean; unread: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  const item = (l: (typeof MAIN)[number]) => {
    const active = isActive(pathname, l.href);
    return (
      <Link
        key={l.href}
        href={l.href}
        onClick={onNavigate}
        className={cn(
          "group flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition",
          active ? "bg-white/[0.08] text-white" : "text-navy-200 hover:bg-white/[0.05] hover:text-white",
        )}
      >
        <l.icon className={cn("size-[18px]", active ? "text-brand-400" : "text-navy-300 group-hover:text-navy-100")} />
        <span className="flex-1">{l.label}</span>
        {l.href === "/notificaciones" && unread > 0 && (
          <span className="rounded-full bg-brand-500 px-1.5 text-[11px] font-semibold text-white">{unread > 99 ? "99+" : unread}</span>
        )}
        {active && <span className="h-4 w-0.5 rounded-full bg-brand-400" />}
      </Link>
    );
  };
  return (
    <nav className="flex flex-1 flex-col gap-6">
      <div className="space-y-0.5">{MAIN.map(item)}</div>
      <div>
        <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-navy-400">Cuenta</p>
        <div className="space-y-0.5">
          {ACCOUNT.map(item)}
          {isAdmin && item({ href: "/admin", label: "Administración", icon: ShieldCheck })}
        </div>
      </div>
    </nav>
  );
}

export function Sidebar({
  isAdmin,
  unread,
  footer,
}: {
  isAdmin: boolean;
  unread: number;
  footer: React.ReactNode;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-950 px-3 py-5 lg:flex dark:border-r dark:border-line">
      <Link href="/panel" className="mb-7 px-3">
        <Logo light />
      </Link>
      <NavLinks isAdmin={isAdmin} unread={unread} />
      {footer}
    </aside>
  );
}

export function MobileNav({ isAdmin, unread, footer }: { isAdmin: boolean; unread: number; footer: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const tabs = [
    { href: "/panel", label: "Inicio", icon: LayoutDashboard },
    { href: "/clientes", label: "Clientes", icon: Users },
    { href: "/presupuestos", label: "Presupuestos", icon: FileText },
    { href: "/agenda", label: "Agenda", icon: CalendarDays },
  ];
  return (
    <>
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {tabs.map((t) => {
            const active = isActive(pathname, t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium", active ? "text-brand-600 dark:text-brand-400" : "text-muted")}
              >
                <t.icon className="size-5" />
                {t.label}
              </Link>
            );
          })}
          <button type="button" onClick={() => setOpen(true)} className="relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted">
            <Menu className="size-5" />
            Más
            {unread > 0 && <span className="absolute right-[30%] top-1.5 size-2 rounded-full bg-brand-500" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Cerrar menú" className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-navy-950 px-3 py-5">
            <div className="mb-6 flex items-center justify-between px-3">
              <Logo light />
              <button onClick={() => setOpen(false)} className="text-navy-200" aria-label="Cerrar">
                <X className="size-5" />
              </button>
            </div>
            <NavLinks isAdmin={isAdmin} unread={unread} onNavigate={() => setOpen(false)} />
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
