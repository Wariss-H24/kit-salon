"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, startTransition } from "react";
import { btn, chip, Icon } from "@/components/ui";
import { getDict } from "@/i18n";
import { PHOTO_TYPES, photoError, shrinkPhoto, VIDEO_MAX_BYTES, VIDEO_TYPES, videoPoster } from "@/lib/photo";
import { prepareUpload, saveWork } from "@/lib/studio-actions";
import { useSafeAction } from "./use-safe-action";
import type { Category, Lang, Service } from "@/lib/types";

const categories: Category[] = ["hair", "nails", "face"];
export interface EditableWork { id: string; titleIt: string; titleFr: string; category: Category; serviceId: string | null; consent: boolean; preview: string }

async function upload(lang: Lang, file: Blob, type: string): Promise<string> {
  const target = await prepareUpload(lang, type);
  if (!target) throw new Error("préparation");
  const res = await fetch(target.url, { method: "PUT", headers: { "content-type": type }, body: file });
  if (!res.ok) throw new Error(`envoi ${res.status}`);
  return target.path;
}

export function WorkForm({ lang, services, work }: { lang: Lang; services: Service[]; work?: EditableWork }) {
  const dict = getDict(lang);
  const t = dict.salon.works;
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ file: File; url: string; video: boolean } | null>(null);
  const [category, setCategory] = useState<Category>(work?.category ?? "hair");
  const [service, setService] = useState(work?.serviceId ?? "");
  // Jamais cochée d'avance pour une nouvelle réalisation.
  const [consent, setConsent] = useState(work?.consent ?? false);
  const [problem, setProblem] = useState<string>();
  const [uploading, startUpload] = useTransition();
  const [state, save, saving] = useSafeAction(saveWork.bind(null, lang, work?.id ?? null));
  const busy = uploading || saving;
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);

  function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const video = VIDEO_TYPES.includes(file.type);
    const bad = video ? (file.size > VIDEO_MAX_BYTES ? t.errors.videoSize : undefined)
      : { type: t.errors.type, size: t.errors.photoSize, none: undefined }[photoError(file) ?? "none"];
    setProblem(bad);
    if (!bad) setPicked({ file, url: URL.createObjectURL(file), video });
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (!picked && !work) return setProblem(t.errors.file);
    setProblem(undefined);
    startUpload(async () => {
      try {
        if (picked?.video) {
          const poster = await videoPoster(picked.file);
          if (poster === "long") return setProblem(t.errors.videoLong);
          if (!poster) return setProblem(t.errors.type);
          data.set("media", await upload(lang, picked.file, picked.file.type));
          data.set("poster", await upload(lang, poster, "image/jpeg"));
        } else if (picked) {
          const photo = await shrinkPhoto(picked.file).catch(() => null);
          if (!photo) return setProblem(t.errors.type);
          data.set("media", await upload(lang, photo, "image/jpeg"));
        }
      } catch {
        return setProblem(dict.salon.errors.generic);
      }
      startTransition(() => save(data));
    });
  }

  const preview = picked?.url ?? work?.preview;
  const error = problem ?? state.error;
  const pickButton = "min-w-0 whitespace-nowrap";
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex h-[264px] items-center justify-center overflow-hidden rounded-[18px] bg-sand text-muted">
        {picked?.video ? <video src={picked.url} muted playsInline controls className="size-full object-contain" />
          // eslint-disable-next-line @next/next/no-img-element -- aperçu local ou photo privée
          : preview ? <img src={preview} alt="" className="size-full object-contain" /> : t.placeholder}
      </div>
      <input ref={camera} type="file" accept={PHOTO_TYPES.join(",")} capture="environment" aria-label={t.camera} tabIndex={-1} className="hidden" onChange={(e) => pick(e.currentTarget)} />
      <input ref={gallery} type="file" accept={[...PHOTO_TYPES, ...VIDEO_TYPES].join(",")} aria-label={t.gallery} tabIndex={-1} className="hidden" onChange={(e) => pick(e.currentTarget)} />
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => camera.current?.click()} className={`${btn("outline", true).replace(/px-\S+/, "px-2")} ${pickButton}`}><Icon name="camera" />{t.camera}</button>
        <button type="button" onClick={() => gallery.current?.click()} className={`${btn("outline", true).replace(/px-\S+/, "px-2")} ${pickButton}`}><Icon name="image" />{t.gallery}</button>
      </div>
      <label className="flex flex-col gap-2 text-sm font-semibold">{t.titleFr}<input name="title_fr" required maxLength={80} placeholder={lang === "fr" ? t.titleHint : undefined} defaultValue={work?.titleFr} className="input h-13 font-normal" /></label>
      <label className="flex flex-col gap-2 text-sm font-semibold">{t.titleIt}<input name="title_it" required maxLength={80} placeholder={lang === "it" ? t.titleHint : undefined} defaultValue={work?.titleIt} className="input h-13 font-normal" /></label>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">{dict.salon.category}</span>
        <input type="hidden" name="category" value={category} />
        <div role="group" aria-label={dict.salon.category} className="flex flex-wrap gap-2">
          {categories.map((c) => <button key={c} type="button" aria-pressed={c === category} onClick={() => { setCategory(c); setService(""); }} className={chip(c === category)}>{dict.categories[c]}</button>)}
        </div>
      </div>
      <label className="flex flex-col gap-2 text-sm font-semibold">
        {t.service}
        <select name="service" value={service} onChange={(e) => setService(e.target.value)} className="input h-13 font-normal">
          <option value="">{t.noService}</option>
          {services.filter((s) => s.category === category).map((s) => <option key={s.id} value={s.id}>{s.name[lang]}</option>)}
        </select>
      </label>
      <label className="flex min-h-11 items-start gap-3 text-[15px]">
        <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-[22px] shrink-0 accent-accent" />
        <span>{t.consent}<span className="block text-sm text-muted">{t.consentHelp}</span></span>
      </label>
      {error && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger">{error}</p>}
      <button disabled={busy} aria-busy={busy} className={`${btn(consent ? "primary" : "outline")} disabled:opacity-60`}>
        {busy ? t.uploading : !consent ? t.savePrivate : work ? dict.salon.save : t.add}
      </button>
    </form>
  );
}
