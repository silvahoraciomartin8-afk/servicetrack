import Link from "next/link";
import { AlertTriangle, Bell, LogOut } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { MobileNav, Sidebar } from "@/components/app/nav";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { LogoMark } from "@/components/app/logo";
import { QuickCreate } from "@/components/app/quick-create";
import { initials } from "@/lib/format";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();
  const supabase = await createClient();
  // Genera alertas (visitas próximas, presupuestos por vencer, etc.). Es idempotente.
  await supabase.rpc("refresh_notifications", { bid: session.business.id });
  const { count: unread } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("business_id", session.business.id)
    .is("read_at", null);

  const name = session.profile.full_name || session.email;
  const footer = (
    <div className="mt-4 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-2">
        {session.business.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={session.business.logo_url} alt="" className="size-9 rounded-lg bg-white object-contain" />
        ) : (
          <span className="grid size-9 place-items-center rounded-lg bg-brand-600 text-sm font-semibold text-white">
            {initials(name) || "ST"}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{session.business.name}</p>
          <p className="truncate text-xs text-navy-300">Plan {session.plan.name}</p>
        </div>
        <form action={signOutAction}>
          <button className="rounded-md p-1.5 text-navy-300 hover:bg-white/10 hover:text-white" title="Cerrar sesión" aria-label="Cerrar sesión">
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh">
      <Sidebar isAdmin={session.profile.is_admin} unread={unread ?? 0} footer={footer} />
      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <Link href="/panel" className="lg:hidden">
            <LogoMark className="size-7" />
          </Link>
          <p className="hidden truncate text-sm text-muted sm:block">
            Hola, <span className="font-medium text-ink">{name.split(" ")[0]}</span>
          </p>
          <div className="ml-auto flex items-center gap-1">
            <QuickCreate />
            <Link
              href="/notificaciones"
              className="relative grid size-9 place-items-center rounded-lg text-muted hover:bg-navy-50 hover:text-ink dark:hover:bg-navy-800/60"
              aria-label="Notificaciones"
            >
              <Bell className="size-[18px]" />
              {(unread ?? 0) > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-brand-500 ring-2 ring-bg" />}
            </Link>
            <ThemeToggle />
          </div>
        </header>
        {session.business.status === "suspended" && (
          <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800 sm:px-8 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <AlertTriangle className="size-4 shrink-0" />
            Tu cuenta está suspendida: podés consultar tus datos pero no modificarlos.{" "}
            <Link href="/soporte" className="font-medium underline">
              Contactar soporte
            </Link>
          </div>
        )}
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">{children}</main>
      </div>
      <MobileNav isAdmin={session.profile.is_admin} unread={unread ?? 0} footer={footer} />
    </div>
  );
}

