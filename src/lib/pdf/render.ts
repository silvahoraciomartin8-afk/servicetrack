import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { QuoteDocument, type PdfData } from "./quote-document";

export async function renderQuotePdf(data: PdfData) {
  return renderToBuffer(QuoteDocument(data));
}

export function pdfResponse(buffer: Buffer | Uint8Array, filename: string, download: boolean) {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
