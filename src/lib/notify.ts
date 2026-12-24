import "server-only";
import { salon } from "@/config/salon";
import { getDict, href } from "@/i18n";
import { formatTime } from "./dates";
import { formatLongDate } from "./format";
import { siteUrl } from "./messages";
import type { Localized } from "./types";

/**
 * PLUS TARD, API WhatsApp Business : écrire ici sendToClient(event, data), qui
 * envoie clientMessage(event, data) de messages.ts. À appeler dans setStatus et
 * proposeTime (salon-actions.ts), et chaque jour pour l'événement « reminder ».
 * D'ici là, le salon envoie lui-même le message depuis WhatsApp.
 */

export type SalonEvent = "new" | "moved" | "cancelled" | "accepted" | "review";
const titles = {
  fr: { new: "Nouvelle demande", moved: "Demande déplacée", cancelled: "Annulation par la cliente", accepted: "Proposition acceptée", review: "Nouvel avis à valider" },
  it: { new: "Nuova richiesta", moved: "Richiesta spostata", cancelled: "Annullamento della cliente", accepted: "Proposta accettata", review: "Nuova recensione da approvare" },
};
const open = { fr: "Voir dans l’espace du salon", it: "Apri nello spazio del salone" };

/** E-mail au salon. Un échec ne fait jamais perdre la demande, déjà enregistrée. */
export async function emailSalon(event: SalonEvent, a: { id: string; client: string; service: Localized; date: string; start: number }): Promise<void> {
  const { RESEND_API_KEY: key, SALON_EMAIL: to, EMAIL_FROM: from } = process.env;
  if (!key || !to) {
    console.warn("E-mail au salon non envoyé : RESEND_API_KEY ou SALON_EMAIL n'est pas rempli.");
    return;
  }
  const lang = salon.emailLang;
  const clean = (s: string) => s.replace(/[\r\n]+/g, " ");
  const when = `${formatLongDate(getDict(lang), a.date)}, ${formatTime(a.start)}`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      // Ni numéro, ni précision, ni photo dans l'e-mail : ils restent dans l'espace du salon.
      body: JSON.stringify({
        from: `${salon.name} <${from || "onboarding@resend.dev"}>`,
        to: [to],
        subject: `${titles[lang][event]} : ${clean(a.client)}, ${when}`,
        text: `${titles[lang][event]}\n\n${clean(a.client)}\n${a.service[lang]}\n${when}\n\n${open[lang]} : ${siteUrl(href(lang, event === "review" ? "/salone/recensioni" : `/salone/agenda/${a.id}`))}`,
      }),
    });
    if (!res.ok) console.error(`E-mail au salon refusé : code ${res.status}`);
  } catch (e) {
    console.error(`E-mail au salon impossible : ${e instanceof Error ? e.name : "erreur"}`);
  }
}
