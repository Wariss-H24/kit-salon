"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { bookingRules } from "@/config/salon";
import { isLang } from "@/i18n";
import { slotsForDay } from "./availability";
import { accessCode, readCode } from "./code";
import { getAvailability, getServices } from "./data";
import { salonNow } from "./dates";
import { eraseAppointments } from "./erase";
import { allowed } from "./limit";
import { emailSalon, type SalonEvent } from "./notify";
import { normalizePhone } from "./phone";
import { sniffPhoto, UPLOAD_MAX_BYTES } from "./photo";
import { findRequests, isToken, ownSlot, serviceName, toAppointment, type RequestRow } from "./requests";
import { adminClient } from "./supabase/admin";
import type { Appointment } from "./types";

export type BookingError = "name" | "phone" | "slot" | "taken" | "photoType" | "tooMany" | "generic";
export type ReviewResult = { ok: true } | { ok: false; error: "unavailable" | "photoType" | "tooMany" | "generic" };
export type BookingResult = { ok: true; token: string; code: string } | { ok: false; error: BookingError };
export type FindResult = { ok: true; token: string } | { ok: false; error: "code" | "notFound" | "tooMany" | "generic" };
export type ChangeResult = { ok: true } | { ok: false; error: "taken" | "changed" | "tooMany" | "generic" };

const TAKEN = "23P01";
const holdUntil = () => new Date(Date.now() + bookingRules.pendingHoldHours * 3_600_000).toISOString();

interface Photo { bytes: Uint8Array; type: string; path: string }
async function readPhoto(f: FormData): Promise<Photo | null | "invalid"> {
  const file = f.get("photo");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > UPLOAD_MAX_BYTES) return "invalid";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffPhoto(bytes);
  return kind ? { bytes, type: kind.type, path: `${randomUUID()}.${kind.ext}` } : "invalid";
}

export async function submitBooking(rawLang: string, f: FormData): Promise<BookingResult> {
  const no = (error: BookingError): BookingResult => ({ ok: false, error });
  try {
    if (!(f instanceof FormData)) return no("generic");
    const text = (k: string) => { const v = f.get(k); return typeof v === "string" ? v.trim() : ""; };
    // Champ invisible : seul un robot le remplit.
    if (text("website")) return no("generic");

    const name = text("name").replace(/\s+/g, " ");
    const phone = normalizePhone(text("phone"));
    const note = text("note");
    if (!name || name.length > 60) return no("name");
    if (!phone) return no("phone");
    if (note.length > 500) return no("generic");

    const [services, availability] = await Promise.all([getServices(), getAvailability()]);
    const service = services.find((s) => s.id === text("service"));
    const day = text("day");
    const start = Number(text("start") || NaN);
    if (!service) return no("slot");
    const slot = slotsForDay(availability, day, service.minutes).find((s) => s.start === start);
    if (!slot) return no("slot");
    if (!slot.free) return no("taken");

    const photo = await readPhoto(f);
    if (photo === "invalid") return no("photoType");

    const db = adminClient();
    const waiting = await db.from("appointments").select("id", { count: "exact", head: true })
      .eq("client_phone", phone).in("status", ["pending", "proposed"]).gt("hold_expires_at", new Date().toISOString());
    if (waiting.error) throw new Error(waiting.error.message);
    if ((waiting.count ?? 0) >= 3 || !(await allowed("booking", 6, 3600))) return no("tooMany");

    if (photo) {
      const up = await db.storage.from("inspirations").upload(photo.path, photo.bytes, { contentType: photo.type });
      if (up.error) throw new Error(`photo : ${up.error.message}`);
    }
    const { data, error } = await db.from("appointments").insert({
      source: "web", status: "pending", lang: isLang(rawLang) ? rawLang : "it", hold_expires_at: holdUntil(),
      day, start_min: start, end_min: start + service.minutes,
      service_id: service.id, service_name_it: service.name.it, service_name_fr: service.name.fr, service_image: service.image, price_cents: service.priceCents,
      client_name: name, client_phone: phone, note: note || null, photo_path: photo?.path ?? null,
    }).select("id, token").single();
    if (error) {
      if (photo) await db.storage.from("inspirations").remove([photo.path]);
      if (error.code === TAKEN) return no("taken");
      throw new Error(error.message);
    }
    after(() => emailSalon("new", { id: data.id, client: name, service: service.name, date: day, start }));
    return { ok: true, token: data.token, code: accessCode(data.token) };
  } catch (e) {
    console.error("Demande non enregistrée :", e instanceof Error ? e.message : "erreur");
    return no("generic");
  }
}

/** Demandes gardées sur l'appareil de la cliente. */
export async function loadMine(tokens: string[]): Promise<Appointment[]> {
  return Array.isArray(tokens) ? (await findRequests(tokens)).map(toAppointment) : [];
}

/** Autre téléphone : le numéro ET le code ouvrent une seule demande. Le numéro seul ne révèle rien. */
export async function findByCode(rawPhone: string, rawCode: string): Promise<FindResult> {
  try {
    const phone = typeof rawPhone === "string" && rawPhone.length <= 40 ? normalizePhone(rawPhone) : null;
    const code = typeof rawCode === "string" && rawCode.length <= 40 ? readCode(rawCode) : null;
    if (!code) return { ok: false, error: "code" };
    if (!phone) return { ok: false, error: "notFound" };
    if (!(await allowed("find", 7, 900))) return { ok: false, error: "tooMany" };
    const { data, error } = await adminClient().from("appointments").select("token").eq("kind", "appointment").eq("client_phone", phone)
      .order("created_at", { ascending: false }).limit(200).overrideTypes<{ token: string }[]>();
    if (error) throw new Error(error.message);
    const match = data.find((r) => accessCode(r.token) === code);
    return match ? { ok: true, token: match.token } : { ok: false, error: "notFound" };
  } catch (e) {
    console.error("Recherche impossible :", e instanceof Error ? e.message : "erreur");
    return { ok: false, error: "generic" };
  }
}

/** Étapes communes : retrouver la demande, vérifier son état, enregistrer, prévenir le salon. */
async function change(
  token: string, from: RequestRow["status"][], event: SalonEvent,
  prepare: (r: RequestRow) => Promise<Record<string, unknown> | "taken" | "changed">,
): Promise<ChangeResult> {
  try {
    if (!isToken(token)) return { ok: false, error: "generic" };
    if (!(await allowed("change", 20, 3600))) return { ok: false, error: "tooMany" };
    const [row] = await findRequests([token]);
    const { today, nowMinutes } = salonNow();
    if (!row || !from.includes(row.status)) return { ok: false, error: "changed" };
    if (row.status === "accepted" && (row.day < today || (row.day === today && row.start_min <= nowMinutes))) return { ok: false, error: "changed" };
    const patch = await prepare(row);
    if (typeof patch === "string") return { ok: false, error: patch };
    // Le statut est revérifié pendant l'écriture : le salon a pu répondre entre-temps.
    const { data, error } = await adminClient().from("appointments").update(patch).eq("id", row.id).eq("status", row.status).select("day, start_min");
    if (error) {
      if (error.code === TAKEN) return { ok: false, error: "taken" };
      throw new Error(error.message);
    }
    const saved = data[0];
    if (!saved) return { ok: false, error: "changed" };
    after(() => emailSalon(event, { id: row.id, client: row.client_name, service: serviceName(row), date: saved.day, start: saved.start_min }));
    return { ok: true };
  } catch (e) {
    console.error("Changement non enregistré :", e instanceof Error ? e.message : "erreur");
    return { ok: false, error: "generic" };
  }
}

const NO_PROPOSAL = { proposed_day: null, proposed_start_min: null };

export const cancelRequest = async (token: string) =>
  change(token, ["pending", "proposed", "accepted"], "cancelled", async () => ({ status: "cancelled", ...NO_PROPOSAL }));

export const acceptProposal = async (token: string, day: string, start: number) =>
  change(token, ["proposed"], "accepted", async (r) => {
    const { today, nowMinutes } = salonNow();
    // La cliente accepte l'heure qu'elle a sous les yeux, pas une autre.
    if (r.proposed_day !== day || r.proposed_start_min !== start) return "changed";
    if (day < today || (day === today && start <= nowMinutes)) return "taken";
    return { status: "accepted", day, start_min: start, end_min: start + r.end_min - r.start_min, ...NO_PROPOSAL };
  });

export const moveRequest = async (token: string, day: string, start: number) =>
  change(token, ["pending", "proposed", "accepted"], "moved", async (r) => {
    const minutes = r.end_min - r.start_min;
    const a = await getAvailability(ownSlot(toAppointment(r)));
    if (typeof day !== "string" || !slotsForDay(a, day, minutes).some((s) => s.free && s.start === start)) return "taken";
    return { status: "pending", day, start_min: start, end_min: start + minutes, hold_expires_at: holdUntil(), ...NO_PROPOSAL };
  });

/** La cliente efface elle-même une demande close, avec sa photo et son avis. */
export async function eraseRequest(token: string): Promise<ChangeResult> {
  try {
    if (!isToken(token)) return { ok: false, error: "generic" };
    if (!(await allowed("change", 20, 3600))) return { ok: false, error: "tooMany" };
    const db = adminClient();
    const { data, error } = await db.from("appointments").select("id, photo_path, status, day, start_min").eq("token", token).eq("kind", "appointment").maybeSingle();
    if (error) throw new Error(error.message);
    const { today, nowMinutes } = salonNow();
    const past = data && (data.day < today || (data.day === today && data.start_min <= nowMinutes));
    // Une demande en cours s'annule d'abord : le salon doit être prévenu.
    if (!data || ["pending", "proposed"].includes(data.status) || (data.status === "accepted" && !past)) return { ok: false, error: "changed" };
    await eraseAppointments(db, [data]);
    revalidatePath("/", "layout"); // l'avis quitte aussi l'accueil
    return { ok: true };
  } catch (e) {
    console.error("Demande non effacée :", e instanceof Error ? e.message : "erreur");
    return { ok: false, error: "generic" };
  }
}

/** Un seul avis par rendez-vous terminé. Il reste invisible jusqu'à la validation du salon. */
export async function submitReview(token: string, f: FormData): Promise<ReviewResult> {
  const no = (error: Extract<ReviewResult, { ok: false }>["error"]): ReviewResult => ({ ok: false, error });
  try {
    if (!isToken(token) || !(f instanceof FormData)) return no("unavailable");
    const [row] = await findRequests([token]);
    if (!row || row.status !== "done" || toAppointment(row).reviewed) return no("unavailable");
    const rating = Number(f.get("rating"));
    const comment = String(f.get("comment") ?? "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment || comment.length > 1000) return no("generic");
    const photo = await readPhoto(f);
    if (photo === "invalid") return no("photoType");
    if (!(await allowed("review", 5, 3600))) return no("tooMany");

    const db = adminClient();
    if (photo) {
      const up = await db.storage.from("reviews").upload(photo.path, photo.bytes, { contentType: photo.type });
      if (up.error) throw new Error(`photo : ${up.error.message}`);
    }
    const { error } = await db.from("reviews").insert({
      appointment_id: row.id, display_name: row.client_name.split(" ")[0], service_name_it: row.service_name_it, service_name_fr: row.service_name_fr,
      rating, comment, photo_path: photo?.path ?? null,
    });
    if (error) {
      if (photo) await db.storage.from("reviews").remove([photo.path]);
      if (error.code === "23505") return no("unavailable"); // déjà un avis
      throw new Error(error.message);
    }
    after(() => emailSalon("review", { id: row.id, client: row.client_name, service: serviceName(row), date: row.day, start: row.start_min }));
    return { ok: true };
  } catch (e) {
    console.error("Avis non enregistré :", e instanceof Error ? e.message : "erreur");
    return no("generic");
  }
}
