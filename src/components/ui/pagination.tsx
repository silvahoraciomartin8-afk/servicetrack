import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && sp.set(k, v));
    sp.set("pagina", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  const cls = "inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-[13px] font-medium";
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[13px] text-muted">
      <span>
        Página {page} de {pages} · {total} resultados
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className={cls} href={href(page - 1)}>
            <ChevronLeft className="size-4" /> Anterior
          </Link>
        ) : null}
        {page < pages ? (
          <Link className={cls} href={href(page + 1)}>
            Siguiente <ChevronRight className="size-4" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function pageParam(v: string | string[] | undefined) {
  const n = Number(typeof v === "string" ? v : 1);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

/** Limpia texto para usarlo dentro de filtros .or() de PostgREST. */
export function sanitizeSearch(q: string) {
  return q.replace(/[%,()*\\:"']/g, " ").trim().slice(0, 80);
}

export function str(v: string | string[] | undefined) {
  return typeof v === "string" && v.length ? v : undefined;
}
