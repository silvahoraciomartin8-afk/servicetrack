# ServiceTrack

SaaS para profesionales de oficios (electricistas, plomeros, gasistas, técnicos de refrigeración, instaladores y mantenimiento): clientes, presupuestos en PDF enviados por WhatsApp, agenda de visitas, registro de trabajos con fotos, historial por cliente, notificaciones y suscripciones mensuales.

**Stack:** Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS 4 · Supabase (Auth, Postgres con RLS, Storage) · @react-pdf/renderer · Mercado Pago · Vercel.

---

## Qué incluye el MVP

| Módulo | Funciones |
|---|---|
| Autenticación | Registro, login, recuperación y cambio de contraseña, confirmación por email, rutas protegidas |
| Panel | Ingresos del mes, clientes, servicios realizados y pendientes, presupuestos enviados y aceptados, próximas visitas, servicios recientes, gráficos de 6 meses, accesos rápidos |
| Clientes | Alta, edición, baja con confirmación, búsqueda por nombre/teléfono/email, filtro por localidad, ficha con historial cronológico (servicios, presupuestos, visitas, materiales, fotos, importes) filtrable por fechas y tipo |
| Servicios | Todos los campos pedidos, 7 estados con cambio en un toque, fotos (subida desde el celular con compresión), registro de cobros y saldo |
| Presupuestos | Editor con trabajos y materiales, descuento % o $, totales automáticos, condiciones, vencimiento, PDF con logo, envío por WhatsApp, enlace público donde el cliente lo ve, descarga y **acepta/rechaza online**, duplicar, editar, registrar respuesta, convertir en servicio programado (y agendar la visita) |
| Agenda | Vistas día / semana / mes, alta, reprogramación, cancelación, marcar realizada, técnico asignado, alertas de próximas visitas, recordatorio por WhatsApp en un toque |
| Notificaciones | Visitas próximas, presupuestos sin respuesta y por vencer, servicios pendientes, trabajos atrasados, respuestas de clientes. Configurables por el usuario |
| Configuración | Datos del negocio, logo, especialidades, moneda, zona horaria, condiciones y validez de presupuestos, pie de PDF, horarios, preferencias de notificaciones, técnicos |
| Suscripciones | Planes Gratis / Profesional / Negocio con límites aplicados **en la base de datos**, checkout de Mercado Pago (débito automático), webhook, cancelación, historial de pagos. Arquitectura lista para Stripe |
| Administración | Métricas generales, ingresos, cuentas (buscar, suspender/reactivar, asignar plan), planes y precios editables, pagos, tickets de soporte. **Sin acceso** a clientes, presupuestos ni servicios de los profesionales |
| Extras | Modo claro/oscuro, diseño responsive con navegación inferior en celular, soporte in-app, landing comercial con precios |

---

## Puesta en marcha (≈15 minutos)

### 1. Crear el proyecto en Supabase

1. Entrá a <https://supabase.com/dashboard> → **New project** (región São Paulo para Argentina).
2. **SQL Editor** → pegá y ejecutá el contenido de [`supabase/migrations/20261210000000_init.sql`](supabase/migrations/20261210000000_init.sql).
   Crea tablas, índices, políticas RLS, funciones, los 3 planes y los buckets de Storage (`logos` público y `service-photos` privado).
   _Alternativa con CLI:_ `npx supabase link --project-ref TU_REF && npx supabase db push`.
3. **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:3000` (luego tu dominio de producción).
   - *Redirect URLs*: agregá `http://localhost:3000/auth/confirm` y `https://TU-DOMINIO/auth/confirm`.
4. **Authentication → Emails**: por defecto Supabase envía pocos emails por hora. Para producción configurá un SMTP propio (Resend, Brevo, etc.) en *SMTP Settings*.
5. **Project Settings → API**: copiá `Project URL`, `anon public` y `service_role`.

### 2. Correr la app localmente

```bash
npm install
cp .env.example .env.local   # completá las variables de Supabase
npm run dev                   # http://localhost:3000
```

Registrate desde `/registro`: el alta crea automáticamente tu perfil, tu negocio, tu técnico titular y la suscripción Gratis.

### 3. Darte acceso de administrador

En el SQL Editor de Supabase:

```sql
update public.profiles set is_admin = true where email = 'tu-email@ejemplo.com';
```

Aparece el menú **Administración** (`/admin`).

### 4. Publicar en Vercel

1. Subí el repo a GitHub e importalo en <https://vercel.com/new>.
2. Cargá las variables de `.env.example` en *Settings → Environment Variables* (`NEXT_PUBLIC_SITE_URL` = tu dominio).
3. Deploy. El archivo `vercel.json` programa la tarea diaria `/api/cron/daily` (notificaciones, vencimiento de suscripciones y recordatorios por WhatsApp); Vercel la llama con `Authorization: Bearer $CRON_SECRET`.
4. Actualizá *Site URL* y *Redirect URLs* en Supabase con el dominio final.

---

## Integraciones que requieren credenciales

### Mercado Pago (cobro de suscripciones)

1. Creá una aplicación en <https://www.mercadopago.com.ar/developers/panel/app> (producto: *Suscripciones*).
2. Copiá el **Access Token** de producción (o de prueba) en `MERCADOPAGO_ACCESS_TOKEN`.
3. En la app de MP → **Webhooks** → URL `https://TU-DOMINIO/api/webhooks/mercadopago`, eventos **Planes y suscripciones**. Copiá la *clave secreta* en `MERCADOPAGO_WEBHOOK_SECRET`.
4. Precios: se editan desde `/admin → Planes y precios` (campo ARS). El checkout usa el precio vigente al momento de suscribirse.

Flujo: el usuario elige un plan → se crea un *preapproval* (débito automático mensual) → paga en Mercado Pago → el webhook confirma, activa el plan, registra el pago y extiende el período. Si deja de pagar, la cuenta pasa a `past_due` y, vencidos 3 días de gracia, se aplican los límites del plan Gratis **sin borrar datos**.

Para probar sin cobrar: usá credenciales y [usuarios de prueba](https://www.mercadopago.com.ar/developers/es/docs/your-integrations/test/accounts) de MP.

### Stripe (mercados internacionales, fase 2)

La base ya tiene `price_usd` por plan y los campos `provider` en suscripciones y pagos. Implementar `src/lib/billing/stripe.ts` (Checkout en modo *subscription* + webhook) y `providerFor()` elige Stripe para negocios con moneda distinta de ARS.

### WhatsApp

- **Sin configuración:** todos los envíos (presupuestos, recordatorios, mensajes) abren WhatsApp con el texto listo vía `wa.me`. Funciona desde el primer día.
- **Recordatorios automáticos (opcional):** con [WhatsApp Business Platform](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started) cargá `WHATSAPP_ACCESS_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID`, y creá una plantilla aprobada llamada `recordatorio_visita` con 4 variables: `{{1}}` nombre del cliente, `{{2}}` fecha y hora, `{{3}}` dirección, `{{4}}` nombre del negocio. El profesional activa la opción en *Configuración → Notificaciones* y la tarea diaria envía el recordatorio el día anterior a cada visita.

### Google Calendar (fase 2)

Interfaz preparada en `src/lib/integrations/google-calendar.ts` y columna `visits.external_calendar_id`. Requiere OAuth de Google (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`).

---

## Seguridad

- **Row Level Security** en todas las tablas: cada negocio solo accede a sus datos (`is_member(business_id)`); escribir exige además que la cuenta no esté suspendida.
- Triggers que validan que cliente, técnico, servicio y presupuesto pertenezcan al **mismo negocio** (evita referencias cruzadas entre cuentas).
- Límites de plan aplicados por triggers en Postgres (no se pueden saltear desde el navegador).
- Nadie puede otorgarse `is_admin` ni cambiar el estado de su cuenta.
- El administrador solo ve datos de cuentas y facturación vía funciones agregadas (`admin_overview`, `admin_accounts`); las políticas de clientes, servicios, presupuestos y visitas **no** lo incluyen.
- Fotos de trabajos en bucket privado con URLs firmadas de 1 hora; ruta `<business_id>/...` controlada por políticas de Storage.
- Validación de todos los formularios en el servidor con Zod. La `service_role` solo se usa en webhooks y la tarea programada.
- Enlaces públicos de presupuesto con token aleatorio (UUID), sin exponer IDs internos; los borradores no son accesibles.

Las pruebas de RLS están en [`supabase/tests`](supabase/tests).

## Copias de seguridad

- Supabase hace backups diarios automáticos (plan Pro: 7 días, con *Point-in-Time Recovery* opcional).
- Backup manual cuando quieras: `npx supabase db dump --linked -f backup.sql` (estructura + datos con `--data-only` aparte).
- Las fotos y logos viven en Supabase Storage; para un respaldo externo podés sincronizar los buckets con `rclone` (compatible S3).

## Estructura

```
src/
  app/
    (auth)/        login, registro, recuperar, restablecer
    (app)/         panel, clientes, servicios, presupuestos, agenda, notificaciones,
                   configuracion, suscripcion, soporte, admin
    p/[token]      vista pública del presupuesto (aceptar / rechazar / PDF)
    api/           PDF, webhook de Mercado Pago, tarea diaria
    auth/confirm   confirmación de email y recuperación
  components/      UI (botones, campos, tarjetas…) y componentes por módulo
  lib/
    actions/       Server Actions por módulo (validan y escriben en Supabase)
    billing/       Mercado Pago, Stripe y el contrato común
    integrations/  WhatsApp Cloud API, Google Calendar
    pdf/           documento del presupuesto
    supabase/      clientes server/browser/admin y refresco de sesión
  proxy.ts         protección de rutas (Next.js 16 "proxy", ex middleware)
supabase/
  migrations/      esquema completo
  tests/           pruebas de seguridad
docs/ARQUITECTURA.md
```

## Scripts

```bash
npm run dev     # desarrollo
npm run build   # build de producción (incluye chequeo de tipos)
npm run lint    # ESLint
```
