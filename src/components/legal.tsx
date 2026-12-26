import { bookingRules, salon } from "@/config/salon";
import { getDict } from "@/i18n";
import type { Lang } from "@/lib/types";
import { LangSwitch } from "./nav";
import { PageTitle, Todo } from "./ui";

type Section = { title: string; body: React.ReactNode[] };
export type LegalPage = "terms" | "privacy" | "legal";

/**
 * Seuls les faits du site sont écrits. Tout ce qui relève d'un choix du salon
 * ou du droit est signalé par <Todo> et doit être fourni par le salon.
 */
const content: Record<Lang, Record<LegalPage, Section[]>> = {
  it: {
    terms: [
      { title: "Richiesta e conferma", body: ["La richiesta inviata dal sito non è una conferma. L’appuntamento è confermato solo quando il salone lo accetta.", `Una richiesta in attesa riserva l’orario per ${bookingRules.pendingHoldHours} ore. È possibile prenotare fino a ${bookingRules.maxDaysAhead} giorni prima.`] },
      { title: "Prezzi e pagamento", body: ["I prezzi sono in euro. Il sito non richiede pagamenti online né acconti.", <Todo key="1">DA COMPLETARE: metodi di pagamento accettati in salone</Todo>] },
      { title: "Spostare o annullare", body: ["La cliente può spostare o annullare dalla pagina personale della richiesta.", <Todo key="1">DA COMPLETARE: preavviso richiesto, ritardi e assenze</Todo>] },
      { title: "Altre condizioni", body: [<Todo key="1">DA COMPLETARE: minorenni, allergie e test preliminari, reclami</Todo>] },
    ],
    privacy: [
      { title: "Titolare del trattamento", body: [<Todo key="1">DA COMPLETARE: nome completo, indirizzo ed e-mail del titolare</Todo>] },
      { title: "Dati raccolti", body: ["Per prenotare: nome, numero WhatsApp, servizio, giorno e ora. Facoltativi: una nota e una foto d’ispirazione.", "Per una recensione: voto, commento e foto facoltativa.", "Contro gli abusi, il sito conserva per un giorno al massimo un’impronta cifrata dell’indirizzo IP, mai l’indirizzo stesso.", "Il sito non usa tracciamento pubblicitario. I link alle tue richieste sono salvati solo sul tuo dispositivo; i cookie servono solo all’accesso del salone."] },
      { title: "A cosa servono", body: ["A gestire la richiesta, l’appuntamento e la recensione.", <Todo key="1">DA COMPLETARE: base giuridica di ogni trattamento</Todo>] },
      { title: "Chi può vederli", body: ["Il salone. I nomi, i numeri, le note e le foto d’ispirazione non sono mai pubblici.", "Fornitori tecnici: Vercel (hosting), Supabase (database e foto), Resend (e-mail al salone).", <Todo key="1">DA COMPLETARE: luogo di conservazione e trasferimenti fuori dall’Unione europea</Todo>] },
      { title: "Durata di conservazione", body: [<Todo key="1">DA COMPLETARE: durata per ogni tipo di dato</Todo>] },
      { title: "I tuoi diritti", body: ["Quando una richiesta è chiusa, puoi cancellarla tu stessa dalla sua pagina personale, con la foto e la recensione. Anche il salone può cancellare tutti i tuoi dati.", <Todo key="1">DA COMPLETARE: diritti, contatto per esercitarli e autorità di controllo</Todo>] },
    ],
    legal: [
      { title: "Titolare del sito", body: [`Nome del salone: ${salon.name}`, <Todo key="1">DA COMPLETARE: nome completo della titolare e forma giuridica</Todo>, <>Indirizzo: {salon.address ?? <Todo>DA COMPLETARE</Todo>}</>, <>Partita IVA: {salon.vat ?? <Todo>DA COMPLETARE</Todo>}</>, <>E-mail o PEC: <Todo>DA COMPLETARE</Todo></>] },
      { title: "Hosting", body: [<Todo key="1">DA COMPLETARE: nome e indirizzo del fornitore di hosting</Todo>] },
      { title: "Immagini", body: ["Le immagini attuali sono esempi creati al computer.", <Todo key="1">DA COMPLETARE: autore e diritti delle foto definitive</Todo>] },
    ],
  },
  fr: {
    terms: [
      { title: "Demande et confirmation", body: ["La demande envoyée depuis le site n’est pas une confirmation. Le rendez-vous est confirmé seulement quand le salon l’accepte.", `Une demande en attente retient le créneau pendant ${bookingRules.pendingHoldHours} heures. La réservation est possible jusqu’à ${bookingRules.maxDaysAhead} jours à l’avance.`] },
      { title: "Prix et paiement", body: ["Les prix sont en euros. Le site ne demande ni paiement en ligne ni acompte.", <Todo key="1">À COMPLÉTER : moyens de paiement acceptés au salon</Todo>] },
      { title: "Déplacer ou annuler", body: ["La cliente peut déplacer ou annuler depuis la page personnelle de sa demande.", <Todo key="1">À COMPLÉTER : délai de prévenance, retards et absences</Todo>] },
      { title: "Autres conditions", body: [<Todo key="1">À COMPLÉTER : mineures, allergies et tests préalables, réclamations</Todo>] },
    ],
    privacy: [
      { title: "Responsable du traitement", body: [<Todo key="1">À COMPLÉTER : nom complet, adresse et e-mail de la personne responsable</Todo>] },
      { title: "Données recueillies", body: ["Pour réserver : prénom, numéro WhatsApp, prestation, jour et heure. Facultatifs : une précision et une photo d’inspiration.", "Pour un avis : note, commentaire et photo facultative.", "Contre les abus, le site garde un jour au plus une empreinte chiffrée de l’adresse IP, jamais l’adresse elle-même.", "Le site n’utilise aucun suivi publicitaire. Les liens vers vos demandes sont gardés uniquement sur votre appareil ; les cookies servent seulement à la connexion du salon."] },
      { title: "À quoi elles servent", body: ["À gérer la demande, le rendez-vous et l’avis.", <Todo key="1">À COMPLÉTER : base juridique de chaque traitement</Todo>] },
      { title: "Qui peut les voir", body: ["Le salon. Les noms, numéros, précisions et photos d’inspiration ne sont jamais publics.", "Prestataires techniques : Vercel (hébergement), Supabase (base de données et photos), Resend (e-mail au salon).", <Todo key="1">À COMPLÉTER : lieu de conservation et transferts hors de l’Union européenne</Todo>] },
      { title: "Durée de conservation", body: [<Todo key="1">À COMPLÉTER : durée pour chaque type de donnée</Todo>] },
      { title: "Vos droits", body: ["Quand une demande est close, vous pouvez l’effacer vous-même depuis sa page personnelle, avec la photo et l’avis. Le salon peut aussi effacer toutes vos données.", <Todo key="1">À COMPLÉTER : droits, contact pour les exercer et autorité de contrôle</Todo>] },
    ],
    legal: [
      { title: "Éditrice du site", body: [`Nom du salon : ${salon.name}`, <Todo key="1">À COMPLÉTER : nom complet de la propriétaire et forme juridique</Todo>, <>Adresse : {salon.address ?? <Todo>À COMPLÉTER</Todo>}</>, <>Partita IVA : {salon.vat ?? <Todo>À COMPLÉTER</Todo>}</>, <>E-mail ou PEC : <Todo>À COMPLÉTER</Todo></>] },
      { title: "Hébergement", body: [<Todo key="1">À COMPLÉTER : nom et adresse de l’hébergeur</Todo>] },
      { title: "Images", body: ["Les images actuelles sont des exemples créés par ordinateur.", <Todo key="1">À COMPLÉTER : auteur et droits des photos définitives</Todo>] },
    ],
  },
};

export function Legal({ lang, page }: { lang: Lang; page: LegalPage }) {
  return (
    <div className="wrap">
      <PageTitle title={getDict(lang).footer[page]} action={<LangSwitch lang={lang} className="md:hidden" />} />
      <div className="mt-6 flex max-w-180 flex-col gap-7 md:mt-10">
        {content[lang][page].map((s) => (
          <section key={s.title} className="flex flex-col gap-2">
            <h2 className="text-[21px] md:text-[26px]">{s.title}</h2>
            {s.body.map((p, i) => <p key={i} className="leading-relaxed">{p}</p>)}
          </section>
        ))}
      </div>
    </div>
  );
}
