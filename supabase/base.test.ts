import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { beforeAll, describe, expect, it } from "vitest";

/** Rejoue le vrai script SQL dans une base PostgreSQL locale et jetable. */
let db: PGlite;
const admin = "11111111-1111-1111-1111-111111111111";
const stranger = "22222222-2222-2222-2222-222222222222";

/** Exécute une requête avec les droits d'un rôle, comme le fait Supabase. */
async function as(role: "anon" | "authenticated", sql: string, uid = "") {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}; select set_config('test.uid', '${uid}', true);`);
    return (await tx.query<Record<string, unknown>>(sql)).rows;
  });
}
const add = (v: { day?: string; start?: number; end?: number; status?: string; hold?: string; kind?: string }) =>
  db.query(
    `insert into public.appointments (kind, status, source, day, start_min, end_min, service_name_it, service_name_fr, client_name, client_phone, hold_expires_at)
     values ($1, $2, 'web', $3, $4, $5, 'x', 'x', 'Test', '+393331234567', now() + $6::interval) returning id, token`,
    [v.kind ?? "appointment", v.status ?? "pending", v.day ?? "2027-01-05", v.start ?? 600, v.end ?? 660, v.hold ?? "24 hours"],
  );

beforeAll(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema extensions; create schema auth; create schema storage;
    grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table storage.buckets (id text, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid, bucket_id text);
    -- Pire cas : Supabase donne par défaut tous les droits au public.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    set search_path = public, extensions;
    insert into auth.users values ('${admin}'), ('${stranger}');`);
  await db.exec(readFileSync("supabase/01-base.sql", "utf8"));
  await db.exec(`insert into public.salon_admins values ('${admin}');`);
}, 30_000);

describe("doubles réservations, refusées par la base", () => {
  it("refuse deux demandes sur le même créneau ou qui se chevauchent", async () => {
    await add({});
    await expect(add({})).rejects.toThrow(/no_double_booking/);
    await expect(add({ start: 630, end: 690 })).rejects.toThrow(/no_double_booking/);
    await expect(add({ kind: "block", status: "accepted", start: 540, end: 720 })).rejects.toThrow(/no_double_booking/);
    await add({ start: 660, end: 720 }); // se touchent : autorisé
  });
  it("une annulation ou un refus libère le créneau", async () => {
    const day = "2027-01-06";
    const { rows } = await add({ day });
    await db.query("update appointments set status = 'cancelled' where id = $1", [(rows[0] as { id: string }).id]);
    await add({ day });
  });
  it("une demande sans réponse libère le créneau à l'échéance, et ne peut plus écraser la suivante", async () => {
    const day = "2027-01-07";
    const { rows } = await add({ day, hold: "24 hours" });
    const id = (rows[0] as { id: string }).id;
    await db.exec("alter table appointments disable trigger set_held_slot");
    await db.query("update appointments set hold_expires_at = now() - interval '1 minute' where id = $1", [id]);
    await db.exec("alter table appointments enable trigger set_held_slot");
    expect(await as("anon", `select * from busy_slots('${day}', '${day}')`)).toEqual([]);
    await add({ day });
    await expect(db.query("update appointments set status = 'accepted' where id = $1", [id])).rejects.toThrow(/no_double_booking/);
  });
  it("une autre heure proposée retient la nouvelle place et libère l'ancienne", async () => {
    const day = "2027-01-08";
    const { rows } = await add({ day });
    await db.query("update appointments set status = 'proposed', proposed_day = day, proposed_start_min = 900 where id = $1", [(rows[0] as { id: string }).id]);
    await add({ day });
    await expect(add({ day, start: 930, end: 990 })).rejects.toThrow(/no_double_booking/);
  });
});

describe("accès", () => {
  it("le public ne lit ni n'écrit aucun rendez-vous", async () => {
    await expect(as("anon", "select client_name from appointments")).rejects.toThrow(/permission denied/);
    await expect(as("anon", "delete from appointments")).rejects.toThrow(/permission denied/);
    await expect(as("anon", "select * from salon_admins")).rejects.toThrow(/permission denied/);
    await expect(as("anon", "select appointment_id from reviews")).rejects.toThrow(/permission denied/);
    await expect(as("anon", "update services set price_cents = 0")).rejects.toThrow(/permission denied/);
  });
  it("le calendrier public ne contient que des heures", async () => {
    const rows = await as("anon", "select * from busy_slots('2027-01-05', '2027-01-05')");
    expect(rows.length).toBe(2);
    expect(Object.keys(rows[0]!)).toEqual(["day", "start_min", "end_min"]);
  });
  it("un compte connecté mais non autorisé ne voit rien", async () => {
    expect(await as("authenticated", "select * from appointments", stranger)).toEqual([]);
    await expect(as("authenticated", `insert into salon_admins values ('${stranger}')`, stranger)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", "insert into closures (from_day, to_day) values ('2027-01-01', '2027-01-01')", stranger)).rejects.toThrow(/row-level security/);
  });
  it("le salon voit tout", async () => {
    expect((await as("authenticated", "select * from appointments", admin)).length).toBeGreaterThan(3);
  });
  it("prestation masquée, réalisation sans accord et avis non validé restent invisibles", async () => {
    await db.exec(`
      insert into services (id, category, name_it, name_fr, minutes, price_cents, image, visible) values ('a','hair','a','a',60,1,'x',true), ('b','hair','b','b',60,1,'x',false);
      insert into reviews (display_name, service_name_it, service_name_fr, rating, comment) values ('T','x','x',5,'x');`);
    expect(await as("anon", "select id from services")).toEqual([{ id: "a" }]);
    expect(await as("anon", "select id from reviews")).toEqual([]);
    await expect(db.exec("insert into works (category, title_it, title_fr, media, published) values ('hair','a','a','x',true)")).rejects.toThrow(/works_consent/);
  });
});

describe("script de l'étape 4", () => {
  it("s'applique, et garde les photos non publiées hors du public", async () => {
    await db.exec(readFileSync("supabase/03-photos.sql", "utf8"));
    const { rows } = await db.query("select public from storage.buckets where id = 'works-private'");
    expect(rows).toEqual([{ public: false }]);
  });
});

describe("limite des envois", () => {
  it("bloque au-delà du maximum, par clé, et reste fermée au public", async () => {
    await db.exec(readFileSync("supabase/02-limites.sql", "utf8"));
    const hit = async (k: string) => (await db.query<{ r: boolean }>("select allow_request($1, 2, 3600) as r", [k])).rows[0]!.r;
    expect([await hit("a"), await hit("a"), await hit("a"), await hit("b")]).toEqual([true, true, false, true]);
    await expect(as("anon", "select allow_request('a', 9, 9)")).rejects.toThrow(/permission denied/);
    await expect(as("anon", "select * from rate_limits")).rejects.toThrow(/permission denied/);
  });
});
