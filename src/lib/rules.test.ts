import { describe, expect, it } from "vitest";
import { bookableDays, slotsForDay } from "./availability";
import { accessCode, readCode } from "./code";
import { addDays, daysInMonth, salonNow, weekday } from "./dates";
import { normalizePhone, whatsappUrl } from "./phone";
import { photoError, sniffPhoto, sniffVideo } from "./photo";
import type { Availability } from "./types";

const day = { start: 540, end: 1140 };
const base: Availability = {
  today: "2027-01-05", // mardi
  nowMinutes: 0,
  hours: [null, day, day, day, day, { start: 540, end: 1080 }, null],
  closures: [{ from: "2027-02-15", to: "2027-02-21" }],
  busy: [{ date: "2027-01-09", start: 780, end: 960 }],
};
const free = (a: Availability, d: string, m: number) =>
  slotsForDay(a, d, m).filter((s) => s.free).map((s) => s.start);

describe("créneaux", () => {
  it("la prestation finit au plus tard à la fermeture", () => {
    expect(Math.max(...free(base, "2027-01-06", 180))).toBe(960); // 16:00 -> 19:00
    expect(slotsForDay(base, "2027-01-06", 601)).toEqual([]);
  });
  it("refuse tout chevauchement mais accepte deux rendez-vous qui se touchent", () => {
    // Occupé 13:00-16:00, fermeture 18:00
    expect(free(base, "2027-01-09", 180)).toEqual([540, 570, 600]);
    expect(free(base, "2027-01-09", 60)).toContain(720);
    expect(free(base, "2027-01-09", 60)).not.toContain(750);
    expect(free(base, "2027-01-09", 60)).toContain(960);
  });
  it("aucun créneau un jour fermé ou pendant les congés", () => {
    expect(slotsForDay(base, "2027-01-10", 60)).toEqual([]);
    expect(slotsForDay(base, "2027-02-16", 60)).toEqual([]);
    expect(slotsForDay(base, "2027-02-23", 60)).not.toEqual([]);
  });
  it("ni passé, ni au-delà de 90 jours, ni date invalide", () => {
    expect(slotsForDay(base, "2027-01-02", 60)).toEqual([]);
    expect(Math.min(...free({ ...base, nowMinutes: 600 }, base.today, 60))).toBe(630);
    const limit = addDays(base.today, 90);
    expect(bookableDays(base, 60).every((d) => d <= limit)).toBe(true);
    expect(slotsForDay({ ...base, hours: Array(7).fill(day) }, limit, 60)).not.toEqual([]);
    expect(slotsForDay({ ...base, hours: Array(7).fill(day) }, addDays(limit, 1), 60)).toEqual([]);
    expect(slotsForDay(base, "2027-02-31", 60)).toEqual([]);
  });
});

describe("dates au salon", () => {
  it("utilise l'heure de Rome, été comme hiver", () => {
    expect(salonNow(new Date("2027-01-05T23:30:00Z"))).toEqual({ today: "2027-01-06", nowMinutes: 30 });
    expect(salonNow(new Date("2027-07-05T10:00:00Z")).nowMinutes).toBe(720);
  });
  it("calcule jours et mois", () => {
    expect(weekday("2027-01-09")).toBe(5);
    expect(daysInMonth("2028-02")).toHaveLength(29);
  });
});

describe("saisie", () => {
  it("numéros", () => {
    expect(normalizePhone("333 123 4567")).toBe("+393331234567");
    expect(normalizePhone("0033 6 12 34 56 78")).toBe("+33612345678");
    expect(normalizePhone("abc")).toBeNull();
    expect(normalizePhone("+39")).toBeNull();
    expect(whatsappUrl("+39 333 1", "Ciao è")).toBe("https://wa.me/393331?text=Ciao%20%C3%A8");
  });
  it("un faux JPEG est reconnu à son contenu", () => {
    expect(sniffPhoto(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(sniffPhoto(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
  });
  it("une vidéo est reconnue à son contenu", () => {
    const ascii = (s: string) => new TextEncoder().encode(s);
    expect(sniffVideo(ascii("\0\0\0 ftypisom"))?.ext).toBe("mp4");
    expect(sniffVideo(ascii("\0\0\0 ftypqt  "))?.ext).toBe("mov");
    expect(sniffVideo(ascii("<html></html>"))).toBeNull();
  });
  it("photos", () => {
    expect(photoError({ type: "application/pdf", size: 1 })).toBe("type");
    expect(photoError({ type: "image/png", size: 21e6 })).toBe("size");
    expect(photoError({ type: "image/png", size: 1e6 })).toBeNull();
  });
});

describe("code de réservation", () => {
  const token = "a".repeat(64);
  it("reste le même pour une demande et change d'une demande à l'autre", () => {
    expect(accessCode(token)).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(accessCode(token)).toBe(accessCode(token));
    expect(new Set(Array.from({ length: 500 }, (_, i) => accessCode(String(i)))).size).toBe(500);
  });
  it("se relit malgré les minuscules, les espaces ou un tiret oublié", () => {
    const code = accessCode(token);
    for (const v of [code, code.toLowerCase(), code.replace("-", ""), ` ${code.replace("-", " ")} `]) expect(readCode(v)).toBe(code);
    for (const v of ["", "K7M4", "K7M4-P2XR9", "K7M4-P2X!"]) expect(readCode(v)).toBeNull();
  });
});
