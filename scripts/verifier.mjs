// `npm run verifier -- https://adresse-du-site` : contrôle le site en ligne et l'accès public à la base.
// Lecture seule : rien n'est créé ni modifié.
const site = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const { NEXT_PUBLIC_SUPABASE_URL: base, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
if (!base || !key) { console.error("Remplissez d'abord .env.local"); process.exit(1); }
let failures = 0;
const check = (label, ok) => { if (!ok) failures++; console.log(`${ok ? "OK   " : "ÉCHEC"} ${label}`); };
const get = (path) => fetch(site + path, { redirect: "manual" });

for (const path of ["/", "/fr", "/servizi", "/lavori", "/prenota", "/appuntamenti", "/privacy", "/fr/prenota"]) check(`page ${path}`, (await get(path)).status === 200);
for (const path of ["", "/agenda", "/foto", "/prezzi", "/recensioni", "/orari", "/nuovo"]) {
  const r = await get(`/salone${path}`);
  check(`salon fermé sans connexion : /salone${path}`, r.status === 307 && (r.headers.get("location") ?? "").includes("/salone/accesso"));
}
check("lien secret inventé refusé", (await get(`/richiesta/${"0".repeat(64)}`)).status === 404);

const home = await get("/");
for (const h of ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy"]) check(`protection ${h}`, home.headers.has(h));
const html = await home.text();
check("aucune clé secrète dans la page", !/sb_secret_|service_role/.test(html));

const api = (path, init) => fetch(`${base}/rest/v1/${path}`, { ...init, headers: { apikey: key, "Content-Type": "application/json", ...init?.headers } });
for (const [label, path] of [
  ["rendez-vous", "appointments?select=*&limit=1"], ["noms et numéros", "appointments?select=client_name,client_phone,note,photo_path&limit=1"],
  ["accès du salon", "salon_admins?select=*&limit=1"], ["limites d'envoi", "rate_limits?select=*&limit=1"], ["photo et lien des avis", "reviews?select=photo_path,appointment_id&limit=1"],
]) check(`base fermée au public : ${label}`, [401, 403].includes((await api(path)).status));
const hidden = await api("reviews?select=id&status=neq.visible&limit=1");
check("avis non validés invisibles", hidden.ok && (await hidden.json()).length === 0);
const works = await api("works?select=id&or=(published.is.false,consent.is.false)&limit=1");
check("photos sans accord invisibles", works.ok && (await works.json()).length === 0);
// Une écriture qui ne vise aucune ligne : seul le droit d'écrire est testé.
const write = await api("services?id=eq.aucune-prestation", { method: "PATCH", body: JSON.stringify({ price_cents: 1 }) });
check("base non modifiable par le public", [401, 403].includes(write.status));

console.log(failures ? `\n${failures} contrôle(s) en échec.` : "\nTout est bon.");
process.exitCode = failures ? 1 : 0;
