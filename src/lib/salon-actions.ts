"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bookingRules } from "@/config/salon";
import { getDict, href, isLang } from "@/i18n";
import { slotsForDay } from "./availability";
import { getAvailability } from "./data";
import { isIsoDate } from "./dates";
import { eraseAppointments } from "./erase";
import { parsePrice, parseTime } from "./format";
import { allowed } from "./limit";
import { normalizePhone } from "./phone";
import { getAllServices, getEntry, isUuid, requireAdmin } from "./salon";
import { sessionClient } from "./supabase/clients";
import type { Lang, Status } from "./types";

/** Message d'erreur à afficher, avec ce qui avait été saisi. */
export type FormState = { error?: string; values?: Record<string, string> };

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const asLang = (v: unknown): Lang => (typeof v === "string" && isLang(v) ? v : "it");
/** 23P01 = refus de la règle anti-doublon de la base. */
const TAKEN = "23P01";

function fail(f: FormData, error: string): FormState {
  const values: Record<string, string> = {};
  for (const [k, v] of f) if (typeof v === "string" && k !== "password" && !k.startsWith("$")) values[k] = v;
  return { error, values };
}

export async function login(rawLang: string, _: FormState, f: FormData): Promise<FormState> {
  const lang = asLang(rawLang);
  const t = getDict(lang).salon.login;
  if (!(await allowed("login", 10, 900))) return fail(f, t.tooMany);
  const db = await sessionClient();
  const { data, error } = await db.auth.signInWithPassword({ email: text(f, "email"), password: String(f.get("password") ?? "") });
  if (error) return fail(f, t.error);
  const admin = await db.from("salon_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin.data) {
    await db.auth.signOut();
    return fail(f, t.denied);
  }
  redirect(href(lang, "/salone"));
}

export async function logout(rawLang: string) {
  const lang = asLang(rawLang);
  await (await sessionClient()).auth.signOut({ scope: "local" });
  redirect(href(lang, "/salone/accesso"));
}

export async function addAppointment(rawLang: string, _: FormState, f: FormData): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const e = getDict(lang).salon.errors;
  const name = text(f, "client").slice(0, 60);
  const rawPhone = text(f, "phone");
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  const service = (await getAllServices(db)).find((s) => s.id === text(f, "service"));
  const day = text(f, "day");
  const start = parseTime(text(f, "start"));
  if (!name) return fail(f, e.name);
  if (rawPhone && !phone) return fail(f, e.phone);
  if (!service) return fail(f, e.service);
  if (!isIsoDate(day) || start === null || start + service.minutes > 1440) return fail(f, e.date);

  const { error } = await db.from("appointments").insert({
    source: "salon", status: "accepted", lang, day, start_min: start, end_min: start + service.minutes,
    service_id: service.id, service_name_it: service.name.it, service_name_fr: service.name.fr, service_image: service.image,
    price_cents: service.priceCents, client_name: name, client_phone: phone,
  });
  if (error) return fail(f, error.code === TAKEN ? e.taken : e.generic);
  redirect(href(lang, `/salone/agenda?giorno=${day}`));
}

export async function addBlock(rawLang: string, _: FormState, f: FormData): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const e = getDict(lang).salon.errors;
  const day = text(f, "day");
  const start = parseTime(text(f, "start"));
  const end = parseTime(text(f, "end"));
  if (!isIsoDate(day) || start === null || end === null) return fail(f, e.date);
  if (end <= start) return fail(f, e.range);
  const { error } = await db.from("appointments").insert({
    kind: "block", source: "salon", status: "accepted", day, start_min: start, end_min: end, note: text(f, "note").slice(0, 500) || null,
  });
  if (error) return fail(f, error.code === TAKEN ? e.taken : e.generic);
  redirect(href(lang, `/salone/agenda?giorno=${day}`));
}

/** Changements permis selon le statut actuel. */
const FROM: Partial<Record<Status, Status[]>> = {
  accepted: ["pending"],
  declined: ["pending", "proposed"],
  done: ["accepted"],
  cancelled: ["accepted"],
};
export async function setStatus(rawLang: string, id: string, next: Status, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const e = getDict(lang).salon.errors;
  const from = FROM[next];
  if (!from || !isUuid(id)) return { error: e.generic };
  const { data, error } = await db.from("appointments").update({ status: next }).eq("id", id).eq("kind", "appointment").in("status", from).select("id");
  if (error) return { error: error.code === TAKEN ? e.taken : e.generic };
  if (!data.length) return { error: e.generic };
  revalidatePath("/", "layout");
  return {};
}

/** Efface tout ce que le site garde sur une cliente : rendez-vous du même numéro, photos et avis. */
export async function eraseClient(rawLang: string, id: string, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const generic = { error: getDict(lang).salon.errors.generic };
  const entry = await getEntry(db, id);
  if (!entry || entry.kind !== "appointment") return generic;
  try {
    const query = db.from("appointments").select("id, photo_path").eq("kind", "appointment");
    const { data, error } = await (entry.phone ? query.eq("client_phone", entry.phone) : query.eq("id", id));
    if (error) throw new Error(error.message);
    await eraseAppointments(db, data);
  } catch (e) {
    console.error("Données non effacées :", e instanceof Error ? e.message : "erreur");
    return generic;
  }
  revalidatePath("/", "layout");
  redirect(href(lang, "/salone/agenda"));
}

export async function proposeTime(rawLang: string, id: string, day: string, start: number): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const e = getDict(lang).salon.errors;
  const entry = await getEntry(db, id);
  if (!entry || entry.kind !== "appointment" || !["pending", "proposed"].includes(entry.status)) return { error: e.generic };
  const minutes = entry.end - entry.start;
  const own = entry.proposed ?? { date: entry.date, start: entry.start };
  const a = await getAvailability({ ...own, end: own.start + minutes });
  if (typeof day !== "string" || !slotsForDay(a, day, minutes).some((s) => s.free && s.start === start)) return { error: e.taken };
  const { data, error } = await db.from("appointments").update({
    status: "proposed", proposed_day: day, proposed_start_min: start,
    hold_expires_at: new Date(Date.now() + bookingRules.pendingHoldHours * 3_600_000).toISOString(),
  }).eq("id", id).eq("status", entry.status).select("id");
  if (error || !data.length) return { error: error?.code === TAKEN ? e.taken : e.generic };
  revalidatePath("/", "layout");
  return {};
}

export async function removeBlock(rawLang: string, id: string, day: string, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const generic = getDict(lang).salon.errors.generic;
  if (!isUuid(id)) return { error: generic };
  const { error } = await db.from("appointments").delete().eq("id", id).eq("kind", "block");
  if (error) return { error: generic };
  redirect(href(lang, `/salone/agenda${isIsoDate(day) ? `?giorno=${day}` : ""}`));
}

const CATEGORY_IMAGE = { hair: "/demo/brun.jpg", nails: "/demo/ongles.jpg", face: "/demo/soin.jpg" } as const;

export async function saveService(rawLang: string, id: string | null, _: FormState, f: FormData): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const e = getDict(lang).salon.errors;
  const [name_it, name_fr, category] = [text(f, "name_it"), text(f, "name_fr"), text(f, "category")];
  const price_cents = parsePrice(text(f, "price"));
  const minutes = Number(text(f, "minutes"));
  if (!name_it || !name_fr || name_it.length > 80 || name_fr.length > 80) return fail(f, e.names);
  if (price_cents === null) return fail(f, e.price);
  if (!(category in CATEGORY_IMAGE) || !Number.isInteger(minutes) || minutes < 5 || minutes > 720) return fail(f, e.generic);

  const row = { name_it, name_fr, category, price_cents, minutes, visible: f.get("visible") === "on" };
  const { data, error } = id
    ? await db.from("services").update(row).eq("id", id).select("id")
    : await db.from("services").insert({ ...row, image: CATEGORY_IMAGE[category as keyof typeof CATEGORY_IMAGE] }).select("id");
  if (error || !data.length) return fail(f, e.generic);
  revalidatePath("/", "layout"); // met aussi à jour le site public
  redirect(href(lang, `/salone/prezzi?categoria=${category}`));
}

export async function removeService(rawLang: string, id: string, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const { error } = await db.from("services").delete().eq("id", id);
  if (error) return { error: getDict(lang).salon.errors.generic };
  revalidatePath("/", "layout");
  redirect(href(lang, "/salone/prezzi"));
}
