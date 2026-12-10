import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PdfData } from "@/lib/pdf/quote-document";
import type { QuoteStatus } from "@/lib/types";

export type PublicQuote = PdfData & { quote: PdfData["quote"] & { status: QuoteStatus; id: string }; timezone: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadPublicQuote(supabase: SupabaseClient, token: string): Promise<PublicQuote | null> {
  if (!UUID.test(token)) return null;
  const { data, error } = await supabase.rpc("get_public_quote", { token });
  if (error || !data) return null;
  const d = data as {
    quote: PublicQuote["quote"];
    items: PdfData["items"];
    client: PdfData["client"];
    business: PdfData["business"] & { timezone: string; custom_pdf?: boolean };
  };
  return {
    quote: d.quote,
    items: d.items,
    client: d.client,
    business: d.business,
    timezone: d.business.timezone,
    customBranding: Boolean(d.business.custom_pdf),
  };
}
