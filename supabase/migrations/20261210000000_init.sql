-- =====================================================================
-- ServiceTrack · Esquema inicial
-- Multi-tenant por negocio (business_id) con Row Level Security.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.member_role as enum ('owner', 'technician');
create type public.business_status as enum ('active', 'suspended');
create type public.service_status as enum (
  'requested', 'quoted', 'approved', 'scheduled', 'in_progress', 'completed', 'cancelled'
);
create type public.quote_status as enum ('draft', 'sent', 'accepted', 'rejected', 'expired');
create type public.quote_item_kind as enum ('labor', 'material');
create type public.discount_type as enum ('percent', 'amount');
create type public.visit_status as enum ('scheduled', 'completed', 'cancelled');
create type public.subscription_status as enum ('active', 'trialing', 'past_due', 'cancelled', 'expired');
create type public.payment_provider as enum ('mercadopago', 'stripe', 'manual');
create type public.payment_status as enum ('pending', 'approved', 'rejected', 'refunded');
create type public.ticket_status as enum ('open', 'answered', 'closed');

-- ---------------------------------------------------------------------
-- Utilidad: updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Planes (catálogo comercial)
-- ---------------------------------------------------------------------
create table public.plans (
  id text primary key,                       -- 'free' | 'pro' | 'business'
  name text not null,
  description text,
  price_ars numeric(12,2) not null default 0,
  price_usd numeric(12,2) not null default 0,
  max_clients integer,                       -- null = ilimitado
  max_quotes_per_month integer,              -- null = ilimitado
  max_technicians integer not null default 1,
  features jsonb not null default '{}'::jsonb, -- flags: custom_pdf, stats, full_history, advanced_agenda, team, advanced_reports
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger plans_updated before update on public.plans
  for each row execute function public.set_updated_at();

insert into public.plans (id, name, description, price_ars, price_usd, max_clients, max_quotes_per_month, max_technicians, features, sort_order) values
  ('free', 'Gratis', 'Para empezar a ordenar tu trabajo', 0, 0, 10, 5, 1,
    '{"custom_pdf": false, "stats": false, "full_history": false, "advanced_agenda": false, "team": false, "advanced_reports": false}', 1),
  ('pro', 'Profesional', 'Para el profesional independiente que quiere crecer', 14999, 15, null, null, 1,
    '{"custom_pdf": true, "stats": true, "full_history": true, "advanced_agenda": true, "team": false, "advanced_reports": false}', 2),
  ('business', 'Negocio', 'Para equipos con varios técnicos', 34999, 35, null, null, 10,
    '{"custom_pdf": true, "stats": true, "full_history": true, "advanced_agenda": true, "team": true, "advanced_reports": true}', 3);

-- ---------------------------------------------------------------------
-- Perfiles (1:1 con auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Negocios (tenant)
-- ---------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Mi negocio',
  logo_url text,
  phone text,
  whatsapp text,
  email text,
  address text,
  city text,
  tax_id text,
  specialties text[] not null default '{}',
  currency text not null default 'ARS',
  timezone text not null default 'America/Argentina/Buenos_Aires',
  quote_terms text not null default 'Presupuesto válido por el plazo indicado. Los materiales pueden variar según disponibilidad. Forma de pago: 50% al aprobar y 50% al finalizar.',
  quote_validity_days integer not null default 15 check (quote_validity_days between 1 and 365),
  quote_footer text,
  working_hours jsonb not null default '{
    "mon": {"enabled": true, "from": "08:00", "to": "18:00"},
    "tue": {"enabled": true, "from": "08:00", "to": "18:00"},
    "wed": {"enabled": true, "from": "08:00", "to": "18:00"},
    "thu": {"enabled": true, "from": "08:00", "to": "18:00"},
    "fri": {"enabled": true, "from": "08:00", "to": "18:00"},
    "sat": {"enabled": true, "from": "09:00", "to": "13:00"},
    "sun": {"enabled": false, "from": "09:00", "to": "13:00"}
  }'::jsonb,
  notification_prefs jsonb not null default '{
    "upcoming_visits": true,
    "pending_quotes": true,
    "expiring_quotes": true,
    "pending_services": true,
    "overdue_services": true,
    "whatsapp_reminders": false
  }'::jsonb,
  next_quote_number integer not null default 1,
  status public.business_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index businesses_owner_idx on public.businesses(owner_id);
create trigger businesses_updated before update on public.businesses
  for each row execute function public.set_updated_at();

create table public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'technician',
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index business_members_user_idx on public.business_members(user_id);

-- ---------------------------------------------------------------------
-- Funciones de seguridad (SECURITY DEFINER para evitar recursión de RLS)
-- ---------------------------------------------------------------------
create or replace function public.is_member(bid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.business_members m
    where m.business_id = bid and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_owner(bid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.business_members m
    where m.business_id = bid and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

-- Miembro de un negocio activo (no suspendido): requerido para escribir.
create or replace function public.can_write(bid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.business_members m
    join public.businesses b on b.id = m.business_id
    where m.business_id = bid and m.user_id = auth.uid() and b.status = 'active'
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------
-- Técnicos
-- ---------------------------------------------------------------------
create table public.technicians (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text,
  email text,
  specialty text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index technicians_business_idx on public.technicians(business_id);
create trigger technicians_updated before update on public.technicians
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  first_name text not null,
  last_name text not null default '',
  phone text,
  whatsapp text,
  email text,
  address text,
  city text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_business_idx on public.clients(business_id, created_at desc);
create index clients_business_city_idx on public.clients(business_id, city);
create index clients_search_idx on public.clients
  using gin (to_tsvector('simple', coalesce(first_name,'') || ' ' || coalesce(last_name,'') || ' ' || coalesce(phone,'') || ' ' || coalesce(whatsapp,'')));
create trigger clients_updated before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Presupuestos
-- ---------------------------------------------------------------------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  number integer not null,
  title text not null default 'Presupuesto',
  status public.quote_status not null default 'draft',
  issue_date date not null default current_date,
  valid_until date not null,
  discount_type public.discount_type not null default 'percent',
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  labor_subtotal numeric(12,2) not null default 0,
  materials_subtotal numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  terms text,
  notes text,
  share_token uuid not null default gen_random_uuid() unique,
  sent_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, number),
  check (valid_until >= issue_date)
);
create index quotes_business_idx on public.quotes(business_id, created_at desc);
create index quotes_client_idx on public.quotes(client_id);
create index quotes_status_idx on public.quotes(business_id, status, valid_until);
create trigger quotes_updated before update on public.quotes
  for each row execute function public.set_updated_at();

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind public.quote_item_kind not null,
  description text not null,
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  position integer not null default 0
);
create index quote_items_quote_idx on public.quote_items(quote_id, position);

-- ---------------------------------------------------------------------
-- Servicios / trabajos
-- ---------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  service_type text not null,
  problem_description text,
  requested_work text,
  address text,
  service_date date not null default current_date,
  materials_used text,
  materials_cost numeric(12,2) not null default 0 check (materials_cost >= 0),
  labor_cost numeric(12,2) not null default 0 check (labor_cost >= 0),
  total_price numeric(12,2) not null default 0 check (total_price >= 0),
  amount_paid numeric(12,2) not null default 0 check (amount_paid >= 0),
  status public.service_status not null default 'requested',
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_business_idx on public.services(business_id, service_date desc);
create index services_client_idx on public.services(client_id, service_date desc);
create index services_status_idx on public.services(business_id, status);
create index services_type_idx on public.services(business_id, service_type);
create trigger services_updated before update on public.services
  for each row execute function public.set_updated_at();

create or replace function public.services_completed_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    new.completed_at = coalesce(new.completed_at, now());
  elsif new.status <> 'completed' then
    new.completed_at = null;
  end if;
  return new;
end $$;
create trigger services_completed before insert or update on public.services
  for each row execute function public.services_completed_at();

create table public.service_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  storage_path text not null,
  caption text,
  created_at timestamptz not null default now()
);
create index service_photos_service_idx on public.service_photos(service_id);

-- ---------------------------------------------------------------------
-- Visitas (agenda)
-- ---------------------------------------------------------------------
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  technician_id uuid references public.technicians(id) on delete set null,
  scheduled_at timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 1440),
  address text,
  description text,
  status public.visit_status not null default 'scheduled',
  notes text,
  reminder_sent_at timestamptz,
  external_calendar_id text,                 -- futuro: Google Calendar
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index visits_business_time_idx on public.visits(business_id, scheduled_at);
create index visits_client_idx on public.visits(client_id, scheduled_at desc);
create trigger visits_updated before update on public.visits
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Notificaciones in-app
-- ---------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  type text not null,  -- upcoming_visit | pending_quote | expiring_quote | pending_service | overdue_service | system
  title text not null,
  body text,
  link text,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, dedupe_key)
);
create index notifications_business_idx on public.notifications(business_id, read_at, created_at desc);

-- ---------------------------------------------------------------------
-- Suscripciones y pagos
-- ---------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  plan_id text not null references public.plans(id),
  status public.subscription_status not null default 'active',
  provider public.payment_provider,
  provider_subscription_id text,
  pending_plan_id text references public.plans(id),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_plan_idx on public.subscriptions(plan_id, status);
create index subscriptions_provider_idx on public.subscriptions(provider, provider_subscription_id);
create trigger subscriptions_updated before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  plan_id text references public.plans(id),
  provider public.payment_provider not null,
  provider_payment_id text,
  amount numeric(12,2) not null,
  currency text not null default 'ARS',
  status public.payment_status not null default 'pending',
  paid_at timestamptz,
  raw jsonb,
  created_at timestamptz not null default now(),
  unique (provider, provider_payment_id)
);
create index payments_business_idx on public.payments(business_id, created_at desc);
create index payments_status_idx on public.payments(status, paid_at);

-- ---------------------------------------------------------------------
-- Soporte
-- ---------------------------------------------------------------------
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  message text not null,
  status public.ticket_status not null default 'open',
  admin_reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_business_idx on public.support_tickets(business_id, created_at desc);
create index support_tickets_status_idx on public.support_tickets(status, created_at desc);
create trigger support_tickets_updated before update on public.support_tickets
  for each row execute function public.set_updated_at();

-- =====================================================================
-- Alta automática: perfil + negocio + membresía + plan gratis
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  bid uuid;
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email);

  insert into public.businesses (owner_id, name, email)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'business_name', ''), 'Mi negocio'), new.email)
  returning id into bid;

  insert into public.business_members (business_id, user_id, role) values (bid, new.id, 'owner');

  insert into public.subscriptions (business_id, plan_id, status) values (bid, 'free', 'active');

  insert into public.technicians (business_id, user_id, name, email)
  values (bid, new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), 'Titular'), new.email);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Límites por plan (se aplican en la base, no solo en la interfaz)
-- =====================================================================
create or replace function public.current_plan(bid uuid)
returns public.plans language sql stable security definer set search_path = public as $$
  select p.* from public.subscriptions s
  join public.plans p on p.id = case
    when s.status in ('active', 'trialing', 'past_due')
      and (s.current_period_end is null or s.current_period_end > now() - interval '3 days')
    then s.plan_id else 'free' end
  where s.business_id = bid;
$$;

create or replace function public.enforce_client_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  pl public.plans;
  n integer;
begin
  pl := public.current_plan(new.business_id);
  if pl.max_clients is not null then
    select count(*) into n from public.clients where business_id = new.business_id;
    if n >= pl.max_clients then
      raise exception 'PLAN_LIMIT_CLIENTS: Tu plan % permite hasta % clientes.', pl.name, pl.max_clients
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger clients_limit before insert on public.clients
  for each row execute function public.enforce_client_limit();

create or replace function public.enforce_quote_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  pl public.plans;
  n integer;
  tz text;
begin
  pl := public.current_plan(new.business_id);
  if pl.max_quotes_per_month is not null then
    select timezone into tz from public.businesses where id = new.business_id;
    select count(*) into n from public.quotes
      where business_id = new.business_id
        and created_at >= (date_trunc('month', now() at time zone tz) at time zone tz);
    if n >= pl.max_quotes_per_month then
      raise exception 'PLAN_LIMIT_QUOTES: Tu plan % permite % presupuestos por mes.', pl.name, pl.max_quotes_per_month
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger quotes_limit before insert on public.quotes
  for each row execute function public.enforce_quote_limit();

create or replace function public.enforce_technician_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  pl public.plans;
  n integer;
begin
  if not new.is_active then return new; end if;
  if tg_op = 'UPDATE' then
    if old.is_active then return new; end if;
  end if;
  pl := public.current_plan(new.business_id);
  select count(*) into n from public.technicians where business_id = new.business_id and is_active;
  if pl is not null and n >= pl.max_technicians then
    raise exception 'PLAN_LIMIT_TECHNICIANS: Tu plan % permite % técnico(s). Pasate al plan Negocio para sumar tu equipo.', pl.name, pl.max_technicians
      using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger technicians_limit before insert or update of is_active on public.technicians
  for each row execute function public.enforce_technician_limit();

-- Numeración correlativa de presupuestos por negocio
create or replace function public.assign_quote_number()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.number is null or new.number = 0 then
    update public.businesses set next_quote_number = next_quote_number + 1
      where id = new.business_id
      returning next_quote_number - 1 into new.number;
  end if;
  return new;
end $$;
create trigger quotes_number before insert on public.quotes
  for each row execute function public.assign_quote_number();

-- Integridad entre tenants: las referencias deben pertenecer al mismo negocio
create or replace function public.check_same_business()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name in ('services', 'visits', 'quotes') then
    if not exists (select 1 from public.clients c where c.id = new.client_id and c.business_id = new.business_id) then
      raise exception 'El cliente no pertenece a este negocio';
    end if;
  end if;
  if tg_table_name in ('services', 'visits') then
    if new.technician_id is not null then
      if not exists (select 1 from public.technicians t where t.id = new.technician_id and t.business_id = new.business_id) then
        raise exception 'El técnico no pertenece a este negocio';
      end if;
    end if;
  end if;
  if tg_table_name = 'services' then
    if new.quote_id is not null then
      if not exists (select 1 from public.quotes q where q.id = new.quote_id and q.business_id = new.business_id) then
        raise exception 'El presupuesto no pertenece a este negocio';
      end if;
    end if;
  end if;
  if tg_table_name = 'visits' then
    if new.service_id is not null then
      if not exists (select 1 from public.services s where s.id = new.service_id and s.business_id = new.business_id) then
        raise exception 'El servicio no pertenece a este negocio';
      end if;
    end if;
  end if;
  if tg_table_name = 'quote_items' then
    if not exists (select 1 from public.quotes q where q.id = new.quote_id and q.business_id = new.business_id) then
      raise exception 'El presupuesto no pertenece a este negocio';
    end if;
  end if;
  if tg_table_name = 'service_photos' then
    if not exists (select 1 from public.services s where s.id = new.service_id and s.business_id = new.business_id) then
      raise exception 'El servicio no pertenece a este negocio';
    end if;
  end if;
  return new;
end $$;
create trigger services_same_business before insert or update on public.services
  for each row execute function public.check_same_business();
create trigger visits_same_business before insert or update on public.visits
  for each row execute function public.check_same_business();
create trigger quotes_same_business before insert or update on public.quotes
  for each row execute function public.check_same_business();
create trigger quote_items_same_business before insert or update on public.quote_items
  for each row execute function public.check_same_business();
create trigger service_photos_same_business before insert or update on public.service_photos
  for each row execute function public.check_same_business();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.plans enable row level security;
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.technicians enable row level security;
alter table public.clients enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.services enable row level security;
alter table public.service_photos enable row level security;
alter table public.visits enable row level security;
alter table public.notifications enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.support_tickets enable row level security;

-- Planes: lectura pública, escritura solo admin
create policy plans_read on public.plans for select using (true);
create policy plans_admin_write on public.plans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Perfiles: cada uno el suyo; el admin puede leer (no editar) para soporte
create policy profiles_self_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Evitar que un usuario se otorgue is_admin
create or replace function public.protect_profile_admin_flag()
returns trigger language plpgsql as $$
begin
  if new.is_admin is distinct from old.is_admin and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     and auth.role() is distinct from 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'No autorizado';
  end if;
  return new;
end $$;
create trigger profiles_protect_admin before update on public.profiles
  for each row execute function public.protect_profile_admin_flag();

-- Negocios: miembros leen, dueño edita; admin lee metadatos para gestión
create policy businesses_member_select on public.businesses for select to authenticated
  using (public.is_member(id) or public.is_admin());
create policy businesses_owner_update on public.businesses for update to authenticated
  using (public.is_owner(id)) with check (public.is_owner(id));

-- Evitar que el dueño cambie su propio estado (suspensión) o numeración
create or replace function public.protect_business_fields()
returns trigger language plpgsql as $$
begin
  if (new.status is distinct from old.status) and not public.is_admin()
     and auth.role() is distinct from 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'No autorizado a cambiar el estado de la cuenta';
  end if;
  if new.owner_id is distinct from old.owner_id then
    raise exception 'No se puede cambiar el titular';
  end if;
  return new;
end $$;
create trigger businesses_protect before update on public.businesses
  for each row execute function public.protect_business_fields();

create policy admin_business_update on public.businesses for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy members_select on public.business_members for select to authenticated
  using (user_id = auth.uid() or public.is_owner(business_id));

-- Tablas operativas: aislamiento estricto por negocio. El admin NO tiene acceso.
do $$
declare t text;
begin
  foreach t in array array['technicians','clients','quotes','quote_items','services','service_photos','visits'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.is_member(business_id))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.can_write(business_id))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.can_write(business_id)) with check (public.can_write(business_id))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (public.can_write(business_id))', t);
  end loop;
end $$;

create policy notifications_select on public.notifications for select to authenticated
  using (public.is_member(business_id));
create policy notifications_update on public.notifications for update to authenticated
  using (public.is_member(business_id)) with check (public.is_member(business_id));
create policy notifications_delete on public.notifications for delete to authenticated
  using (public.is_member(business_id));

-- Suscripciones y pagos: el negocio solo lee; cambios vía webhooks (service role) o admin
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (public.is_member(business_id) or public.is_admin());
create policy subscriptions_admin_update on public.subscriptions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy payments_select on public.payments for select to authenticated
  using (public.is_owner(business_id) or public.is_admin());

-- Soporte
create policy tickets_select on public.support_tickets for select to authenticated
  using (public.is_member(business_id) or public.is_admin());
create policy tickets_insert on public.support_tickets for insert to authenticated
  with check (public.is_member(business_id) and user_id = auth.uid());
create policy tickets_admin_update on public.support_tickets for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- Lógica de negocio (RPC)
-- =====================================================================

-- Marca vencidos y genera notificaciones (idempotente gracias a dedupe_key)
create or replace function public.refresh_notifications(bid uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  prefs jsonb;
  tz text;
  today date;
  inserted integer := 0;
  n integer;
begin
  if not public.is_member(bid) and auth.role() is distinct from 'service_role' then
    raise exception 'No autorizado';
  end if;

  select notification_prefs, timezone into prefs, tz from public.businesses where id = bid;
  today := (now() at time zone tz)::date;

  update public.quotes set status = 'expired'
    where business_id = bid and status = 'sent' and valid_until < today;

  if coalesce((prefs->>'upcoming_visits')::boolean, true) then
    insert into public.notifications (business_id, type, title, body, link, dedupe_key)
    select bid, 'upcoming_visit',
      'Visita próxima: ' || c.first_name || ' ' || c.last_name,
      to_char(v.scheduled_at at time zone tz, 'DD/MM HH24:MI') || coalesce(' · ' || v.address, ''),
      '/agenda?fecha=' || to_char(v.scheduled_at at time zone tz, 'YYYY-MM-DD'),
      'visit:' || v.id || ':' || to_char(v.scheduled_at, 'YYYYMMDDHH24MI')
    from public.visits v join public.clients c on c.id = v.client_id
    where v.business_id = bid and v.status = 'scheduled'
      and v.scheduled_at between now() and now() + interval '24 hours'
    on conflict (business_id, dedupe_key) do nothing;
    get diagnostics n = row_count; inserted := inserted + n;
  end if;

  if coalesce((prefs->>'pending_quotes')::boolean, true) then
    insert into public.notifications (business_id, type, title, body, link, dedupe_key)
    select bid, 'pending_quote',
      'Presupuesto #' || q.number || ' sin respuesta',
      c.first_name || ' ' || c.last_name || ' todavía no respondió. Enviado el ' || to_char(q.sent_at at time zone tz, 'DD/MM') || '.',
      '/presupuestos/' || q.id,
      'pending_quote:' || q.id
    from public.quotes q join public.clients c on c.id = q.client_id
    where q.business_id = bid and q.status = 'sent' and q.sent_at < now() - interval '3 days'
    on conflict (business_id, dedupe_key) do nothing;
    get diagnostics n = row_count; inserted := inserted + n;
  end if;

  if coalesce((prefs->>'expiring_quotes')::boolean, true) then
    insert into public.notifications (business_id, type, title, body, link, dedupe_key)
    select bid, 'expiring_quote',
      'Presupuesto #' || q.number || ' vence pronto',
      'Vence el ' || to_char(q.valid_until, 'DD/MM/YYYY') || ' · ' || c.first_name || ' ' || c.last_name,
      '/presupuestos/' || q.id,
      'expiring_quote:' || q.id
    from public.quotes q join public.clients c on c.id = q.client_id
    where q.business_id = bid and q.status = 'sent' and q.valid_until between today and today + 2
    on conflict (business_id, dedupe_key) do nothing;
    get diagnostics n = row_count; inserted := inserted + n;
  end if;

  if coalesce((prefs->>'pending_services')::boolean, true) then
    insert into public.notifications (business_id, type, title, body, link, dedupe_key)
    select bid, 'pending_service',
      'Servicio pendiente: ' || s.service_type,
      c.first_name || ' ' || c.last_name || ' · solicitado hace más de 2 días',
      '/servicios/' || s.id,
      'pending_service:' || s.id
    from public.services s join public.clients c on c.id = s.client_id
    where s.business_id = bid and s.status in ('requested', 'approved') and s.created_at < now() - interval '2 days'
    on conflict (business_id, dedupe_key) do nothing;
    get diagnostics n = row_count; inserted := inserted + n;
  end if;

  if coalesce((prefs->>'overdue_services')::boolean, true) then
    insert into public.notifications (business_id, type, title, body, link, dedupe_key)
    select bid, 'overdue_service',
      'Trabajo atrasado: ' || s.service_type,
      c.first_name || ' ' || c.last_name || ' · programado para el ' || to_char(s.service_date, 'DD/MM/YYYY'),
      '/servicios/' || s.id,
      'overdue_service:' || s.id || ':' || s.service_date
    from public.services s join public.clients c on c.id = s.client_id
    where s.business_id = bid and s.status in ('scheduled', 'in_progress') and s.service_date < today
    on conflict (business_id, dedupe_key) do nothing;
    get diagnostics n = row_count; inserted := inserted + n;
  end if;

  return inserted;
end $$;

-- Estadísticas del panel en una sola llamada
create or replace function public.dashboard_stats(bid uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  tz text;
  month_start timestamptz;
  result jsonb;
begin
  if not public.is_member(bid) then raise exception 'No autorizado'; end if;
  select timezone into tz from public.businesses where id = bid;
  month_start := date_trunc('month', now() at time zone tz) at time zone tz;

  select jsonb_build_object(
    'clients', (select count(*) from clients where business_id = bid),
    'services_completed', (select count(*) from services where business_id = bid and status = 'completed'),
    'services_pending', (select count(*) from services where business_id = bid and status in ('requested','quoted','approved','scheduled','in_progress')),
    'quotes_sent', (select count(*) from quotes where business_id = bid and status in ('sent','accepted','rejected','expired')),
    'quotes_accepted', (select count(*) from quotes where business_id = bid and status = 'accepted'),
    'income_month', (select coalesce(sum(total_price),0) from services where business_id = bid and status = 'completed' and completed_at >= month_start),
    'monthly', (
      select coalesce(jsonb_agg(row_to_json(m) order by m.month), '[]'::jsonb) from (
        select to_char(g.month, 'YYYY-MM') as month,
          coalesce((select sum(total_price) from services s where s.business_id = bid and s.status = 'completed'
            and (s.completed_at at time zone tz) >= g.month and (s.completed_at at time zone tz) < g.month + interval '1 month'), 0) as income,
          (select count(*) from services s where s.business_id = bid and s.status = 'completed'
            and (s.completed_at at time zone tz) >= g.month and (s.completed_at at time zone tz) < g.month + interval '1 month') as jobs,
          (select count(*) from quotes q where q.business_id = bid and q.status = 'accepted'
            and (q.responded_at at time zone tz) >= g.month and (q.responded_at at time zone tz) < g.month + interval '1 month') as accepted,
          (select count(*) from quotes q where q.business_id = bid and q.status = 'rejected'
            and (q.responded_at at time zone tz) >= g.month and (q.responded_at at time zone tz) < g.month + interval '1 month') as rejected
        from generate_series(date_trunc('month', now() at time zone tz) - interval '5 months',
                             date_trunc('month', now() at time zone tz), interval '1 month') as g(month)
      ) m
    )
  ) into result;
  return result;
end $$;

-- Convertir un presupuesto aceptado en un servicio programado
create or replace function public.convert_quote_to_service(qid uuid, p_date date, p_technician uuid default null)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  q public.quotes;
  materials text;
  sid uuid;
  c public.clients;
begin
  select * into q from public.quotes where id = qid;
  if q.id is null then raise exception 'Presupuesto no encontrado'; end if;
  if q.status <> 'accepted' then raise exception 'Solo se pueden convertir presupuestos aceptados'; end if;
  select * into c from public.clients where id = q.client_id;

  select string_agg(description || ' x' || trim(to_char(quantity, 'FM999999990.##')), E'\n' order by position)
    into materials from public.quote_items where quote_id = qid and kind = 'material';

  insert into public.services (business_id, client_id, quote_id, technician_id, service_type, requested_work,
    address, service_date, materials_used, materials_cost, labor_cost, total_price, status)
  values (q.business_id, q.client_id, q.id, p_technician, q.title,
    (select string_agg(description, E'\n' order by position) from public.quote_items where quote_id = qid and kind = 'labor'),
    nullif(trim(coalesce(c.address,'') || case when c.city is not null then ', ' || c.city else '' end), ''),
    p_date, materials, q.materials_subtotal, q.labor_subtotal, q.total, 'scheduled')
  returning id into sid;
  return sid;
end $$;

-- Vista pública de un presupuesto por token (para compartir por WhatsApp)
create or replace function public.get_public_quote(token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'quote', to_jsonb(q) - 'business_id' - 'share_token',
    'items', coalesce((select jsonb_agg(to_jsonb(i) - 'business_id' order by i.position) from quote_items i where i.quote_id = q.id), '[]'::jsonb),
    'client', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'address', c.address, 'city', c.city, 'phone', c.phone, 'email', c.email),
    'business', jsonb_build_object('name', b.name, 'logo_url', b.logo_url, 'phone', b.phone, 'whatsapp', b.whatsapp, 'email', b.email,
      'address', b.address, 'city', b.city, 'tax_id', b.tax_id, 'currency', b.currency, 'timezone', b.timezone, 'quote_footer', b.quote_footer,
      'custom_pdf', coalesce(((public.current_plan(b.id)).features->>'custom_pdf')::boolean, false))
  )
  from quotes q join clients c on c.id = q.client_id join businesses b on b.id = q.business_id
  where q.share_token = token and q.status <> 'draft' and b.status = 'active';
$$;

create or replace function public.respond_public_quote(token uuid, accept boolean)
returns text language plpgsql security definer set search_path = public as $$
declare
  q public.quotes;
begin
  select * into q from public.quotes where share_token = token;
  if q.id is null or q.status = 'draft' then raise exception 'Presupuesto no encontrado'; end if;
  if q.status <> 'sent' then return q.status::text; end if;
  if q.valid_until < current_date then
    update public.quotes set status = 'expired' where id = q.id;
    return 'expired';
  end if;
  update public.quotes set status = case when accept then 'accepted'::quote_status else 'rejected'::quote_status end,
    responded_at = now() where id = q.id;
  insert into public.notifications (business_id, type, title, body, link, dedupe_key)
  values (q.business_id, 'quote_response',
    'Presupuesto #' || q.number || case when accept then ' aceptado' else ' rechazado' end,
    'El cliente respondió desde el enlace compartido.', '/presupuestos/' || q.id, 'quote_response:' || q.id)
  on conflict (business_id, dedupe_key) do nothing;
  return case when accept then 'accepted' else 'rejected' end;
end $$;

grant execute on function public.get_public_quote(uuid) to anon, authenticated;
grant execute on function public.respond_public_quote(uuid, boolean) to anon, authenticated;

-- =====================================================================
-- Panel administrador: solo datos agregados y de cuenta, nunca datos de clientes finales
-- =====================================================================
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  return jsonb_build_object(
    'users', (select count(*) from profiles),
    'businesses', (select count(*) from businesses),
    'suspended', (select count(*) from businesses where status = 'suspended'),
    'new_last_30', (select count(*) from businesses where created_at > now() - interval '30 days'),
    'by_plan', (select coalesce(jsonb_object_agg(plan_id, n), '{}'::jsonb) from (select plan_id, count(*) n from subscriptions where status in ('active','trialing','past_due') group by plan_id) x),
    'revenue_month', (select coalesce(sum(amount),0) from payments where status = 'approved' and paid_at >= date_trunc('month', now())),
    'revenue_total', (select coalesce(sum(amount),0) from payments where status = 'approved'),
    'open_tickets', (select count(*) from support_tickets where status = 'open'),
    'revenue_by_month', (
      select coalesce(jsonb_agg(row_to_json(m) order by m.month), '[]'::jsonb) from (
        select to_char(g.month, 'YYYY-MM') as month,
          coalesce((select sum(amount) from payments p where p.status = 'approved' and p.paid_at >= g.month and p.paid_at < g.month + interval '1 month'), 0) as revenue,
          (select count(*) from businesses b where b.created_at >= g.month and b.created_at < g.month + interval '1 month') as signups
        from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') g(month)
      ) m)
  );
end $$;

create or replace function public.admin_accounts(search text default null)
returns table (
  business_id uuid, business_name text, owner_name text, owner_email text, status public.business_status,
  plan_id text, subscription_status public.subscription_status, current_period_end timestamptz,
  created_at timestamptz, clients_count bigint, quotes_count bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  return query
    select b.id, b.name, p.full_name, p.email, b.status, s.plan_id, s.status, s.current_period_end, b.created_at,
      (select count(*) from clients c where c.business_id = b.id),
      (select count(*) from quotes q where q.business_id = b.id)
    from businesses b
    join profiles p on p.id = b.owner_id
    left join subscriptions s on s.business_id = b.id
    where search is null or b.name ilike '%' || search || '%' or p.email ilike '%' || search || '%' or p.full_name ilike '%' || search || '%'
    order by b.created_at desc
    limit 500;
end $$;

-- =====================================================================
-- Storage: logos (público) y fotos de trabajos (privado por negocio)
-- Ruta de archivos: <business_id>/<archivo>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('logos', 'logos', true, 2097152, array['image/png','image/jpeg','image/webp','image/svg+xml']),
  ('service-photos', 'service-photos', false, 8388608, array['image/png','image/jpeg','image/webp','image/heic'])
on conflict (id) do nothing;

create policy logos_public_read on storage.objects for select
  using (bucket_id = 'logos');
create policy logos_owner_write on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.is_owner(((storage.foldername(name))[1])::uuid));
create policy logos_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.is_owner(((storage.foldername(name))[1])::uuid));
create policy logos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and public.is_owner(((storage.foldername(name))[1])::uuid));

create policy photos_member_read on storage.objects for select to authenticated
  using (bucket_id = 'service-photos' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy photos_member_write on storage.objects for insert to authenticated
  with check (bucket_id = 'service-photos' and public.can_write(((storage.foldername(name))[1])::uuid));
create policy photos_member_delete on storage.objects for delete to authenticated
  using (bucket_id = 'service-photos' and public.can_write(((storage.foldername(name))[1])::uuid));

-- =====================================================================
-- Permisos de la API (Data API). Supabase puede crear proyectos sin
-- otorgar acceso automático a tablas nuevas; RLS sigue filtrando las filas.
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant select on public.plans to anon;
grant execute on all functions in schema public to authenticated, service_role;
