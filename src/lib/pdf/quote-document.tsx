import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDateOnly, formatMoney } from "@/lib/format";

export type PdfData = {
  business: {
    name: string;
    logo_url: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    address: string | null;
    city: string | null;
    tax_id: string | null;
    currency: string;
    quote_footer: string | null;
  };
  client: { first_name: string; last_name: string; address: string | null; city: string | null; phone: string | null; email: string | null };
  quote: {
    number: number;
    title: string;
    issue_date: string;
    valid_until: string;
    labor_subtotal: number;
    materials_subtotal: number;
    discount_amount: number;
    discount_type: "percent" | "amount";
    discount_value: number;
    total: number;
    terms: string | null;
    notes: string | null;
  };
  items: { kind: "labor" | "material"; description: string; quantity: number; unit_price: number }[];
  customBranding: boolean;
};

const NAVY = "#0b172b";
const BLUE = "#1a56f5";
const MUTED = "#5d6b82";
const LINE = "#e3e8f0";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: NAVY, fontFamily: "Helvetica" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, maxWidth: 300 },
  logo: { width: 56, height: 56, objectFit: "contain" },
  bizName: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  small: { fontSize: 9, color: MUTED, marginTop: 2 },
  docBox: { alignItems: "flex-end" },
  docTitle: { fontSize: 20, fontFamily: "Helvetica-Bold", color: BLUE, letterSpacing: 1 },
  bar: { height: 3, backgroundColor: BLUE, marginBottom: 18, borderRadius: 2 },
  twoCol: { flexDirection: "row", gap: 16, marginBottom: 18 },
  box: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 10 },
  boxLabel: { fontSize: 8, color: MUTED, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 },
  bold: { fontFamily: "Helvetica-Bold" },
  title: { fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 10 },
  sectionTitle: { fontSize: 9, fontFamily: "Helvetica-Bold", color: BLUE, textTransform: "uppercase", letterSpacing: 0.8, marginTop: 10, marginBottom: 4 },
  th: { flexDirection: "row", backgroundColor: "#f1f5fb", paddingVertical: 6, paddingHorizontal: 8, fontFamily: "Helvetica-Bold", fontSize: 8.5, color: MUTED },
  tr: { flexDirection: "row", paddingVertical: 6, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: LINE },
  cDesc: { flex: 1 },
  cQty: { width: 50, textAlign: "right" },
  cUnit: { width: 80, textAlign: "right" },
  cSub: { width: 85, textAlign: "right" },
  totals: { marginTop: 14, alignSelf: "flex-end", width: 230 },
  tRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grand: { flexDirection: "row", justifyContent: "space-between", backgroundColor: NAVY, color: "#fff", padding: 10, borderRadius: 6, marginTop: 6 },
  grandText: { fontSize: 13, fontFamily: "Helvetica-Bold", color: "#fff" },
  terms: { marginTop: 22, borderTopWidth: 1, borderTopColor: LINE, paddingTop: 10 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 8, color: MUTED, textAlign: "center" },
});

export function QuoteDocument({ business, client, quote, items, customBranding }: PdfData) {
  const cur = business.currency;
  const labor = items.filter((i) => i.kind === "labor");
  const materials = items.filter((i) => i.kind === "material");
  const table = (rows: typeof items) => (
    <View>
      <View style={s.th}>
        <Text style={s.cDesc}>Descripción</Text>
        <Text style={s.cQty}>Cant.</Text>
        <Text style={s.cUnit}>P. unitario</Text>
        <Text style={s.cSub}>Subtotal</Text>
      </View>
      {rows.map((i, idx) => (
        <View key={idx} style={s.tr} wrap={false}>
          <Text style={s.cDesc}>{i.description}</Text>
          <Text style={s.cQty}>{Number(i.quantity).toLocaleString("es-AR")}</Text>
          <Text style={s.cUnit}>{formatMoney(i.unit_price, cur)}</Text>
          <Text style={s.cSub}>{formatMoney(Number(i.quantity) * Number(i.unit_price), cur)}</Text>
        </View>
      ))}
    </View>
  );
  const contact = [business.phone && `Tel. ${business.phone}`, business.whatsapp && `WhatsApp ${business.whatsapp}`, business.email]
    .filter(Boolean)
    .join(" · ");
  return (
    <Document title={`Presupuesto ${quote.number} - ${business.name}`} author={business.name} creator="ServiceTrack">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={s.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {customBranding && business.logo_url ? <Image src={business.logo_url} style={s.logo} /> : null}
            <View>
              <Text style={s.bizName}>{business.name}</Text>
              {business.tax_id ? <Text style={s.small}>CUIT/ID: {business.tax_id}</Text> : null}
              {business.address || business.city ? <Text style={s.small}>{[business.address, business.city].filter(Boolean).join(", ")}</Text> : null}
              {contact ? <Text style={s.small}>{contact}</Text> : null}
            </View>
          </View>
          <View style={s.docBox}>
            <Text style={s.docTitle}>PRESUPUESTO</Text>
            <Text style={[s.bold, { marginTop: 4 }]}>N.º {String(quote.number).padStart(5, "0")}</Text>
            <Text style={s.small}>Emisión: {formatDateOnly(quote.issue_date)}</Text>
            <Text style={s.small}>Vencimiento: {formatDateOnly(quote.valid_until)}</Text>
          </View>
        </View>
        <View style={s.bar} />
        <View style={s.twoCol}>
          <View style={s.box}>
            <Text style={s.boxLabel}>Cliente</Text>
            <Text style={s.bold}>{`${client.first_name} ${client.last_name ?? ""}`.trim()}</Text>
            {client.address || client.city ? <Text style={s.small}>{[client.address, client.city].filter(Boolean).join(", ")}</Text> : null}
            {client.phone ? <Text style={s.small}>Tel. {client.phone}</Text> : null}
            {client.email ? <Text style={s.small}>{client.email}</Text> : null}
          </View>
          <View style={s.box}>
            <Text style={s.boxLabel}>Trabajo</Text>
            <Text style={s.bold}>{quote.title}</Text>
            {quote.notes ? <Text style={s.small}>{quote.notes}</Text> : null}
          </View>
        </View>

        {labor.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Mano de obra</Text>
            {table(labor)}
          </>
        )}
        {materials.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Materiales</Text>
            {table(materials)}
          </>
        )}

        <View style={s.totals} wrap={false}>
          <View style={s.tRow}>
            <Text style={{ color: MUTED }}>Mano de obra</Text>
            <Text>{formatMoney(quote.labor_subtotal, cur)}</Text>
          </View>
          <View style={s.tRow}>
            <Text style={{ color: MUTED }}>Materiales</Text>
            <Text>{formatMoney(quote.materials_subtotal, cur)}</Text>
          </View>
          {Number(quote.discount_amount) > 0 && (
            <View style={s.tRow}>
              <Text style={{ color: MUTED }}>Descuento{quote.discount_type === "percent" ? ` (${Number(quote.discount_value)}%)` : ""}</Text>
              <Text>- {formatMoney(quote.discount_amount, cur)}</Text>
            </View>
          )}
          <View style={s.grand}>
            <Text style={s.grandText}>TOTAL</Text>
            <Text style={s.grandText}>{formatMoney(quote.total, cur)}</Text>
          </View>
        </View>

        {quote.terms ? (
          <View style={s.terms} wrap={false}>
            <Text style={s.boxLabel}>Condiciones comerciales</Text>
            <Text style={{ fontSize: 9, lineHeight: 1.4 }}>{quote.terms}</Text>
          </View>
        ) : null}

        <Text style={s.footer} fixed>
          {customBranding && business.quote_footer ? business.quote_footer : `${business.name} · Presupuesto generado con ServiceTrack`}
        </Text>
      </Page>
    </Document>
  );
}
