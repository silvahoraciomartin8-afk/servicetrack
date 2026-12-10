import { createClient } from "@/lib/supabase/server";
import { renderQuotePdf, pdfResponse } from "@/lib/pdf/render";
import { loadPublicQuote } from "@/lib/public-quote";

export async function GET(request: Request, { params }: RouteContext<"/api/public/quotes/[token]/pdf">) {
  const { token } = await params;
  const supabase = await createClient();
  const data = await loadPublicQuote(supabase, token);
  if (!data) return new Response("Presupuesto no encontrado", { status: 404 });
  try {
    const buffer = await renderQuotePdf({ ...data, customBranding: data.customBranding });
    const download = new URL(request.url).searchParams.get("descargar") === "1";
    return pdfResponse(buffer, `presupuesto-${data.quote.number}.pdf`, download);
  } catch (e) {
    console.error("PDF error", e);
    return new Response("No se pudo generar el PDF", { status: 500 });
  }
}
