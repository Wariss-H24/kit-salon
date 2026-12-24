import type { Dict } from "@/i18n/it";
import { formatTime, monthOf, weekday } from "./dates";
import type { WeekHours } from "./types";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayNum = (iso: string) => Number(iso.slice(8));
const monthIdx = (iso: string) => Number(iso.slice(5, 7)) - 1;

export const formatPrice = (cents: number) =>
  `${cents % 100 ? (cents / 100).toFixed(2).replace(".", ",") : cents / 100} €`;

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? (m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`) : `${m} min`;
}

export const formatMonth = (t: Dict, iso: string) => `${cap(t.months[monthIdx(monthOf(iso))]!)} ${iso.slice(0, 4)}`;

/** « Samedi 9 janvier » */
export const formatLongDate = (t: Dict, iso: string) =>
  `${cap(t.days[weekday(iso)]!)} ${dayNum(iso)} ${t.months[monthIdx(iso)]}`;

/** « sam 9 janv. » */
export const formatShortDate = (t: Dict, iso: string) =>
  `${t.daysShort[weekday(iso)]} ${dayNum(iso)} ${t.monthsShort[monthIdx(iso)]}`;

/** Regroupe les jours aux horaires identiques : « Mardi à vendredi, 9:00 à 19:00 ». */
export function formatWeek(t: Dict, hours: WeekHours): { open: string[]; closed: string | null } {
  const open: string[] = [];
  const closed: string[] = [];
  for (let i = 0; i < 7; ) {
    const h = hours[i];
    if (!h) {
      closed.push(t.days[i++]!);
      continue;
    }
    let j = i;
    while (j < 6 && hours[j + 1]?.start === h.start && hours[j + 1]?.end === h.end) j++;
    const days = j === i ? t.days[i]! : t.hours.range(t.days[i]!, t.days[j]!);
    open.push(`${cap(days)}, ${t.hours.time(formatTime(h.start), formatTime(h.end))}`);
    i = j + 1;
  }
  if (!closed.length) return { open, closed: null };
  const last = closed.pop()!;
  return { open, closed: `${t.footer.closed} ${closed.length ? `${closed.join(", ")} ${t.hours.and} ${last}` : last}` };
}

/** « 35 », « 35,5 » ou « 35.50 » → centimes ; null si invalide. */
export function parsePrice(input: string): number | null {
  const v = input.trim().replace(",", ".");
  return /^\d{1,4}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : null;
}

/** « 9:30 » ou « 09:30 » → 570 ; null si invalide. */
export function parseTime(input: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(input.trim());
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2])];
  return h < 24 && min < 60 ? h * 60 + min : null;
}
