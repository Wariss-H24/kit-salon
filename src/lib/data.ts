import "server-only";
import { connection } from "next/server";
import { bookingRules } from "@/config/salon";
import { addDays, salonNow } from "./dates";
import { adminClient } from "./supabase/admin";
import { publicClient } from "./supabase/clients";
import { supabaseUrl } from "./supabase/env";
import type { Availability, Busy, Category, Review, Service, WeekHours, Work } from "./types";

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

export interface WorkRow {
  id: string; service_id: string | null; category: Category; title_it: string; title_fr: string;
  media: string; media_type: "image" | "video"; poster: string | null; featured: boolean;
}
export const WORK_COLUMNS = "id, service_id, category, title_it, title_fr, media, media_type, poster, featured";

/** Les exemples commencent par « / » ; les vraies photos sont dans Supabase. */
export const isDemoMedia = (path: string) => path.startsWith("/");
const publicMedia = (path: string) => (isDemoMedia(path) ? path : `${supabaseUrl()}/storage/v1/object/public/works/${path}`);

const loadWorks = async () =>
  must(await publicClient().from("works").select(WORK_COLUMNS).order("created_at", { ascending: false }).order("position").overrideTypes<WorkRow[]>());
const toWork = (r: WorkRow): Work => ({
  id: r.id, serviceId: r.service_id, category: r.category, title: { it: r.title_it, fr: r.title_fr },
  image: publicMedia(r.media_type === "video" ? (r.poster ?? "/demo/brun.jpg") : r.media),
  video: r.media_type === "video" ? publicMedia(r.media) : null,
});
export const getWorks = async () => (await loadWorks()).map(toWork);
/** Accueil : les dernières réalisations du salon, complétées par les exemples s'il en reste. */
export async function getFeaturedWorks(): Promise<Work[]> {
  const rows = await loadWorks();
  const real = rows.filter((r) => !isDemoMedia(r.media));
  return [...real, ...rows.filter((r) => isDemoMedia(r.media) && r.featured)].slice(0, 4).map(toWork);
}

/** Avis validés par le salon. */
export async function getReviews(): Promise<Review[]> {
  const db = adminClient(false);
  const rows = must(await db.from("reviews").select("id, display_name, service_name_it, service_name_fr, rating, comment, reply, photo_path")
    .eq("status", "visible").order("created_at", { ascending: false }).limit(12)
    .overrideTypes<{ id: string; display_name: string; service_name_it: string; service_name_fr: string; rating: number; comment: string; reply: string | null; photo_path: string | null }[]>());
  return Promise.all(rows.map(async (r) => ({
    id: r.id, name: r.display_name, service: { it: r.service_name_it, fr: r.service_name_fr }, rating: r.rating, comment: r.comment, reply: r.reply,
    photo: r.photo_path ? ((await db.storage.from("reviews").createSignedUrl(r.photo_path, 7 * 86_400)).data?.signedUrl ?? null) : null,
  })));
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

