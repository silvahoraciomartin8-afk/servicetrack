import "server-only";
import { mercadoPago } from "./mercadopago";
import { stripeProvider } from "./stripe";
import type { BillingProvider } from "./types";

/** Elige la pasarela según la moneda del negocio: ARS → Mercado Pago, resto → Stripe (futuro). */
export function providerFor(currency: string): BillingProvider {
  if (currency === "ARS" || !stripeProvider.isConfigured()) return mercadoPago;
  return stripeProvider;
}

export { mercadoPago, stripeProvider };
