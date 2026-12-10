import {
  ArrowRight,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  FileText,
  History,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Users,
  Wrench,
} from "lucide-react";
import { Logo } from "@/components/app/logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { planFeatureList } from "@/components/billing/plan-features";
import { formatMoney } from "@/lib/format";
import { isConfigured } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Plan } from "@/lib/types";

const FALLBACK_PLANS: Plan[] = [
  { id: "free", name: "Gratis", description: "Para empezar a ordenar tu trabajo", price_ars: 0, price_usd: 0, max_clients: 10, max_quotes_per_month: 5, max_technicians: 1, is_active: true, sort_order: 1, features: { custom_pdf: false, stats: false, full_history: false, advanced_agenda: false, team: false, advanced_reports: false } },
  { id: "pro", name: "Profesional", description: "Para el profesional independiente que quiere crecer", price_ars: 14999, price_usd: 15, max_clients: null, max_quotes_per_month: null, max_technicians: 1, is_active: true, sort_order: 2, features: { custom_pdf: true, stats: true, full_history: true, advanced_agenda: true, team: false, advanced_reports: false } },
  { id: "business", name: "Negocio", description: "Para equipos con varios técnicos", price_ars: 34999, price_usd: 35, max_clients: null, max_quotes_per_month: null, max_technicians: 10, is_active: true, sort_order: 3, features: { custom_pdf: true, stats: true, full_history: true, advanced_agenda: true, team: true, advanced_reports: true } },
];

export const revalidate = 3600;

async function loadPlans() {
  if (!isConfigured()) return FALLBACK_PLANS;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("plans").select("*").eq("is_active", true).order("sort_order");
    return (data as Plan[] | null)?.length ? (data as Plan[]) : FALLBACK_PLANS;
  } catch {
    return FALLBACK_PLANS;
  }
}

const FEATURES = [
  { icon: Users, t: "Clientes y fichas", d: "Datos de contacto, dirección, observaciones y todo el historial de cada cliente en una ficha." },
  { icon: FileText, t: "Presupuestos en PDF", d: "Con tu logo, materiales, mano de obra, descuentos y condiciones. Listos en minutos." },
  { icon: MessageCircle, t: "Enviá por WhatsApp", d: "Compartí el presupuesto con un toque. Tu cliente lo ve, lo descarga y lo acepta online." },
  { icon: CalendarDays, t: "Agenda de visitas", d: "Vista diaria, semanal y mensual. Reprogramá, cancelá y marcá visitas realizadas." },
  { icon: Wrench, t: "Trabajos realizados", d: "Estados de cada servicio, materiales usados, cobros y fotos del antes y después." },
  { icon: BarChart3, t: "Estadísticas", d: "Ingresos del mes, trabajos realizados y tasa de aceptación de tus presupuestos." },
  { icon: Bell, t: "Alertas", d: "Visitas próximas, presupuestos sin respuesta o por vencer y trabajos atrasados." },
  { icon: ShieldCheck, t: "Tus datos, privados", d: "Cada cuenta está aislada. Nadie más ve tus clientes ni tus números." },
];

export default async function Home() {
  const plans = await loadPlans();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <a href="#funciones" className="hidden px-3 text-sm text-muted hover:text-ink sm:block">Funciones</a>
            <a href="#precios" className="hidden px-3 text-sm text-muted hover:text-ink sm:block">Precios</a>
            <ThemeToggle />
            <ButtonLink href="/login" variant="ghost" size="sm">Ingresar</ButtonLink>
            <ButtonLink href="/registro" size="sm">Probar gratis</ButtonLink>
          </nav>
        </div>
      </header>

      {!isConfigured() && (
        <div className="border-b border-amber-300 bg-amber-50 px-5 py-2.5 text-center text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Falta configurar Supabase: copiá <code>.env.example</code> a <code>.env.local</code> y seguí el README.
        </div>
      )}

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgba(47,116,255,0.16),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
              <Smartphone className="size-3.5" /> Pensado para usar desde el celular
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Gestioná tus trabajos <span className="text-brand-600 dark:text-brand-400">como un profesional.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Clientes, presupuestos en PDF, agenda de visitas e historial de trabajos en una sola app. Para electricistas, plomeros, gasistas, técnicos de refrigeración e instaladores.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/registro" size="lg">
                Empezar gratis <ArrowRight />
              </ButtonLink>
              <ButtonLink href="#funciones" variant="secondary" size="lg">
                Ver funciones
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-muted">Sin tarjeta · Plan gratis para siempre · Cancelás cuando quieras</p>
          </div>
          <HeroMock />
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:grid-cols-3">
          {[
            { n: "1", t: "Registrá al cliente", d: "Nombre, teléfono y dirección. 30 segundos." },
            { n: "2", t: "Armá y enviá el presupuesto", d: "PDF profesional directo a su WhatsApp." },
            { n: "3", t: "Agendá y registrá el trabajo", d: "Con fotos, materiales y cobro. Queda en su historial." },
          ].map((s) => (
            <div key={s.n} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-950 font-semibold text-white dark:bg-brand-600">{s.n}</span>
              <div>
                <p className="font-semibold">{s.t}</p>
                <p className="mt-1 text-sm text-muted">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="funciones" className="mx-auto max-w-6xl px-5 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight">Todo lo que necesitás para trabajar ordenado</h2>
          <p className="mt-3 text-muted">Dejá el cuaderno y las planillas. ServiceTrack centraliza tu operación diaria.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.t} className="card p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                <f.icon className="size-5" />
              </span>
              <p className="mt-4 font-semibold">{f.t}</p>
              <p className="mt-1.5 text-sm text-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="precios" className="bg-navy-950 py-20 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight">Planes simples, sin sorpresas</h2>
            <p className="mt-3 text-navy-200">Empezá gratis y pasate a un plan pago cuando tu negocio lo necesite.</p>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {plans.map((p) => (
              <div key={p.id} className={`relative flex flex-col rounded-2xl border p-6 ${p.id === "pro" ? "border-brand-500 bg-white text-navy-950" : "border-white/10 bg-white/[0.04]"}`}>
                {p.id === "pro" && <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">Más elegido</span>}
                <p className="text-lg font-semibold">{p.name}</p>
                <p className={`mt-1 text-sm ${p.id === "pro" ? "text-slate-600" : "text-navy-300"}`}>{p.description}</p>
                <p className="mt-5">
                  <span className="text-4xl font-semibold tracking-tight">{p.price_ars > 0 ? formatMoney(p.price_ars, "ARS") : "$0"}</span>
                  <span className={`text-sm ${p.id === "pro" ? "text-slate-500" : "text-navy-300"}`}> /mes</span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {planFeatureList(p).map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className={`mt-0.5 size-4 shrink-0 ${p.id === "pro" ? "text-brand-600" : "text-brand-400"}`} /> {f}
                    </li>
                  ))}
                </ul>
                <ButtonLink href="/registro" variant={p.id === "pro" ? "primary" : "secondary"} className={`mt-8 ${p.id === "pro" ? "" : "border-white/15 bg-white/5 text-white hover:bg-white/10"}`}>
                  {p.id === "free" ? "Crear cuenta gratis" : `Empezar con ${p.name}`}
                </ButtonLink>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-navy-300">Precios en pesos argentinos. Pagos seguros con Mercado Pago.</p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-20 text-center">
        <History className="mx-auto size-8 text-brand-600" />
        <h2 className="mt-4 text-3xl font-semibold tracking-tight">Tu próximo cliente merece un presupuesto profesional</h2>
        <p className="mt-3 text-muted">Creá tu cuenta en un minuto y mandá tu primer presupuesto hoy.</p>
        <ButtonLink href="/registro" size="lg" className="mt-8">
          Empezar gratis <ArrowRight />
        </ButtonLink>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:flex-row">
          <Logo />
          <p>© {new Date().getFullYear()} ServiceTrack. Hecho para profesionales de oficios.</p>
        </div>
      </footer>
    </div>
  );
}

function HeroMock() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-brand-600/25 to-transparent blur-2xl" />
      <div className="relative rounded-[1.75rem] border border-line bg-surface p-3 shadow-pop">
        <div className="rounded-2xl bg-navy-950 p-5 text-white">
          <p className="text-xs text-navy-300">Presupuesto N.º 00042</p>
          <p className="mt-1 text-lg font-semibold">Instalación eléctrica cocina</p>
          <div className="mt-4 space-y-2 text-sm">
            {[
              ["Mano de obra · tablero y circuitos", "$ 180.000"],
              ["Cable 2,5 mm (40 m)", "$ 52.000"],
              ["Térmica + disyuntor", "$ 38.500"],
            ].map(([a, b]) => (
              <div key={a} className="flex justify-between gap-3 border-b border-white/10 pb-2">
                <span className="text-navy-200">{a}</span>
                <span className="whitespace-nowrap tabular-nums">{b}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-end justify-between">
            <span className="text-xs text-navy-300">Total</span>
            <span className="text-2xl font-semibold tabular-nums">$ 270.500</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 p-2 pt-3">
          <span className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1fa855] py-2.5 text-sm font-medium text-white">
            <MessageCircle className="size-4" /> WhatsApp
          </span>
          <span className="inline-flex items-center justify-center gap-2 rounded-lg border border-line py-2.5 text-sm font-medium">
            <FileText className="size-4" /> PDF
          </span>
        </div>
        <p className="px-2 pb-1 text-center text-[11px] text-muted">Ejemplo ilustrativo</p>
      </div>
      <div className="absolute -bottom-6 -left-6 hidden rounded-2xl border border-line bg-surface p-3 shadow-pop sm:block">
        <p className="flex items-center gap-2 text-xs font-medium">
          <span className="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15">
            <Check className="size-4" />
          </span>
          Presupuesto aceptado
        </p>
      </div>
    </div>
  );
}
