export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Taille acceptée sur le téléphone, avant réduction. */
export const PHOTO_MAX_BYTES = 20 * 1024 * 1024;
/** Taille acceptée par le serveur, après réduction. */
export const UPLOAD_MAX_BYTES = 4 * 1024 * 1024;

export function photoError(file: { type: string; size: number }): "type" | "size" | null {
  if (!PHOTO_TYPES.includes(file.type)) return "type";
  if (file.size > PHOTO_MAX_BYTES) return "size";
  return null;
}

/** Vrai type d'après le contenu : le nom et le type annoncés peuvent mentir. */
export function sniffPhoto(b: Uint8Array): { type: string; ext: string } | null {
  const at = (i: number, ...v: number[]) => v.every((x, k) => b[i + k] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return { type: "image/jpeg", ext: "jpg" };
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { type: "image/png", ext: "png" };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { type: "image/webp", ext: "webp" };
  return null;
}

/**
 * Navigateur : réduit la photo à 1600 px et la réécrit en JPEG.
 * L'envoi est plus rapide, et le lieu de prise de vue est effacé.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("photo"))), "image/jpeg", 0.85));
}

export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 60;

export function sniffVideo(b: Uint8Array): { type: string; ext: string } | null {
  const text = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (text(4, 8) === "ftyp") return text(8, 12) === "qt  " ? { type: "video/quicktime", ext: "mov" } : { type: "video/mp4", ext: "mp4" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { type: "video/webm", ext: "webm" };
  return null;
}

/** Navigateur : vérifie qu'une vidéo est lisible et courte, et en tire une image fixe. */
export async function videoPoster(file: File): Promise<Blob | "long" | null> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  const event = (name: string) => new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(name)), 15_000);
    video.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
    video.addEventListener("error", () => { clearTimeout(timer); reject(new Error("vidéo")); }, { once: true });
  });
  try {
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const ready = event("loadeddata");
    video.src = url;
    video.load();
    await ready;
    if (!video.videoWidth) return null;
    if (Number.isFinite(video.duration) && video.duration > VIDEO_MAX_SECONDS) return "long";
    const seeked = event("seeked");
    video.currentTime = Math.min(0.5, (Number.isFinite(video.duration) ? video.duration : 1) / 2);
    await seeked;
    const scale = Math.min(1, 1200 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  } catch {
    return null;
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
