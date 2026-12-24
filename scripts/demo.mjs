// Exemples : `npm run demo:installer` les ajoute, `npm run demo:effacer` les supprime.
// Les données que vous avez saisies vous-même ne sont jamais effacées.
import { createClient } from "@supabase/supabase-js";
import { demoClosures, demoFeatured, demoHours, demoServices, demoWorks } from "../src/demo/catalog.ts";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) throw new Error("Remplissez d'abord .env.local");
const db = createClient(url, key, { auth: { persistSession: false } });
const run = async (label, query) => {
  const { data, error } = await query;
  if (error) { console.error(`Échec (${label}) : ${error.message}`); process.exit(1); }
  return data;
};
const clear = async () => {
  for (const table of ["appointments", "works", "services", "closures"]) await run(table, db.from(table).delete().eq("is_demo", true));
};

if (process.argv[2] === "effacer") {
  await clear();
  console.log("Exemples effacés. Les horaires sont conservés : modifiez-les dans l'espace du salon.");
} else {
  const hours = await run("horaires", db.from("opening_hours").select("weekday, opens"));
  await clear();
  await run("prestations", db.from("services").insert(demoServices.map((s, i) => ({
    id: s.id, category: s.category, name_it: s.name.it, name_fr: s.name.fr, minutes: s.minutes, price_cents: s.priceCents, image: s.image, position: (i + 1) * 10, is_demo: true,
  }))));
  // Images créées par ordinateur : aucune cliente n'est concernée, d'où consent = true.
  await run("réalisations", db.from("works").insert(demoWorks.map((w, i) => ({
    service_id: w.serviceId, category: w.category, title_it: w.title.it, title_fr: w.title.fr, media: w.image, consent: true, published: true, featured: demoFeatured.includes(w.id), position: (i + 1) * 10, is_demo: true,
  }))));
  await run("congés", db.from("closures").insert(demoClosures.map((c) => ({ from_day: c.from, to_day: c.to, is_demo: true }))));
  if (hours.every((h) => h.opens === null))
    await run("horaires", db.from("opening_hours").upsert(demoHours.map((h, i) => ({ weekday: i, opens: h?.start ?? null, closes: h?.end ?? null }))));

  // Rendez-vous fictifs, sans numéro de téléphone.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
  const open = (n) => { const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n);
    while (!demoHours[(d.getUTCDay() + 6) % 7]) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  const rdv = (day, hour, serviceId, client, status = "accepted", note = null) => {
    const s = demoServices.find((x) => x.id === serviceId);
    return { kind: "appointment", source: "salon", status, day, start_min: hour * 60, end_min: hour * 60 + s.minutes, service_id: s.id, service_name_it: s.name.it, service_name_fr: s.name.fr, service_image: s.image, price_cents: s.priceCents, client_name: client, note, is_demo: true };
  };
  await run("rendez-vous", db.from("appointments").insert([
    rdv(open(0), 9, "colore", "Elena"), rdv(open(0), 13, "trattamento-capelli", "Awa"), rdv(open(0), 16, "manicure", "Marta"),
    rdv(open(4), 14, "trattamento-viso", "Marta"),
    rdv(open(4), 10, "trecce", "Sofia", "pending", "Longueur milieu du dos, avec quelques mèches cuivrées."),
    rdv(open(6), 14, "gel", "Giulia", "pending"),
    { ...rdv(open(4), 16, "manicure", null), kind: "block", end_min: 17 * 60 + 30, service_id: null, service_name_it: null, service_name_fr: null, service_image: null, price_cents: null, note: "Temps personnel" },
  ]));
  console.log("Exemples installés.");
}
