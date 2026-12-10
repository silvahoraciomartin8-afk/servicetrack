import { addDaysKey } from "./format";

/** Día de la semana (0 = lunes … 6 = domingo) de una fecha YYYY-MM-DD. */
export function weekdayMon0(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export function startOfWeek(key: string) {
  return addDaysKey(key, -weekdayMon0(key));
}

export function startOfMonth(key: string) {
  return key.slice(0, 8) + "01";
}

export function addMonthsKey(key: string, n: number) {
  const [y, m] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return dt.toISOString().slice(0, 10);
}

export function daysInRange(from: string, count: number) {
  return Array.from({ length: count }, (_, i) => addDaysKey(from, i));
}

export function monthGrid(key: string) {
  const first = startOfMonth(key);
  const gridStart = startOfWeek(first);
  const nextMonth = addMonthsKey(first, 1);
  const lastDay = addDaysKey(nextMonth, -1);
  const gridEnd = addDaysKey(startOfWeek(lastDay), 6);
  const days: string[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDaysKey(d, 1)) days.push(d);
  return days;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
export const DAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function dayLabel(key: string) {
  const [, m, d] = key.split("-").map(Number);
  return `${DAYS[weekdayMon0(key)]} ${d} de ${MONTHS[m - 1]}`;
}
