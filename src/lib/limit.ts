import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { adminClient } from "./supabase/admin";

/** Limite par visiteur, à partir d'une empreinte : l'adresse IP n'est pas enregistrée. */
export async function allowed(action: string, max: number, seconds: number): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${action}:${createHmac("sha256", process.env.SUPABASE_SECRET_KEY!).update(ip).digest("hex")}`;
  const { data, error } = await adminClient().rpc("allow_request", { p_key: key, p_max: max, p_seconds: seconds });
  if (error) throw new Error(`Limite des envois : ${error.message}`);
  return data === true;
}
