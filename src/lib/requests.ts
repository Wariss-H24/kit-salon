import "server-only";
import { accessCode } from "./code";
import { adminClient } from "./supabase/admin";
import type { Appointment, Localized, Status } from "./types";

/** Demandes vues avec leur lien secret. Le nom et le numéro n'en sortent pas. */
export const isToken = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);

export interface RequestRow {
  id: string; token: string; status: Status; day: string; start_min: number; end_min: number;
  proposed_day: string | null; proposed_start_min: number | null; hold_expires_at: string | null;
  service_id: string | null; service_name_it: string; service_name_fr: string; service_image: string | null; price_cents: number | null;
  client_name: string;
  reviews: { id: string } | { id: string }[] | null;
}
const COLUMNS =
  "id, token, status, day, start_min, end_min, proposed_day, proposed_start_min, hold_expires_at, service_id, service_name_it, service_name_fr, service_image, price_cents, client_name, reviews(id)";

export async function findRequests(tokens: unknown[]): Promise<RequestRow[]> {
  const valid = tokens.filter(isToken).slice(0, 20);
  if (!valid.length) return [];
  const { data, error } = await adminClient().from("appointments").select(COLUMNS).eq("kind", "appointment").in("token", valid).order("day").order("start_min").overrideTypes<RequestRow[]>();
  if (error) throw new Error(`Base de données : ${error.message}`);
  return data;
}

export const serviceName = (r: RequestRow): Localized => ({ it: r.service_name_it, fr: r.service_name_fr });

export const toAppointment = (r: RequestRow): Appointment => ({
  token: r.token,
  code: accessCode(r.token),
  status: r.status,
  service: { id: r.service_id, name: serviceName(r), image: r.service_image ?? "/demo/brun.jpg", minutes: r.end_min - r.start_min, priceCents: r.price_cents ?? 0 },
  date: r.day,
  start: r.start_min,
  held: r.status === "accepted" || !r.hold_expires_at || new Date(r.hold_expires_at) > new Date(),
  reviewed: Array.isArray(r.reviews) ? r.reviews.length > 0 : r.reviews !== null,
  ...(r.status === "proposed" && r.proposed_day && r.proposed_start_min !== null && { proposed: { date: r.proposed_day, start: r.proposed_start_min } }),
});

export async function getAppointment(token: string): Promise<Appointment | null> {
  const [row] = await findRequests([token]);
  return row ? toAppointment(row) : null;
}

/** La place que la demande occupe déjà : elle ne doit pas se gêner elle-même. */
export function ownSlot(a: Appointment) {
  const at = a.proposed ?? { date: a.date, start: a.start };
  return { date: at.date, start: at.start, end: at.start + a.service.minutes };
}
