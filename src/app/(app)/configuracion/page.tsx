import Link from "next/link";
import type { Metadata } from "next";
import { Bell, Building2, Clock, FileText, KeyRound, User, Users } from "lucide-react";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { str } from "@/components/ui/pagination";
import {
  BusinessForm,
  LogoUploader,
  NotificationPrefsForm,
  ProfileForm,
  QuoteSettingsForm,
  TechniciansManager,
  WorkingHoursForm,
} from "@/components/settings/forms";
import { isWhatsAppConfigured } from "@/lib/integrations/whatsapp";
import type { Technician } from "@/lib/types";

export const metadata: Metadata = { title: "Configuración" };

const TABS = [
  { key: "negocio", label: "Negocio", icon: Building2 },
  { key: "perfil", label: "Perfil", icon: User },
  { key: "presupuestos", label: "Presupuestos", icon: FileText },
  { key: "horarios", label: "Horarios", icon: Clock },
  { key: "notificaciones", label: "Notificaciones", icon: Bell },
  { key: "equipo", label: "Equipo", icon: Users },
];

export default async function SettingsPage({ searchParams }: PageProps<"/configuracion">) {
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp.tab) ? (str(sp.tab) as string) : "negocio";
  const session = await getSession();
  const { business, plan, profile } = session;
  const isOwner = session.role === "owner";

  let technicians: Technician[] = [];
  if (tab === "equipo") {
    const supabase = await createClient();
    const { data } = await supabase.from("technicians").select("*").eq("business_id", business.id).order("created_at");
    technicians = (data ?? []) as Technician[];
  }

  return (
    <>
      <PageHeader title="Configuración" description="Personalizá ServiceTrack para tu negocio" />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/configuracion?tab=${t.key}`}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                tab === t.key ? "bg-surface text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink",
              )}
            >
              <t.icon className={cn("size-4", tab === t.key && "text-brand-600")} /> {t.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0 space-y-6">
          {!isOwner && tab !== "perfil" ? (
            <Card>
              <CardBody>Solo el titular de la cuenta puede modificar esta sección.</CardBody>
            </Card>
          ) : null}
          {tab === "negocio" && isOwner && (
            <>
              <Card>
                <CardHeader title="Logo" description="Se muestra en tus presupuestos y en el menú." />
                <CardBody>
                  <LogoUploader business={business} />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Datos comerciales" />
                <CardBody>
                  <BusinessForm business={business} />
                </CardBody>
              </Card>
            </>
          )}
          {tab === "perfil" && (
            <>
              <Card>
                <CardHeader title="Tu perfil" />
                <CardBody>
                  <ProfileForm profile={profile} email={session.email} />
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Contraseña" description="Cambiá tu contraseña de acceso." />
                <CardBody>
                  <ButtonLink href="/restablecer" variant="secondary">
                    <KeyRound /> Cambiar contraseña
                  </ButtonLink>
                </CardBody>
              </Card>
            </>
          )}
          {tab === "presupuestos" && isOwner && (
            <Card>
              <CardHeader title="Presupuestos" description="Valores por defecto para tus presupuestos." />
              <CardBody>
                <QuoteSettingsForm business={business} />
              </CardBody>
            </Card>
          )}
          {tab === "horarios" && isOwner && (
            <Card>
              <CardHeader title="Horarios de atención" description="Tus días y horarios de trabajo." />
              <CardBody>
                <WorkingHoursForm business={business} />
              </CardBody>
            </Card>
          )}
          {tab === "notificaciones" && isOwner && (
            <Card>
              <CardHeader title="Preferencias de notificaciones" description="Elegí qué alertas ver en la plataforma." />
              <CardBody>
                <NotificationPrefsForm prefs={business.notification_prefs} whatsappReady={isWhatsAppConfigured()} />
              </CardBody>
            </Card>
          )}
          {tab === "equipo" && isOwner && (
            <Card>
              <CardHeader
                title="Técnicos"
                description={plan.features.team ? "Asigná trabajos y visitas a tu equipo." : "Gestioná varios técnicos con el plan Negocio."}
                action={!plan.features.team && <ButtonLink href="/suscripcion" size="sm">Ver plan Negocio</ButtonLink>}
              />
              <CardBody>
                <TechniciansManager
                  technicians={technicians}
                  canAdd={plan.features.team && technicians.filter((t) => t.is_active).length < plan.max_technicians}
                  limit={plan.max_technicians}
                />
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
