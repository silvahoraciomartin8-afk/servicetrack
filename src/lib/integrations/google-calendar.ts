import "server-only";

/**
 * Punto de extensión para Google Calendar (fase 2).
 *
 * Diseño previsto:
 *  1. OAuth de Google por profesional (scope calendar.events) → guardar refresh_token cifrado
 *     en una tabla `integrations` (business_id, provider, credentials).
 *  2. Al crear / reprogramar / cancelar una visita, llamar a `syncVisit()` que crea o actualiza
 *     el evento y guarda su id en `visits.external_calendar_id` (la columna ya existe).
 *
 * Mientras tanto la interfaz queda definida para no tocar el resto de la app cuando se implemente.
 */
export interface CalendarVisit {
  id: string;
  title: string;
  description: string | null;
  address: string | null;
  start: string; // ISO
  durationMinutes: number;
  externalId: string | null;
}

export function isGoogleCalendarConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export async function syncVisit(_visit: CalendarVisit): Promise<{ externalId: string | null }> {
  void _visit;
  return { externalId: null };
}
