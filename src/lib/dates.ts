import { bookingRules } from "@/config/salon";

/** Date et heure actuelles au salon, quel que soit le fuseau du serveur. */
export function salonNow(now = new Date()): { today: string; nowMinutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: bookingRules.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    today: `${parts.year}-${parts.month}-${parts.day}`,
    nowMinutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

const toUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = toUtc(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function addDays(iso: string, days: number): string {
  const d = toUtc(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 = lundi, 6 = dimanche. */
export const weekday = (iso: string) => (toUtc(iso).getUTCDay() + 6) % 7;

export const monthOf = (iso: string) => iso.slice(0, 7);

export function addMonths(month: string, n: number): string {
  const d = toUtc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

export function daysInMonth(month: string): string[] {
  const first = `${month}-01`;
  const last = Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8));
  return Array.from({ length: last }, (_, i) => addDays(first, i));
}

export const formatTime = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
