import Link from "next/link";
import { CalendarCheck2, FileText, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/app/logo";
import { ThemeToggle } from "@/components/app/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-navy-950 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_20%_10%,rgba(47,116,255,0.35),transparent_60%),radial-gradient(40%_40%_at_90%_90%,rgba(47,116,255,0.18),transparent_60%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:44px_44px]" />
        <Link href="/" className="relative">
          <Logo light />
        </Link>
        <div className="relative mt-auto max-w-lg">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Tu trabajo, ordenado.
            <br />
            <span className="text-brand-400">Tus clientes, contentos.</span>
          </h2>
          <p className="mt-4 text-navy-200">
            Registrá clientes, enviá presupuestos profesionales por WhatsApp y organizá tu agenda desde el celular.
          </p>
          <ul className="mt-10 grid grid-cols-2 gap-4 text-sm text-navy-100">
            {[
              { icon: Users, t: "Clientes e historial" },
              { icon: FileText, t: "Presupuestos en PDF" },
              { icon: CalendarCheck2, t: "Agenda de visitas" },
              { icon: ShieldCheck, t: "Datos privados y seguros" },
            ].map(({ icon: I, t }) => (
              <li key={t} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                <I className="size-4 text-brand-400" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:invisible">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
