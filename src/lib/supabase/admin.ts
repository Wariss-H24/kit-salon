import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * Accès complet, réservé au serveur : il contourne les règles de la base.
 * fresh = false seulement pour une page publique gardée en mémoire.
 * À n'utiliser qu'après avoir vérifié la saisie ou le lien secret.
 */
export function adminClient(fresh = true) {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Valeur manquante : SUPABASE_SECRET_KEY");
  return createClient(supabaseUrl(), key, {
    auth: { persistSession: false },
    ...(fresh && { global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, cache: "no-store" }) } }),
  });
}
