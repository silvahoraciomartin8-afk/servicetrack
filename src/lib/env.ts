function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. Copiá .env.example a .env.local y completala (ver README).`,
    );
  }
  return value;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  supabaseServiceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY),
  siteUrl: () =>
    (
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000")
    ).replace(/\/$/, ""),
  mercadoPagoAccessToken: () => process.env.MERCADOPAGO_ACCESS_TOKEN,
  mercadoPagoWebhookSecret: () => process.env.MERCADOPAGO_WEBHOOK_SECRET,
  stripeSecretKey: () => process.env.STRIPE_SECRET_KEY,
  cronSecret: () => process.env.CRON_SECRET,
  whatsappToken: () => process.env.WHATSAPP_ACCESS_TOKEN,
  whatsappPhoneNumberId: () => process.env.WHATSAPP_PHONE_NUMBER_ID,
};
