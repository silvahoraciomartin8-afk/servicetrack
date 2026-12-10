# Arquitectura de ServiceTrack

## Visión general

```
Navegador (celular / PC)
   │  HTML por servidor + Server Actions (formularios)          wa.me / Mercado Pago checkout
   ▼
Next.js 16 en Vercel ──────────────────────────────────────────────────────────────
   proxy.ts            refresca la sesión de Supabase y protege rutas privadas
   app/(app)/*         Server Components: leen con el cliente de Supabase del usuario (RLS)
   lib/actions/*       Server Actions: validan con Zod y escriben (RLS)
   api/quotes/*/pdf    genera el PDF con @react-pdf/renderer
   api/webhooks/mp     confirma pagos (service role, vuelve a consultar a la API de MP)
   api/cron/daily      notificaciones, vencimientos, recordatorios WhatsApp (service role)
   │
   ▼
Supabase
   Auth       email + contraseña, confirmación y recuperación
   Postgres   esquema multi-tenant con RLS, triggers de integridad y límites de plan, RPC
   Storage    logos (público) · service-photos (privado, URLs firmadas)
```

**Principio:** la seguridad vive en la base. Aunque alguien llame a la API de Supabase directamente con su token, RLS y los triggers impiden ver datos ajenos o superar los límites del plan.

## Multi-tenancy

- Cada usuario que se registra obtiene un **negocio** (`businesses`) y una membresía `owner` en `business_members`.
- Todas las tablas operativas llevan `business_id`. Las políticas usan `is_member(business_id)` para leer y `can_write(business_id)` (miembro + cuenta activa) para escribir.
- `business_members` con rol `technician` deja preparada la llegada de técnicos con login propio (plan Negocio, fase 2). Hoy los técnicos son registros asignables (`technicians`).

## Modelo de datos

```
auth.users 1─1 profiles
auth.users 1─n businesses (owner_id) 1─n business_members n─1 auth.users
businesses 1─1 subscriptions n─1 plans
businesses 1─n payments n─1 subscriptions
businesses 1─n technicians
businesses 1─n clients 1─n quotes 1─n quote_items
                       1─n services 1─n service_photos
                       1─n visits
quotes 1─n services (quote_id: servicio generado desde un presupuesto)
services 1─n visits (service_id)
technicians 1─n services / visits
businesses 1─n notifications
businesses 1─n support_tickets
```

| Tabla | Clave primaria | Claves foráneas | Índices principales |
|---|---|---|---|
| plans | id (text) | — | — |
| profiles | id = auth.users.id | auth.users | — |
| businesses | id | owner_id → auth.users | owner_id |
| business_members | (business_id, user_id) | businesses, auth.users | user_id |
| technicians | id | business_id, user_id | business_id |
| clients | id | business_id | (business_id, created_at), (business_id, city), GIN texto |
| quotes | id · único (business_id, number) · único share_token | business_id, client_id | (business_id, created_at), client_id, (business_id, status, valid_until) |
| quote_items | id | quote_id, business_id | (quote_id, position) |
| services | id | business_id, client_id, quote_id, technician_id | (business_id, service_date), (client_id, service_date), (business_id, status), (business_id, service_type) |
| service_photos | id | business_id, service_id | service_id |
| visits | id | business_id, client_id, service_id, technician_id | (business_id, scheduled_at), (client_id, scheduled_at) |
| notifications | id · único (business_id, dedupe_key) | business_id | (business_id, read_at, created_at) |
| subscriptions | id · único business_id | plan_id, pending_plan_id | (plan_id, status), (provider, provider_subscription_id) |
| payments | id · único (provider, provider_payment_id) | business_id, subscription_id, plan_id | (business_id, created_at), (status, paid_at) |
| support_tickets | id | business_id, user_id | (business_id, created_at), (status, created_at) |

## Funciones de negocio en Postgres

| Función | Uso |
|---|---|
| `handle_new_user()` | Trigger de alta: perfil + negocio + membresía + plan Gratis + técnico titular |
| `current_plan(bid)` | Plan efectivo (si la suscripción venció con 3 días de gracia → Gratis) |
| `enforce_*_limit()` | Límites de clientes, presupuestos/mes y técnicos según plan |
| `assign_quote_number()` | Numeración correlativa por negocio |
| `check_same_business()` | Integridad entre tenants en referencias |
| `refresh_notifications(bid)` | Vence presupuestos y genera alertas (idempotente con `dedupe_key`) |
| `dashboard_stats(bid)` | Todas las métricas del panel en una llamada |
| `convert_quote_to_service(...)` | Presupuesto aceptado → servicio programado |
| `get_public_quote(token)` / `respond_public_quote(token, accept)` | Vista y respuesta pública del cliente final |
| `admin_overview()` / `admin_accounts(search)` | Panel del dueño del SaaS, solo datos agregados |

## Planes y restricciones

| | Gratis | Profesional | Negocio |
|---|---|---|---|
| Clientes | 10 | ilimitados | ilimitados |
| Presupuestos / mes | 5 | ilimitados | ilimitados |
| Técnicos | 1 | 1 | 10 |
| PDF con logo y pie propio | — | ✓ | ✓ |
| Historial | 6 meses | completo | completo |
| Agenda | día y mes | + semana | + filtro por técnico |
| Estadísticas | — | ✓ | ✓ |

Los límites numéricos se aplican en la base (triggers); las funciones (flags en `plans.features`) se aplican en la interfaz. Precios y límites se editan desde `/admin`.

## Próximos pasos sugeridos

1. Login propio para técnicos (invitaciones) usando `business_members`.
2. Stripe para cobrar en USD.
3. Sincronización con Google Calendar.
4. Reportes avanzados exportables (CSV / Excel) para el plan Negocio.
5. PWA instalable con notificaciones push.
