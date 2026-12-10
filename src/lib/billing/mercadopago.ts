import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";
import type { BillingProvider } from "./types";

const API = "https://api.mercadopago.com";

async function mp<T>(path: string, init?: RequestInit): Promise<T> {
  const token = env.mercadoPagoAccessToken();
  if (!token) throw new Error("Mercado Pago no está configurado (MERCADOPAGO_ACCESS_TOKEN).");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

export type MPPreapproval = {
  id: string;
  status: "pending" | "authorized" | "paused" | "cancelled";
  external_reference: string;
  init_point: string;
  next_payment_date?: string;
  auto_recurring?: { transaction_amount: number; currency_id: string };
  payer_email?: string;
};

export type MPAuthorizedPayment = {
  id: number | string;
  preapproval_id: string;
  status: string; // "processed" | "recycling" | "cancelled" ...
  transaction_amount: number;
  currency_id: string;
  date_created: string;
  last_modified?: string;
  payment?: { id: number; status: string };
};

/** external_reference = "<business_id>|<plan_id>" */
export function parseReference(ref: string) {
  const [businessId, planId] = ref.split("|");
  return { businessId, planId };
}

export const mercadoPago: BillingProvider & {
  getPreapproval(id: string): Promise<MPPreapproval>;
  getAuthorizedPayment(id: string): Promise<MPAuthorizedPayment>;
  verifySignature(req: { xSignature: string | null; xRequestId: string | null; dataId: string | null }): boolean;
} = {
  id: "mercadopago",
  isConfigured: () => Boolean(env.mercadoPagoAccessToken()),

  async createCheckout({ plan, businessId, payerEmail, backUrl }) {
    const body = {
      reason: `ServiceTrack · Plan ${plan.name}`,
      external_reference: `${businessId}|${plan.id}`,
      payer_email: payerEmail,
      back_url: backUrl,
      status: "pending",
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: Number(plan.price_ars),
        currency_id: "ARS",
      },
    };
    const pre = await mp<MPPreapproval>("/preapproval", { method: "POST", body: JSON.stringify(body) });
    return { url: pre.init_point, providerSubscriptionId: pre.id };
  },

  async cancel(id) {
    await mp(`/preapproval/${id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
  },

  getPreapproval: (id) => mp<MPPreapproval>(`/preapproval/${id}`),
  getAuthorizedPayment: (id) => mp<MPAuthorizedPayment>(`/authorized_payments/${id}`),

  /** Valida el header x-signature de los webhooks (si hay secreto configurado). */
  verifySignature({ xSignature, xRequestId, dataId }) {
    const secret = env.mercadoPagoWebhookSecret();
    if (!secret) return true; // Sin secreto: se valida igual consultando el recurso a la API.
    if (!xSignature) return false;
    const parts = Object.fromEntries(xSignature.split(",").map((p) => p.trim().split("=") as [string, string]));
    if (!parts.ts || !parts.v1) return false;
    let manifest = "";
    if (dataId) manifest += `id:${dataId.toLowerCase()};`;
    if (xRequestId) manifest += `request-id:${xRequestId};`;
    manifest += `ts:${parts.ts};`;
    const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
    } catch {
      return false;
    }
  },
};
