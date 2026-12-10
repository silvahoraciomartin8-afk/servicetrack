# Pruebas de seguridad de la base

`rls_test.sql` verifica, sobre un Postgres limpio con la migración aplicada:

- Aislamiento entre cuentas (un profesional no ve ni modifica datos de otro).
- Límites del plan Gratis (10 clientes, 5 presupuestos/mes, 1 técnico) aplicados en la base.
- Numeración correlativa de presupuestos, conversión presupuesto → servicio, respuesta pública.
- Notificaciones idempotentes y estadísticas del panel.
- Que nadie pueda darse permisos de administrador ni reactivar su cuenta suspendida.
- Que el administrador NO vea clientes, presupuestos ni servicios de los profesionales.

Ejecutarlas con Postgres local (sin Supabase):

```bash
createdb sttest
psql -d sttest -f supabase/tests/00_local_stub.sql      # simula auth/storage de Supabase
psql -d sttest -f supabase/migrations/20261210000000_init.sql
psql -d sttest -f supabase/tests/rls_test.sql            # cada chequeo imprime "OK ..."
```
