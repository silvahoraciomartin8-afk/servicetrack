export type QuoteLine = { kind: "labor" | "material"; description: string; quantity: number; unit_price: number };

const round = (n: number) => Math.round(n * 100) / 100;

export function computeQuoteTotals(items: QuoteLine[], discountType: "percent" | "amount", discountValue: number) {
  const labor = round(items.filter((i) => i.kind === "labor").reduce((a, i) => a + i.quantity * i.unit_price, 0));
  const materials = round(items.filter((i) => i.kind === "material").reduce((a, i) => a + i.quantity * i.unit_price, 0));
  const subtotal = round(labor + materials);
  const rawDiscount = discountType === "percent" ? (subtotal * Math.min(discountValue, 100)) / 100 : discountValue;
  const discount = round(Math.min(Math.max(rawDiscount, 0), subtotal));
  return { labor, materials, subtotal, discount, total: round(subtotal - discount) };
}
