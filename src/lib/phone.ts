/** Renvoie le numéro au format international (+39333…) ou null s'il est invalide. */
export function normalizePhone(input: string): string | null {
  let v = input.replace(/[\s().\-/]/g, "");
  if (v.startsWith("00")) v = `+${v.slice(2)}`;
  // Mobile italien saisi sans indicatif
  if (/^3\d{8,9}$/.test(v)) v = `+39${v}`;
  return /^\+[1-9]\d{7,14}$/.test(v) ? v : null;
}

export const whatsappUrl = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
