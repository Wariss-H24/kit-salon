import "server-only";
import { redirect } from "next/navigation";
import { href } from "@/i18n";
import { isDemoMedia, must, SERVICE_COLUMNS, toService, WORK_COLUMNS, type ServiceRow, type WorkRow } from "./data";
import { sessionClient } from "./supabase/clients";
import type { Lang, Localized, Status } from "./types";

/**
 * À appeler au début de chaque page et de chaque action du salon.
 * La base applique en plus ses propres règles : un oubli ici n'ouvrirait rien.
 */
export async function requireAdmin(lang: Lang) {
  const db = await sessionClient();
  const { data } = await db.auth.getUser();
  const allowed = data.user && (await db.from("salon_admins").select("user_id").eq("user_id", data.user.id).maybeSingle()).data;
  if (!allowed) redirect(href(lang, "/salone/accesso"));
  return db;
}
export type Db = Awaited<ReturnType<typeof requireAdmin>>;

export interface Entry {
  id: string;
  kind: "appointment" | "block";
  status: Status;
  date: string;
  start: number;
  end: number;
  service: Localized | null;
  image: string | null;
  priceCents: number | null;
  client: string | null;
  phone: string | null;
  note: string | null;
  /** Faux quand une demande sans réponse ne retient plus sa place. */
  held: boolean;
  /** Autre heure proposée à la cliente. */
  proposed: { date: string; start: number } | null;
  photo: string | null;
  token: string;
  lang: Lang;
}

interface EntryRow {
  id: string; kind: Entry["kind"]; status: Status; day: string; start_min: number; end_min: number;
  service_name_it: string | null; service_name_fr: string | null; service_image: string | null; price_cents: number | null;
  client_name: string | null; client_phone: string | null; note: string | null; hold_expires_at: string | null;
  proposed_day: string | null; proposed_start_min: number | null; photo_path: string | null; token: string; lang: Lang;
}
const COLUMNS =
  "id, kind, status, day, start_min, end_min, service_name_it, service_name_fr, service_image, price_cents, client_name, client_phone, note, hold_expires_at, proposed_day, proposed_start_min, photo_path, token, lang";

const toEntry = (r: EntryRow): Entry => ({
  id: r.id, kind: r.kind, status: r.status, date: r.day, start: r.start_min, end: r.end_min,
  service: r.service_name_it && r.service_name_fr ? { it: r.service_name_it, fr: r.service_name_fr } : null,
  image: r.service_image, priceCents: r.price_cents, client: r.client_name, phone: r.client_phone, note: r.note,
  held: !["declined", "cancelled"].includes(r.status) && (["accepted", "done"].includes(r.status) || !r.hold_expires_at || new Date(r.hold_expires_at) > new Date()),
  proposed: r.status === "proposed" && r.proposed_day && r.proposed_start_min !== null ? { date: r.proposed_day, start: r.proposed_start_min } : null,
  photo: r.photo_path, token: r.token, lang: r.lang,
});

/**
 * Agenda : tout ce qui occupe une place, y compris les demandes en attente.
 * Une autre heure proposée apparaît à l'heure proposée.
 */
export async function getEntries(db: Db, from: string, to: string): Promise<Entry[]> {
  const rows = must(await db.from("appointments").select(COLUMNS).eq("holds_slot", true).gte("held_day", from).lte("held_day", to)
    .overrideTypes<EntryRow[]>());
  return rows.map(toEntry).filter((e) => e.held)
    .map((e) => (e.proposed ? { ...e, ...e.proposed, end: e.proposed.start + e.end - e.start } : e))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
}

/** Demandes à traiter (pending) ou en attente de la cliente (proposed). */
export async function getRequests(db: Db, status: "pending" | "proposed", today: string): Promise<Entry[]> {
  const rows = must(await db.from("appointments").select(COLUMNS).eq("status", status).gte(status === "pending" ? "day" : "proposed_day", today).order("created_at").overrideTypes<EntryRow[]>());
  return rows.map(toEntry);
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);

export async function getEntry(db: Db, id: string): Promise<Entry | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await db.from("appointments").select(COLUMNS).eq("id", id).maybeSingle<EntryRow>();
  if (error) throw new Error(`Base de données : ${error.message}`);
  return data && toEntry(data);
}

export async function getAllServices(db: Db) {
  const rows = must(await db.from("services").select(SERVICE_COLUMNS).order("position").order("created_at").overrideTypes<ServiceRow[]>());
  return rows.map((r) => ({ ...toService(r), visible: r.visible }));
}
export type SalonService = Awaited<ReturnType<typeof getAllServices>>[number];

/** Toutes les réalisations, publiées ou non. Les photos privées ont une adresse valable 1 heure. */
export async function getSalonWorks(db: Db) {
  const rows = must(await db.from("works").select(`${WORK_COLUMNS}, consent, published`).order("created_at", { ascending: false }).order("position")
    .overrideTypes<(WorkRow & { consent: boolean; published: boolean })[]>());
  return Promise.all(rows.map(async (r) => {
    const file = r.media_type === "video" ? (r.poster ?? r.media) : r.media;
    const preview = isDemoMedia(file) ? file
      : ((await db.storage.from(r.published ? "works" : "works-private").createSignedUrl(file, 3600)).data?.signedUrl ?? "");
    return { id: r.id, titleIt: r.title_it, titleFr: r.title_fr, category: r.category, serviceId: r.service_id, consent: r.consent, published: r.published, preview };
  }));
}

export interface SalonReview {
  id: string; status: "pending" | "visible" | "hidden"; name: string; service: Localized; rating: number; comment: string; reply: string | null; photo: string | null;
}
export async function getSalonReviews(db: Db): Promise<SalonReview[]> {
  const rows = must(await db.from("reviews").select("id, status, display_name, service_name_it, service_name_fr, rating, comment, reply, photo_path").order("created_at", { ascending: false }).limit(200)
    .overrideTypes<{ id: string; status: SalonReview["status"]; display_name: string; service_name_it: string; service_name_fr: string; rating: number; comment: string; reply: string | null; photo_path: string | null }[]>());
  return Promise.all(rows.map(async (r) => ({
    id: r.id, status: r.status, name: r.display_name, service: { it: r.service_name_it, fr: r.service_name_fr }, rating: r.rating, comment: r.comment, reply: r.reply,
    photo: r.photo_path ? ((await db.storage.from("reviews").createSignedUrl(r.photo_path, 3600)).data?.signedUrl ?? null) : null,
  })));
}

export async function countPendingReviews(db: Db): Promise<number> {
  const { count, error } = await db.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending");
  if (error) throw new Error(`Base de données : ${error.message}`);
  return count ?? 0;
}
