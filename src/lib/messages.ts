import { salon } from "@/config/salon";
import { getDict, href } from "@/i18n";
import { accessCode } from "./code";
import { formatTime } from "./dates";
import { formatLongDate } from "./format";
import { siteUrl } from "./site";
import type { Lang, Localized } from "./types";

/** Messages destinés à la cliente, dans la langue de sa demande. */
export type ClientEvent = "accepted" | "declined" | "proposed" | "cancelled" | "done" | "reminder" | "link";
export interface MessageData { lang: Lang; client: string; service: Localized; date: string; start: number; token: string }

export const trackingUrl = (lang: Lang, token: string) => siteUrl(href(lang, `/richiesta/${token}`));

export function clientMessage(event: ClientEvent, m: MessageData): string {
  const service = m.service[m.lang];
  const when = formatLongDate(getDict(m.lang), m.date).toLowerCase();
  const time = formatTime(m.start);
  const link = trackingUrl(m.lang, m.token);
  const code = accessCode(m.token);
  const review = siteUrl(href(m.lang, `/recensione/${m.token}`));
  const texts: Record<Lang, Record<ClientEvent, string>> = {
    it: {
      accepted: `Ciao ${m.client}! Il tuo appuntamento è confermato: ${service}, ${when} alle ${time}. Per spostarlo o annullarlo: ${link}`,
      declined: `Ciao ${m.client}, purtroppo non posso accettare la richiesta: ${service}, ${when} alle ${time}. Puoi scegliere un altro orario qui: ${siteUrl("/prenota")}`,
      proposed: `Ciao ${m.client}, per ${service} posso proporti ${when} alle ${time}. Per accettare o scegliere un altro orario: ${link}`,
      cancelled: `Ciao ${m.client}, devo annullare il tuo appuntamento: ${service}, ${when} alle ${time}. Mi dispiace. Puoi scegliere un altro orario qui: ${siteUrl("/prenota")}`,
      done: `Ciao ${m.client}, grazie per la tua visita! Se ti va, puoi lasciare una recensione qui: ${review}`,
      reminder: `Ciao ${m.client}, ti ricordo l’appuntamento di domani: ${service}, ${when} alle ${time}. Per spostarlo o annullarlo: ${link}`,
      link: `Ciao ${m.client}, ecco il link della tua richiesta: ${service}, ${when} alle ${time}. ${link} Il tuo codice: ${code}. Sono personali, non condividerli.`,
    },
    fr: {
      accepted: `Bonjour ${m.client} ! Votre rendez-vous est confirmé : ${service}, ${when} à ${time}. Pour le déplacer ou l’annuler : ${link}`,
      declined: `Bonjour ${m.client}, je ne peux malheureusement pas accepter la demande : ${service}, ${when} à ${time}. Vous pouvez choisir un autre créneau ici : ${siteUrl("/fr/prenota")}`,
      proposed: `Bonjour ${m.client}, pour ${service}, je peux vous proposer ${when} à ${time}. Pour accepter ou choisir une autre heure : ${link}`,
      cancelled: `Bonjour ${m.client}, je dois annuler votre rendez-vous : ${service}, ${when} à ${time}. J’en suis désolée. Vous pouvez choisir un autre créneau ici : ${siteUrl("/fr/prenota")}`,
      done: `Bonjour ${m.client}, merci de votre visite ! Si vous le souhaitez, vous pouvez laisser un avis ici : ${review}`,
      reminder: `Bonjour ${m.client}, je vous rappelle votre rendez-vous de demain : ${service}, ${when} à ${time}. Pour le déplacer ou l’annuler : ${link}`,
      link: `Bonjour ${m.client}, voici le lien de votre demande : ${service}, ${when} à ${time}. ${link} Votre code : ${code}. Ils sont personnels, ne les partagez pas.`,
    },
  };
  return `${texts[m.lang][event]}\n${salon.name}`;
}
