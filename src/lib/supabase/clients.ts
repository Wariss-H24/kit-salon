import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./env";

/**
 * Visiteuse anonyme : la base ne lui montre que les données publiques.
 * fresh = ne jamais réutiliser une réponse gardée en mémoire (disponibilités).
 */
export const publicClient = (fresh = false) =>
  createClient(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false },
    ...(fresh && { global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, cache: "no-store" }) } }),
  });

/** Personne connectée : la base vérifie elle-même ses droits. */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const c of list) store.set(c.name, c.value, c.options);
        } catch {
          // Interdit pendant l'affichage d'une page : src/proxy.ts s'en charge.
        }
      },
    },
  });
}
