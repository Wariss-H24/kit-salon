"use client";

import { useEffect, useRef, useState } from "react";
import { getDict } from "@/i18n";
import { PHOTO_TYPES, photoError } from "@/lib/photo";
import type { Lang } from "@/lib/types";
import { Icon } from "./ui";

export function PhotoInput({ lang, label }: { lang: Lang; label: string }) {
  const t = getDict(lang).book;
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  function pick(file: File | undefined) {
    const problem = file && photoError(file);
    if (!file || problem) {
      if (input.current) input.current.value = "";
      setPreview(null);
      setError(problem ? (problem === "type" ? t.errors.photoType : t.errors.photoSize) : null);
      return;
    }
    setError(null);
    setPreview({ url: URL.createObjectURL(file), name: file.name });
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <input ref={input} type="file" name="photo" accept={PHOTO_TYPES.join(",")} aria-label={label} tabIndex={-1} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {preview ? (
        <div className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local, pas encore envoyé */}
          <img src={preview.url} alt="" className="size-16 rounded-xl object-cover" />
          <span className="min-w-0 flex-1 truncate text-sm">{preview.name}</span>
          <button type="button" aria-label={t.removePhoto} onClick={() => pick(undefined)} className="flex size-11 items-center justify-center rounded-full border border-edge bg-white"><Icon name="close" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="flex h-16 items-center justify-center gap-2.5 rounded-[14px] border border-dashed border-[#b9adb2] bg-sand text-[15px] font-semibold hover:bg-blush">
          <Icon name="camera" size={22} />{t.addPhoto}
        </button>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
