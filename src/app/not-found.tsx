import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/app/logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <div className="text-center">
        <LogoMark className="mx-auto size-12" />
        <h1 className="mt-6 text-2xl font-semibold">No encontramos esta página</h1>
        <p className="mt-2 text-sm text-muted">Puede que el enlace esté mal o que el registro haya sido eliminado.</p>
        <ButtonLink href="/panel" className="mt-6">
          Ir al panel
        </ButtonLink>
      </div>
    </div>
  );
}
