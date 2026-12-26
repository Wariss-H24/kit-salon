"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { getDict, href } from "@/i18n";
import { submitReview, type ReviewResult } from "@/lib/booking-actions";
import { formatLongDate } from "@/lib/format";
import { shrinkPhoto } from "@/lib/photo";
import type { Appointment, Lang } from "@/lib/types";
import { LangSwitch } from "./nav";
import { PhotoInput } from "./photo-input";
import { STAR } from "./stars";
import { btn, ButtonLink, Icon } from "./ui";

export function ReviewForm({ lang, appointment }: { lang: Lang; appointment: Appointment }) {
  const t = getDict(lang);
  const { service } = appointment;
  const [rating, setRating] = useState(0);
  const [errors, setErrors] = useState<{ rating?: string; comment?: string; form?: string }>({});
  const [sent, setSent] = useState(false);
  const [busy, startSending] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const comment = String(data.get("comment")).trim();
    const found = { ...(rating ? {} : { rating: t.review.missing }), ...(comment ? {} : { comment: t.review.missingComment }) };
    setErrors(found);
    if (Object.keys(found).length) return;
    startSending(async () => {
      let result: ReviewResult;
      try {
        const photo = data.get("photo");
        if (photo instanceof File && photo.size > 0) {
          const small = await shrinkPhoto(photo).catch(() => null);
          if (!small) return setErrors({ form: t.book.errors.photoType });
          data.set("photo", small, "photo.jpg");
        } else data.delete("photo");
        result = await submitReview(appointment.token, data);
      } catch {
        result = { ok: false, error: "generic" };
      }
      if (result.ok) setSent(true);
      else setErrors({ form: result.error === "unavailable" ? t.review.unavailable : t.book.errors[result.error] });
    });
  }

  if (sent) {
    return (
      <div className="wrap flex max-w-140 flex-1 flex-col justify-center gap-4 py-16 text-center" role="status">
        <h1 className="text-4xl">{t.review.thanks}</h1>
        <p className="text-muted">{t.review.moderation}</p>
        <ButtonLink href={href(lang, "/")} variant="dark">{t.notFound.home}</ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col md:mx-auto md:mt-10 md:w-140 md:flex-none md:rounded-3xl md:bg-white md:p-4 md:shadow-soft">
      <div data-top className="grid h-16 grid-cols-[44px_1fr_44px] items-center px-3 max-md:sticky max-md:top-0 max-md:z-20 max-md:bg-paper">
        <Link href={href(lang, `/richiesta/${appointment.token}`)} aria-label={t.back} className="flex size-11 items-center justify-center"><Icon name="left" size={24} /></Link>
        <h1 className="text-center text-xl">{t.review.title}</h1>
        <LangSwitch lang={lang} className="md:hidden" />
      </div>
      <div className="flex flex-1 flex-col gap-4.5 px-5 pt-2 pb-5">
        <div className="relative h-[170px] overflow-hidden rounded-[18px]"><Image src={service.image} alt="" fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover" /></div>
        <div className="text-center">
          <h2 className="text-[26px]">{service.name[lang]}</h2>
          <span className="text-[15px] text-muted">{formatLongDate(t, appointment.date)}</span>
        </div>
        <fieldset aria-describedby="e-rating">
          <legend className="sr-only">{t.review.rating}</legend>
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer rounded-full p-1.5 has-focus-visible:outline-3 has-focus-visible:outline-accent">
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={t.review.star(n)} />
                <svg viewBox="0 0 24 24" width="40" height="40" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" className={`text-accent ${n <= rating ? "fill-accent" : "fill-white"}`}><path d={STAR} /></svg>
              </label>
            ))}
          </div>
          <p id="e-rating" role="alert" className="text-center text-sm text-danger">{!rating && errors.rating}</p>
        </fieldset>
        <div className="flex flex-col gap-2">
          <label htmlFor="comment" className="text-sm font-semibold">{t.review.comment}</label>
          <textarea id="comment" onChange={() => setErrors((p) => ({ ...p, comment: undefined }))} name="comment" maxLength={1000} placeholder={t.review.placeholder} aria-invalid={!!errors.comment} aria-describedby="e-comment" className="input h-23 resize-none" />
          <p id="e-comment" role="alert" className="text-sm text-danger">{errors.comment}</p>
        </div>
        <PhotoInput lang={lang} label={t.review.photo} />
        <span className="text-sm text-muted">{t.review.moderation} {t.review.display}</span>
        {errors.form && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger">{errors.form}</p>}
      </div>
      <div className="sticky bottom-0 border-t border-line bg-paper px-5 pt-3.5 pb-[max(22px,env(safe-area-inset-bottom))] md:static md:border-0 md:bg-white">
        <button type="submit" disabled={busy} aria-busy={busy} className={`${btn()} w-full disabled:opacity-60`}>{busy ? t.review.sending : t.review.send}</button>
      </div>
    </form>
  );
}
