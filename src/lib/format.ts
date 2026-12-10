import { TZDate } from "@date-fns/tz";

export function formatMoney(value: number | string | null | undefined, currency = "ARS") {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  try {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "CLP" || currency === "COP" ? 0 : 2,
      minimumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

/** Fecha "YYYY-MM-DD" (sin hora) → "dd/mm/aaaa" sin corrimientos de zona horaria. */
export function formatDateOnly(value: string | null | undefined) {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(value: string | Date | null | undefined, timeZone: string, opts?: Intl.DateTimeFormatOptions) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-AR", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...opts,
  }).format(new Date(value));
}

export function formatTime(value: string | Date, timeZone: string) {
  return new Intl.DateTimeFormat("es-AR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function formatRelative(value: string | Date) {
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

/** Hoy (YYYY-MM-DD) en la zona horaria del negocio. */
export function todayIn(timeZone: string) {
  return toDateKey(new Date(), timeZone);
}

export function toDateKey(date: Date | string, timeZone: string) {
  const d = new TZDate(new Date(date).getTime(), timeZone);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Convierte "YYYY-MM-DD" + "HH:mm" en la zona del negocio a ISO UTC. */
export function zonedToIso(date: string, time: string, timeZone: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new TZDate(y, m - 1, d, hh, mm, 0, timeZone).toISOString();
}

/** ISO UTC → { date: "YYYY-MM-DD", time: "HH:mm" } en la zona del negocio. */
export function isoToZoned(iso: string, timeZone: string) {
  const d = new TZDate(new Date(iso).getTime(), timeZone);
  return {
    date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
  };
}

export function addDaysKey(dateKey: string, days: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function fullName(c: { first_name: string; last_name?: string | null } | null | undefined) {
  if (!c) return "—";
  return `${c.first_name} ${c.last_name ?? ""}`.trim();
}

/** Normaliza un teléfono para wa.me (solo dígitos; agrega 54 si parece número argentino local). */
export function whatsappNumber(raw: string | null | undefined, defaultCountry = "54") {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length <= 10) digits = defaultCountry + (defaultCountry === "54" ? "9" : "") + digits;
  return digits;
}

export function whatsappLink(phone: string | null | undefined, text: string) {
  const n = whatsappNumber(phone);
  const q = encodeURIComponent(text);
  return n ? `https://wa.me/${n}?text=${q}` : `https://wa.me/?text=${q}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
