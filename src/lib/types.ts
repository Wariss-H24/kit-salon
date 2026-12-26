export type Lang = "it" | "fr";
export type Localized = Record<Lang, string>;
export type Category = "hair" | "nails" | "face";

export interface Service {
  id: string;
  category: Category;
  name: Localized;
  minutes: number;
  priceCents: number;
  image: string;
}

export interface Review {
  id: string;
  name: string;
  service: Localized;
  rating: number;
  comment: string;
  reply: string | null;
  photo: string | null;
}

export interface Work {
  id: string;
  serviceId: string | null;
  category: Category;
  title: Localized;
  /** Photo, ou image fixe d'une vidéo. */
  image: string;
  video: string | null;
}

/** Heures locales du salon, en minutes depuis minuit. */
export interface TimeRange {
  start: number;
  end: number;
}

/** Index 0 = lundi, 6 = dimanche. null = fermé. */
export type WeekHours = (TimeRange | null)[];

/** Dates au format AAAA-MM-JJ, bornes comprises. */
export interface Closure {
  from: string;
  to: string;
}

/** Période occupée, sans aucune donnée sur la cliente. */
export interface Busy extends TimeRange {
  date: string;
}

export interface Availability {
  today: string;
  nowMinutes: number;
  hours: WeekHours;
  closures: Closure[];
  busy: Busy[];
}

export type Status = "pending" | "accepted" | "declined" | "proposed" | "cancelled" | "done";

/** Ce que la cliente voit avec son lien secret. */
export interface Appointment {
  token: string;
  /** Code court à saisir avec le numéro sur un autre téléphone. */
  code: string;
  status: Status;
  /** Copie de la prestation au moment de la demande. */
  service: { id: string | null; name: Localized; image: string; minutes: number; priceCents: number };
  /** Faux quand une demande sans réponse ne retient plus le créneau. */
  held: boolean;
  /** Un avis a déjà été laissé. */
  reviewed: boolean;
  date: string;
  start: number;
  proposed?: { date: string; start: number };
}
