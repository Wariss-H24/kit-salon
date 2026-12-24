// `npm run salon:autoriser -- adresse@exemple.it` : donne l'accès à l'espace du salon
// à un compte déjà créé dans Supabase > Authentication > Users.
import { createClient } from "@supabase/supabase-js";
const email = process.argv[2]?.toLowerCase();
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!email || !url || !key) { console.error("Usage : npm run salon:autoriser -- adresse@exemple.it"); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
if (error) throw error;
const user = data.users.find((u) => u.email?.toLowerCase() === email);
if (!user) { console.error("Aucun compte avec cette adresse. Créez-le d'abord dans Supabase."); process.exit(1); }
const res = await db.from("salon_admins").upsert({ user_id: user.id });
if (res.error) throw new Error(res.error.message);
console.log("Accès autorisé.");
