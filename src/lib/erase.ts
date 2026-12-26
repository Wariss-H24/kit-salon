import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Efface pour de bon des rendez-vous, avec leurs photos d'inspiration et leurs avis.
 * Les fichiers partent d'abord : si l'un d'eux résiste, rien n'est oublié sans trace.
 */
export async function eraseAppointments(db: SupabaseClient, rows: { id: string; photo_path: string | null }[]): Promise<void> {
  if (!rows.length) return;
  const ids = rows.map((r) => r.id);
  const reviews = await db.from("reviews").select("photo_path").in("appointment_id", ids).overrideTypes<{ photo_path: string | null }[], { merge: false }>();
  if (reviews.error) throw new Error(reviews.error.message);
  const files = { inspirations: rows, reviews: reviews.data };
  for (const [bucket, list] of Object.entries(files)) {
    const paths = list.flatMap((r) => r.photo_path ?? []);
    if (!paths.length) continue;
    const { error } = await db.storage.from(bucket).remove(paths);
    if (error) throw new Error(`photos : ${error.message}`);
  }
  // Les avis d'abord : sinon ils resteraient, détachés du rendez-vous.
  for (const [table, column] of [["reviews", "appointment_id"], ["appointments", "id"]] as const) {
    const { error } = await db.from(table).delete().in(column, ids);
    if (error) throw new Error(error.message);
  }
}
