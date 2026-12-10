import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { renderQuotePdf, pdfResponse } from "@/lib/pdf/render";

export async function GET(request: Request, { params }: RouteContext<"/api/quotes/[id]/pdf">) {
  const { id } = await params;
  const session = await getSession();
  const supabase = await createClient();
  const { data: quote } = await supabase
    .from("quotes")
    .select("*, client:clients(first_name, last_name, address, city, phone, email)")
    .eq("id", id)
    .eq("business_id", session.business.id)
    .maybeSingle();
  if (!quote) return new Response("Presupuesto no encontrado", { status: 404 });
  const { data: items } = await supabase.from("quote_items").select("kind, description, quantity, unit_price").eq("quote_id", id).order("position");
  try {
    const buffer = await renderQuotePdf({
      business: session.business,
      client: quote.client,
      quote,
      items: items ?? [],
      customBranding: session.plan.features.custom_pdf,
    });
    const download = new URL(request.url).searchParams.get("descargar") === "1";
    return pdfResponse(buffer, `presupuesto-${quote.number}.pdf`, download);
  } catch (e) {
    console.error("PDF error", e);
    return new Response("No se pudo generar el PDF", { status: 500 });
  }
}
