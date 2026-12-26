/** Liens secrets gardés sur l'appareil de la cliente, sans compte. */
const KEY = "richieste";

export function readMine(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return []; // stockage bloqué par le navigateur
  }
}
export function rememberMine(token: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([token, ...readMine().filter((t) => t !== token)].slice(0, 20)));
  } catch { /* le lien reste utilisable */ }
}
export function forgetOne(token: string) {
  try { localStorage.setItem(KEY, JSON.stringify(readMine().filter((t) => t !== token))); } catch { /* rien à effacer */ }
}
export function forgetMine() {
  try { localStorage.removeItem(KEY); } catch { /* rien à effacer */ }
}
