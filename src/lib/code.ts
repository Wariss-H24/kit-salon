import { createHash } from "node:crypto";

// Sans 0, 1, I ni O, faciles à confondre.
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/**
 * Code court d'une demande, exemple : « K7M4-P2XR ». Il est calculé à partir du lien secret :
 * rien de plus à enregistrer, et le code ne permet pas de retrouver le lien.
 */
export function accessCode(token: string): string {
  const s = [...createHash("sha256").update(`codice:${token}`).digest().subarray(0, 8)].map((b) => LETTERS[b % 32]).join("");
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Accepte minuscules, espaces et tiret oublié. Null si ce n'est pas un code. */
export function readCode(input: string): string | null {
  const s = input.toUpperCase().replace(/[\s\-–—]/g, "").replace(/[1I]/g, "L");
  return s.length === 8 && [...s].every((c) => LETTERS.includes(c)) ? `${s.slice(0, 4)}-${s.slice(4)}` : null;
}
