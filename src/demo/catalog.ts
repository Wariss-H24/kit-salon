/**
 * EXEMPLES de prix, durées, horaires, congés et photos. Le script
 * scripts/demo.mjs les copie dans la base, et sait les effacer.
 */
import type { Category, Closure, Service, WeekHours, Work } from "@/lib/types";

const img = (name: string) => `/demo/${name}.jpg`;
const service = (
  id: string, category: Category, it: string, fr: string, minutes: number, euros: number, image: string,
): Service => ({ id, category, name: { it, fr }, minutes, priceCents: euros * 100, image: img(image) });

export const demoServices: Service[] = [
  service("trecce", "hair", "Trecce", "Tresses", 180, 70, "tresses"),
  service("taglio-piega", "hair", "Taglio e piega", "Coupe et brushing", 60, 35, "brun"),
  service("colore", "hair", "Colore", "Coloration", 120, 55, "cuivre"),
  service("extension-tessitura", "hair", "Extension e tessitura", "Extensions et tissage", 150, 90, "miel"),
  service("trattamento-capelli", "hair", "Trattamento capelli", "Soin des cheveux", 45, 25, "prune"),
  service("manicure", "nails", "Manicure", "Manucure", 40, 20, "ongles"),
  service("semipermanente", "nails", "Smalto semipermanente", "Vernis semi-permanent", 60, 30, "ongles"),
  service("gel", "nails", "Ricostruzione in gel", "Pose de gel", 90, 45, "ongles"),
  service("pedicure", "nails", "Pedicure", "Pédicure", 50, 30, "ongles"),
  service("trattamento-viso", "face", "Trattamento viso", "Soin du visage", 60, 40, "soin"),
  service("sopracciglia", "face", "Sopracciglia", "Sourcils", 20, 10, "cils"),
  service("extension-ciglia", "face", "Extension ciglia", "Extensions de cils", 90, 50, "cils"),
  service("trucco", "face", "Trucco", "Maquillage", 60, 45, "maquillage"),
  service("trucco-sposa", "face", "Trucco sposa", "Maquillage mariée", 120, 120, "maquillage"),
];

const work = (id: string, serviceId: string, category: Category, it: string, fr: string, image: string): Work => ({
  id, serviceId, category, title: { it, fr }, image: img(image), video: null,
});

export const demoWorks: Work[] = [
  work("w1", "trecce", "hair", "Trecce", "Tresses", "tresses"),
  work("w2", "gel", "nails", "Ricostruzione in gel", "Pose de gel", "ongles"),
  work("w3", "colore", "hair", "Colore ramato", "Coloration cuivrée", "cuivre"),
  work("w4", "trucco", "face", "Trucco", "Maquillage", "maquillage"),
  work("w5", "extension-tessitura", "hair", "Extension miele", "Extensions miel", "miel"),
  work("w6", "trattamento-viso", "face", "Trattamento viso", "Soin du visage", "soin"),
  work("w7", "colore", "hair", "Colore prugna", "Coloration prune", "prune"),
  work("w8", "extension-ciglia", "face", "Extension ciglia", "Extensions de cils", "cils"),
];
/** Affichées sur l'accueil, dans cet ordre. */
export const demoFeatured = ["w3", "w2", "w5", "w6"];

const week = { start: 9 * 60, end: 19 * 60 };
export const demoHours: WeekHours = [null, week, week, week, week, { start: 9 * 60, end: 18 * 60 }, null];

export const demoClosures: Closure[] = [{ from: "2027-02-15", to: "2027-02-21" }];

