import "server-only";
import { env } from "@/lib/env";
import type { BillingProvider } from "./types";

/**
 * Stripe para mercados internacionales (precio en USD: plans.price_usd).
 * La arquitectura ya contempla el proveedor (subscriptions.provider = 'stripe', payments.provider).
 * Para activarlo: instalar `stripe`, crear Prices por plan y completar estos métodos con
 * Checkout Sessions en modo "subscription" + webhook `customer.subscription.*` / `invoice.paid`.
 */
export const stripeProvider: BillingProvider = {
  id: "stripe",
  isConfigured: () => Boolean(env.stripeSecretKey()),
  async createCheckout() {
    throw new Error("Stripe todavía no está habilitado en esta versión.");
  },
  async cancel() {
    throw new Error("Stripe todavía no está habilitado en esta versión.");
  },
};
