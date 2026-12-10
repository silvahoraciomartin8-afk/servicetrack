export type ServiceStatus =
  | "requested"
  | "quoted"
  | "approved"
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";
export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected" | "expired";
export type VisitStatus = "scheduled" | "completed" | "cancelled";
export type SubscriptionStatus = "active" | "trialing" | "past_due" | "cancelled" | "expired";
export type PlanId = "free" | "pro" | "business";

export interface PlanFeatures {
  custom_pdf: boolean;
  stats: boolean;
  full_history: boolean;
  advanced_agenda: boolean;
  team: boolean;
  advanced_reports: boolean;
}

export interface Plan {
  id: PlanId;
  name: string;
  description: string | null;
  price_ars: number;
  price_usd: number;
  max_clients: number | null;
  max_quotes_per_month: number | null;
  max_technicians: number;
  features: PlanFeatures;
  is_active: boolean;
  sort_order: number;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_admin: boolean;
}

export interface WorkingDay {
  enabled: boolean;
  from: string;
  to: string;
}

export interface NotificationPrefs {
  upcoming_visits: boolean;
  pending_quotes: boolean;
  expiring_quotes: boolean;
  pending_services: boolean;
  overdue_services: boolean;
  whatsapp_reminders: boolean;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  logo_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  tax_id: string | null;
  specialties: string[];
  currency: string;
  timezone: string;
  quote_terms: string;
  quote_validity_days: number;
  quote_footer: string | null;
  working_hours: Record<string, WorkingDay>;
  notification_prefs: NotificationPrefs;
  status: "active" | "suspended";
  created_at: string;
}

export interface Subscription {
  id: string;
  business_id: string;
  plan_id: PlanId;
  status: SubscriptionStatus;
  provider: "mercadopago" | "stripe" | "manual" | null;
  provider_subscription_id: string | null;
  pending_plan_id: PlanId | null;
  current_period_start: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface Technician {
  id: string;
  business_id: string;
  user_id: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  specialty: string | null;
  is_active: boolean;
}

export interface Client {
  id: string;
  business_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  created_at: string;
}

export interface Service {
  id: string;
  business_id: string;
  client_id: string;
  quote_id: string | null;
  technician_id: string | null;
  service_type: string;
  problem_description: string | null;
  requested_work: string | null;
  address: string | null;
  service_date: string;
  materials_used: string | null;
  materials_cost: number;
  labor_cost: number;
  total_price: number;
  amount_paid: number;
  status: ServiceStatus;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface ServicePhoto {
  id: string;
  service_id: string;
  storage_path: string;
  caption: string | null;
  created_at: string;
}

export interface Quote {
  id: string;
  business_id: string;
  client_id: string;
  number: number;
  title: string;
  status: QuoteStatus;
  issue_date: string;
  valid_until: string;
  discount_type: "percent" | "amount";
  discount_value: number;
  labor_subtotal: number;
  materials_subtotal: number;
  discount_amount: number;
  total: number;
  terms: string | null;
  notes: string | null;
  share_token: string;
  sent_at: string | null;
  responded_at: string | null;
  created_at: string;
}

export interface QuoteItem {
  id: string;
  quote_id: string;
  kind: "labor" | "material";
  description: string;
  quantity: number;
  unit_price: number;
  position: number;
}

export interface Visit {
  id: string;
  business_id: string;
  client_id: string;
  service_id: string | null;
  technician_id: string | null;
  scheduled_at: string;
  duration_minutes: number;
  address: string | null;
  description: string | null;
  status: VisitStatus;
  notes: string | null;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};
