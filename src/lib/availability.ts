import { bookingRules } from "@/config/salon";
import { addDays, isIsoDate, weekday } from "./dates";
import type { Availability } from "./types";

export interface Slot {
  start: number;
  free: boolean;
}

/**
 * Départs possibles pour une prestation un jour donné.
 * Un départ qui finirait après la fermeture n'apparaît pas ;
 * un départ qui chevauche une période occupée apparaît barré.
 */
export function slotsForDay(a: Availability, date: string, minutes: number): Slot[] {
  if (!isIsoDate(date) || minutes <= 0) return [];
  if (date < a.today || date > addDays(a.today, bookingRules.maxDaysAhead)) return [];
  if (a.closures.some((c) => date >= c.from && date <= c.to)) return [];
  const hours = a.hours[weekday(date)];
  if (!hours) return [];

  const busy = a.busy.filter((b) => b.date === date);
  const slots: Slot[] = [];
  for (let start = hours.start; start + minutes <= hours.end; start += bookingRules.slotStepMinutes) {
    if (date === a.today && start <= a.nowMinutes) continue;
    slots.push({ start, free: !busy.some((b) => start < b.end && start + minutes > b.start) });
  }
  return slots;
}

export function bookableDays(a: Availability, minutes: number): string[] {
  return Array.from({ length: bookingRules.maxDaysAhead + 1 }, (_, i) => addDays(a.today, i)).filter((d) =>
    slotsForDay(a, d, minutes).some((s) => s.free),
  );
}
