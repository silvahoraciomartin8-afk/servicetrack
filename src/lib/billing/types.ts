import type { Plan } from "@/lib/types";

/** Contrato común para pasarelas de pago (Mercado Pago hoy, Stripe a futuro). */
export interface BillingProvider {
  id: "mercadopago" | "stripe";
  isConfigured(): boolean;
  /** Crea la suscripción recurrente y devuelve la URL de pago a la que redirigir. */
  createCheckout(input: { plan: Plan; businessId: string; payerEmail: string; backUrl: string }): Promise<{ url: string; providerSubscriptionId: string }>;
  /** Cancela la suscripción en la pasarela (no se renueva). */
  cancel(providerSubscriptionId: string): Promise<void>;
}
