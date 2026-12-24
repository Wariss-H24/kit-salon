"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDict, href, isLang } from "@/i18n";
import { isDemoMedia } from "./data";
import { isIsoDate } from "./dates";
import { parseTime } from "./format";
import { PHOTO_TYPES, sniffPhoto, sniffVideo, VIDEO_TYPES } from "./photo";
import { getEntries, isUuid, requireAdmin, type Db } from "./salon";
import type { FormState } from "./salon-actions";
import type { Lang } from "./types";

/** Réalisations, avis, horaires et congés. */
const asLang = (v: unknown): Lang => (typeof v === "string" && isLang(v) ? v : "it");
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const refresh = () => revalidatePath("/", "layout"); // le site public suit aussitôt

// ------------------------------------------------------------ Réalisations

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm",
};
const FILE = /^[0-9a-f-]{36}\.(jpg|png|webp|mp4|mov|webm)$/;

/** Adresse d'envoi à usage unique : le fichier va droit dans l'espace privé, sans passer par le site. */
export async function prepareUpload(rawLang: string, type: string): Promise<{ path: string; url: string } | null> {
  const db = await requireAdmin(asLang(rawLang));
  const ext = [...PHOTO_TYPES, ...VIDEO_TYPES].includes(type) ? EXT[type] : undefined;
  if (!ext) return null;
  const path = `${randomUUID()}.${ext}`;
  const { data, error } = await db.storage.from("works-private").createSignedUploadUrl(path);
  if (error) console.error("Envoi de photo :", error.message);
  return data ? { path, url: data.signedUrl } : null;
}

/** Lit le début du fichier reçu : le type annoncé ne suffit pas. */
async function realType(db: Db, path: string): Promise<"image" | "video" | null> {
  const { data } = await db.storage.from("works-private").createSignedUrl(path, 60);
  if (!data) return null;
  const res = await fetch(data.signedUrl, { headers: { Range: "bytes=0-31" }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok || !res.body) return null;
  const reader = res.body.getReader();
  const { value } = await reader.read();
  // Sans « await » : Next garde une copie du flux, et attendre la fermeture bloquerait ici.
  void reader.cancel().catch(() => {});
  return !value ? null : sniffPhoto(value) ? "image" : sniffVideo(value) ? "video" : null;
}

const bucket = (published: boolean) => (published ? "works" : "works-private");
async function moveFiles(db: Db, paths: (string | null)[], published: boolean) {
  for (const p of paths) {
    if (!p || isDemoMedia(p)) continue;
    const { error } = await db.storage.from(bucket(!published)).move(p, p, { destinationBucket: bucket(published) });
    if (error) throw new Error(`déplacement : ${error.message}`);
  }
}
async function removeFiles(db: Db, paths: (string | null)[], published: boolean) {
  const own = paths.filter((p): p is string => !!p && !isDemoMedia(p));
  if (own.length) await db.storage.from(bucket(published)).remove(own);
}

export async function saveWork(rawLang: string, id: string | null, _: FormState, f: FormData): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const t = getDict(lang).salon;
  const category = text(f, "category");
  const row = { title_it: text(f, "title_it"), title_fr: text(f, "title_fr"), category, service_id: text(f, "service") || null };
  if (!row.title_it || !row.title_fr || row.title_it.length > 80 || row.title_fr.length > 80) return { error: t.errors.names };
  if (!["hair", "nails", "face"].includes(category)) return { error: t.errors.generic };
  const consent = f.get("consent") === "on";
  const [media, poster] = [text(f, "media"), text(f, "poster") || null];

  let old: { media: string; poster: string | null; published: boolean } | null = null;
  if (id) {
    if (!isUuid(id)) return { error: t.errors.generic };
    old = (await db.from("works").select("media, poster, published").eq("id", id).maybeSingle()).data;
    if (!old) return { error: t.errors.generic };
  }
  if (!media && !old) return { error: t.works.errors.file };

  try {
    let file: { media: string; poster: string | null; media_type: "image" | "video" } | null = null;
    if (media) {
      if (!FILE.test(media) || (poster && !FILE.test(poster))) return { error: t.errors.generic };
      const type = await realType(db, media);
      if (!type || (poster && (await realType(db, poster)) !== "image") || (type === "video" && !poster)) {
        await removeFiles(db, [media, poster], false);
        return { error: t.works.errors.type };
      }
      file = { media, poster, media_type: type };
    }
    // Sans accord, les fichiers quittent l'espace public avant tout le reste.
    if (file) {
      if (consent) await moveFiles(db, [file.media, file.poster], true);
    } else if (old && old.published !== consent) await moveFiles(db, [old.media, old.poster], consent);

    const values = { ...row, ...file, consent, published: consent };
    const { data, error } = id ? await db.from("works").update(values).eq("id", id).select("id") : await db.from("works").insert(values).select("id");
    if (error || !data.length) throw new Error(error?.message ?? "réalisation introuvable");
    if (file && old) await removeFiles(db, [old.media, old.poster], old.published);
  } catch (e) {
    console.error("Réalisation non enregistrée :", e instanceof Error ? e.message : "erreur");
    return { error: t.errors.generic };
  }
  refresh();
  redirect(href(lang, "/salone/foto"));
}

export async function removeWork(rawLang: string, id: string, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const generic = { error: getDict(lang).salon.errors.generic };
  if (!isUuid(id)) return generic;
  const { data, error } = await db.from("works").delete().eq("id", id).select("media, poster, published").maybeSingle();
  if (error || !data) return generic;
  await removeFiles(db, [data.media, data.poster], data.published);
  refresh();
  redirect(href(lang, "/salone/foto"));
}

// ------------------------------------------------------------ Avis

export async function setReviewStatus(rawLang: string, id: string, status: "visible" | "hidden", _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const generic = { error: getDict(lang).salon.errors.generic };
  if (!isUuid(id) || !["visible", "hidden"].includes(status)) return generic;
  const { error } = await db.from("reviews").update({ status }).eq("id", id);
  if (error) return generic;
  refresh();
  return {};
}

export async function replyReview(rawLang: string, id: string, _: FormState, f: FormData): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const generic = { error: getDict(lang).salon.errors.generic };
  const reply = text(f, "reply");
  if (!isUuid(id) || reply.length > 1000) return generic;
  const { error } = await db.from("reviews").update({ reply: reply || null }).eq("id", id);
  if (error) return generic;
  refresh();
  return {};
}

export async function removeReview(rawLang: string, id: string, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const generic = { error: getDict(lang).salon.errors.generic };
  if (!isUuid(id)) return generic;
  const { data, error } = await db.from("reviews").delete().eq("id", id).select("photo_path").maybeSingle();
  if (error || !data) return generic;
  if (data.photo_path) await db.storage.from("reviews").remove([data.photo_path]);
  refresh();
  return {};
}

// ------------------------------------------------------------ Horaires et congés

export type NoticeState = FormState & { notice?: string };

export async function saveHours(rawLang: string, _: NoticeState, f: FormData): Promise<NoticeState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const t = getDict(lang).salon;
  const rows = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    if (f.get(`open${weekday}`) !== "on") {
      rows.push({ weekday, opens: null, closes: null });
      continue;
    }
    const opens = parseTime(text(f, `from${weekday}`));
    const closes = parseTime(text(f, `to${weekday}`));
    if (opens === null || closes === null || opens >= closes) return { error: `${getDict(lang).days[weekday]} : ${t.hours.invalid}` };
    rows.push({ weekday, opens, closes });
  }
  const { error } = await db.from("opening_hours").upsert(rows);
  if (error) return { error: t.errors.generic };
  refresh();
  return { notice: t.hours.saved };
}

export async function addClosure(rawLang: string, _: NoticeState, f: FormData): Promise<NoticeState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  const t = getDict(lang).salon;
  const [from, to] = [text(f, "from"), text(f, "to")];
  if (!isIsoDate(from) || !isIsoDate(to) || to < from) return { error: t.hours.invalidDates };
  const { error } = await db.from("closures").insert({ from_day: from, to_day: to });
  if (error) return { error: t.errors.generic };
  refresh();
  const busy = (await getEntries(db, from, to)).filter((e) => e.kind === "appointment").length;
  return busy ? { notice: t.hours.busy(busy) } : {};
}

export async function removeClosure(rawLang: string, id: string, _: FormState): Promise<FormState> {
  const lang = asLang(rawLang);
  const db = await requireAdmin(lang);
  if (!isUuid(id) || (await db.from("closures").delete().eq("id", id)).error) return { error: getDict(lang).salon.errors.generic };
  refresh();
  return {};
}
