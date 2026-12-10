import type { Metadata } from "next";
import { AlarmClock, Bell, CalendarClock, CheckCheck, FileClock, FileText, Hourglass, Trash2, Wrench } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { clearReadAction, markAllReadAction, openNotificationAction } from "@/lib/actions/notifications";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/components/ui/cn";
import { formatRelative } from "@/lib/format";
import type { Notification } from "@/lib/types";

export const metadata: Metadata = { title: "Notificaciones" };

const ICONS: Record<string, typeof Bell> = {
  upcoming_visit: CalendarClock,
  pending_quote: FileClock,
  expiring_quote: Hourglass,
  pending_service: Wrench,
  overdue_service: AlarmClock,
  quote_response: FileText,
};

export default async function NotificationsPage() {
  const session = await getSession();
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("business_id", session.business.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const items = (data ?? []) as Notification[];
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notificaciones"
        description={unread ? `${unread} sin leer` : "Estás al día"}
        actions={
          <>
            {unread > 0 && (
              <form action={markAllReadAction}>
                <Button variant="secondary" type="submit">
                  <CheckCheck /> Marcar todo como leído
                </Button>
              </form>
            )}
            {items.length > unread && (
              <form action={clearReadAction}>
                <Button variant="ghost" type="submit">
                  <Trash2 /> Borrar leídas
                </Button>
              </form>
            )}
          </>
        }
      />
      <div className="card overflow-hidden">
        {items.length === 0 ? (
          <EmptyState icon={Bell} title="Sin notificaciones" description="Te avisamos de visitas próximas, presupuestos sin respuesta o por vencer y trabajos atrasados." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <li key={n.id}>
                  <form action={openNotificationAction.bind(null, n.id, n.link)}>
                    <button type="submit" className={cn("flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-bg/60", !n.read_at && "bg-brand-50/40 dark:bg-brand-500/5")}>
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", n.type === "overdue_service" ? "bg-red-50 text-red-600 dark:bg-red-500/10" : "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400")}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={cn("text-sm", !n.read_at ? "font-semibold" : "font-medium")}>{n.title}</span>
                          {!n.read_at && <span className="size-2 rounded-full bg-brand-500" />}
                        </span>
                        {n.body && <span className="mt-0.5 block text-sm text-muted">{n.body}</span>}
                        <span className="mt-1 block text-xs text-muted">{formatRelative(n.created_at)}</span>
                      </span>
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-muted">Podés elegir qué alertas recibir en Configuración → Notificaciones.</p>
    </div>
  );
}
