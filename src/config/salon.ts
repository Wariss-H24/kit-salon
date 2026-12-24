/**
 * LE SEUL FICHIER À MODIFIER pour changer les coordonnées du salon.
 * Laissez null tant que l'information n'est pas connue : le site affiche
 * alors un passage « à compléter ».
 */
export const salon: SalonConfig = {
  /** Le premier mot s'affiche en italique coloré dans le logo. */
  name: "Tinta Viva",
  /** Format international, exemple : "+39 333 123 4567" */
  whatsapp: null,
  /** Exemple : "Via Roma 1, 20100 Milano" */
  address: null,
  /** Nom du compte sans @ */
  instagram: null,
  /** Partita IVA */
  vat: null,
  /** Langue des e-mails reçus par le salon : "fr" ou "it" */
  emailLang: "fr",
};

interface SalonConfig {
  name: string;
  whatsapp: string | null;
  address: string | null;
  instagram: string | null;
  vat: string | null;
  emailLang: "fr" | "it";
}

/** Règles de réservation. */
export const bookingRules = {
  timeZone: "Europe/Rome",
  /** Réservation possible jusqu'à ce nombre de jours à l'avance. */
  maxDaysAhead: 90,
  /** Durée pendant laquelle une demande en attente retient le créneau. */
  pendingHoldHours: 24,
  /** Un départ possible toutes les 30 minutes. */
  slotStepMinutes: 30,
};
