import "server-only";
import { connection } from "next/server";
import { bookingRules } from "@/config/salon";
import { addDays, salonNow } from "./dates";
import { publicClient } from "./supabase/clients";
import type { Availability, Busy, Category, Service, WeekHours, Work } from "./types";

/** Lecture des données publiques. */
export interface ServiceRow {
  id: string; category: Category; name_it: string; name_fr: string;
  minutes: number; price_cents: number; image: string; visible: boolean;
}
export const SERVICE_COLUMNS = "id, category, name_it, name_fr, minutes, price_cents, image, visible";

export const toService = (r: ServiceRow): Service => ({
  id: r.id, category: r.category, name: { it: r.name_it, fr: r.name_fr }, minutes: r.minutes, priceCents: r.price_cents, image: r.image,
});

/** Une erreur de base ne doit jamais passer pour une liste vide. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error || res.data === null) throw new Error(`Base de données : ${res.error?.message ?? "réponse vide"}`);
  return res.data;
}

export async function getServices(): Promise<Service[]> {
  const rows = must(await publicClient().from("services").select(SERVICE_COLUMNS).eq("visible", true).order("position").order("created_at").overrideTypes<ServiceRow[]>());
  return rows.map(toService);
}

interface WorkRow { id: string; service_id: string | null; category: Category; title_it: string; title_fr: string; media: string; featured: boolean }
async function loadWorks() {
  return must(await publicClient().from("works").select("id, service_id, category, title_it, title_fr, media, featured").order("position").order("created_at").overrideTypes<WorkRow[]>());
}
const toWork = (r: WorkRow): Work => ({
  id: r.id, serviceId: r.service_id, category: r.category, title: { it: r.title_it, fr: r.title_fr }, image: r.media,
});
export const getWorks = async () => (await loadWorks()).map(toWork);
export async function getFeaturedWorks(): Promise<Work[]> {
  const rows = await loadWorks();
  const featured = rows.filter((r) => r.featured);
  return (featured.length ? featured : rows).slice(0, 4).map(toWork);
}

export async function getHours(db = publicClient()): Promise<WeekHours> {
  const rows = must(await db.from("opening_hours").select("weekday, opens, closes").overrideTypes<{ weekday: number; opens: number | null; closes: number | null }[]>());
  return Array.from({ length: 7 }, (_, i) => {
    const r = rows.find((x) => x.weekday === i);
    return r?.opens != null && r.closes != null ? { start: r.opens, end: r.closes } : null;
  });
}

/** ignore : place à considérer comme libre (celle de la demande qu'on déplace). */
export async function getAvailability(ignore?: Busy): Promise<Availability> {
  await connection(); // dépend de l'heure : jamais mis en cache
  const now = salonNow();
  const db = publicClient(true);
  const [hours, closures, busy] = await Promise.all([
    getHours(db),
    db.from("closures").select("from_day, to_day").gte("to_day", now.today).overrideTypes<{ from_day: string; to_day: string }[]>(),
    db.rpc("busy_slots", { from_day: now.today, to_day: addDays(now.today, bookingRules.maxDaysAhead) }),
  ]);
  return {
    ...now,
    hours,
    closures: must(closures).map((c) => ({ from: c.from_day, to: c.to_day })),
    busy: (must(busy) as { day: string; start_min: number; end_min: number }[]).map((b) => ({ date: b.day, start: b.start_min, end: b.end_min }))
      .filter((b) => !(ignore && b.date === ignore.date && b.start === ignore.start && b.end === ignore.end)),
  };
}

