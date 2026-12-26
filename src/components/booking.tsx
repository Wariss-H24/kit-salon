"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { getDict, href } from "@/i18n";
import { slotsForDay } from "@/lib/availability";
import { submitBooking, type BookingResult } from "@/lib/booking-actions";
import { formatTime } from "@/lib/dates";
import { formatDuration, formatLongDate, formatPrice, formatShortDate } from "@/lib/format";
import { rememberMine } from "@/lib/mine";
import { normalizePhone } from "@/lib/phone";
import { shrinkPhoto } from "@/lib/photo";
import type { Availability, Lang, Service } from "@/lib/types";
import { LangSwitch } from "./nav";
import { PhotoInput } from "./photo-input";
import { DayPicker, TimePicker } from "./slot-picker";
import { btn, ButtonLink, Icon, StatusBadge } from "./ui";

const FIRST_SHOWN = ["trecce", "colore", "extension-tessitura", "gel", "trattamento-viso", "trucco"];
type Errors = { name?: string; phone?: string; slot?: string; form?: string };

/**
 * Téléphone : une étape par écran. Ordinateur : tout sur la même page.
 * Les choix sont gardés dans l'adresse, donc « retour » et l'actualisation fonctionnent.
 */
export function Booking({ lang, services, availability }: { lang: Lang; services: Service[]; availability: Availability }) {
  const t = getDict(lang);
  const params = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<string | null>(null);
  const [busy, startSending] = useTransition();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  // L'adresse peut être modifiée à la main : on ne garde que des valeurs réservables.
  const service = services.find((s) => s.id === params.get("servizio")) ?? null;
  const askedDay = params.get("giorno");
  const slots = service && askedDay ? slotsForDay(availability, askedDay, service.minutes) : [];
  const day = slots.some((s) => s.free) ? askedDay : null;
  const start = slots.find((s) => s.free && formatTime(s.start) === params.get("ora"))?.start ?? null;
  const step = !service || params.get("passo") === "servizio" ? "service" : params.get("passo") === "dati" && start !== null ? "info" : "when";

  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) window.scrollTo(0, 0);
  }, [step, sent]);

  function update(patch: Record<string, string | null>, push = false) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) if (v === null) next.delete(k); else next.set(k, v);
    window.history[push ? "pushState" : "replaceState"](null, "", `?${next}`);
  }

  /** Un message d’erreur disparaît dès que la cliente corrige le champ. */
  function clearError(e: FormEvent<HTMLFormElement>) {
    const { name } = e.target as HTMLInputElement;
    if (name === "name" || name === "phone") setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const found: Errors = {
      ...(String(data.get("name")).trim() ? {} : { name: t.book.errors.name }),
      ...(normalizePhone(String(data.get("phone"))) ? {} : { phone: t.book.errors.phone }),
      ...(service && day && start !== null ? {} : { slot: t.book.errors.slot }),
    };
    setErrors(found);
    const invalid = found.name ? "name" : found.phone ? "phone" : null;
    if (invalid) form.current?.querySelector<HTMLInputElement>(`[name=${invalid}]`)?.focus();
    if (Object.keys(found).length || !service || !day || start === null) return;

    data.set("service", service.id);
    data.set("day", day);
    data.set("start", String(start));
    startSending(async () => {
      let result: BookingResult;
      try {
        const photo = data.get("photo");
        if (photo instanceof File && photo.size > 0) {
          const small = await shrinkPhoto(photo).catch(() => null);
          if (!small) return setErrors({ form: t.book.errors.photoType });
          data.set("photo", small, "photo.jpg");
        } else data.delete("photo");
        result = await submitBooking(lang, data);
      } catch {
        result = { ok: false, error: "generic" };
      }
      if (result.ok) {
        rememberMine(result.token);
        return setSent(result.token);
      }
      if (result.error === "taken" || result.error === "slot") {
        // Retour au choix de l'heure, avec le calendrier à jour.
        update({ ora: null, passo: null });
        setErrors({ slot: t.book.errors[result.error] });
        return router.refresh();
      }
      const message = t.book.errors[result.error];
      setErrors(result.error === "name" || result.error === "phone" ? { [result.error]: message } : { form: message });
    });
  }

  if (sent && service && day && start !== null) {
    const rows = [[t.sent.service, service.name[lang]], [t.sent.date, formatLongDate(t, day)], [t.sent.time, formatTime(start)]];
    return (
      <div className="flex flex-1 flex-col md:mx-auto md:mt-13 md:w-140 md:overflow-hidden md:rounded-3xl md:bg-white md:shadow-soft">
        <div className="relative h-[240px] shrink-0"><Image src={service.image} alt="" fill sizes="(min-width: 768px) 560px, 100vw" className="object-cover" /></div>
        <div className="flex flex-1 flex-col gap-3.5 px-5 pt-7 pb-6 md:p-7" role="status">
          <svg viewBox="0 0 64 64" width="72" height="72" fill="none" aria-hidden="true" className="-mt-16 ml-auto text-white md:-mt-17">
            <circle className="ring origin-center fill-accent stroke-paper md:stroke-white" cx="32" cy="32" r="30" strokeWidth="4" />
            <path className="draw" d="M20 33l9 9 16-18" pathLength={1} stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <StatusBadge status="pending" label={t.status.pending} />
          <h1 className="text-4xl leading-[1.1]">{t.sent.title}</h1>
          <p className="text-muted">{t.sent.text}</p>
          <dl className="mt-1.5 border-t border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-3"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
          <p className="text-sm text-muted">{t.track.keepLink}</p>
          <ButtonLink href={href(lang, `/richiesta/${sent}`)} variant="dark" className="mt-auto">{t.sent.track}</ButtonLink>
        </div>
      </div>
    );
  }

  const visible = services.filter((s) => FIRST_SHOWN.includes(s.id) || s.id === service?.id);
  const when = day ? `${formatShortDate(t, day)}${start !== null ? `, ${formatTime(start)}` : ""}` : null;
  const on = (name: typeof step) => (step === name ? "step flex" : "hidden md:flex");
  const section = "flex-col gap-4.5 md:rounded-[28px] md:bg-white md:p-8 md:shadow-soft";
  const bar = "sticky bottom-0 mt-auto z-10 border-t border-line bg-paper/95 px-5 backdrop-blur-lg pt-3.5 pb-[max(22px,env(safe-area-inset-bottom))] md:hidden";
  const back = step === "info" ? () => update({ passo: null }) : step === "when" ? () => update({ passo: "servizio" }) : null;
  const backClass = "flex size-11 items-center justify-center";
  const stepNumber = { service: 1, when: 2, info: 3 }[step];
  const mobileTitle = { service: t.book.service, when: t.book.dateTime, info: t.book.info }[step];

  return (
    <form ref={form} onSubmit={submit} onInput={clearError} noValidate className="flex flex-1 flex-col md:block">
      <div data-top className="max-md:sticky max-md:top-0 max-md:z-20 max-md:bg-paper">
      <div className="grid h-16 grid-cols-[44px_1fr_44px] items-center px-3 md:wrap md:block md:h-auto md:pt-13 md:pb-7.5">
        <div className="md:hidden">
          {back
            ? <button type="button" onClick={back} aria-label={t.back} className={backClass}><Icon name="left" size={24} /></button>
            : <Link href={href(lang, "/servizi")} aria-label={t.back} className={backClass}><Icon name="left" size={24} /></Link>}
        </div>
        <h1 className="text-center text-xl md:text-left md:text-[clamp(56px,6.6vw,88px)] md:leading-none">
          <span className="md:hidden">{mobileTitle}</span><span className="hidden md:inline">{t.book.title}</span>
        </h1>
        <LangSwitch lang={lang} className="md:hidden" />
      </div>
      <div role="img" aria-label={t.book.step(stepNumber)} className="mx-5 grid pb-4 grid-cols-3 gap-1.5 md:hidden">
        {[1, 2, 3].map((n) => <span key={n} className="h-1 overflow-hidden rounded-full bg-line"><span className={`block h-full origin-left rounded-full bg-accent transition-transform duration-600 ${n <= stepNumber ? "" : "scale-x-0"}`} /></span>)}
      </div>
      </div>

      <div className="wrap flex flex-1 flex-col gap-6 pb-5 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-col gap-3.5 md:gap-6 lg:flex-1">
          {service && step !== "service" && (
            <div className="flex items-center gap-3.5 border-b border-line pt-2 pb-3.5 md:hidden">
              <Image src={service.image} alt="" width={56} height={56} className="size-14 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <b className="block">{service.name[lang]}{step === "info" && `, ${formatPrice(service.priceCents)}`}</b>
                <span className="text-sm text-muted">
                  {step === "info" && day && start !== null
                    ? `${formatLongDate(t, day)}, ${t.book.fromTo(formatTime(start), formatTime(start + service.minutes))}`
                    : `${formatDuration(service.minutes)}, ${formatPrice(service.priceCents)}`}
                </span>
              </div>
              {step === "when" && <button type="button" onClick={() => update({ passo: "servizio" }, true)} className="min-h-11 text-[15px] font-medium underline">{t.book.change}</button>}
            </div>
          )}

          <section className={`${on("service")} ${section}`}>
            <h2 className="hidden text-[26px] md:block">{t.book.service}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {services.map((s) => {
                const chosen = s.id === service?.id;
                return (
                  <button key={s.id} type="button" aria-pressed={chosen}
                    onClick={() => update({ servizio: s.id, passo: null }, step === "service" && window.matchMedia("(max-width: 767px)").matches)}
                    className={`pick items-center gap-3.5 rounded-[20px] border-[1.5px] p-2.5 pr-4 text-left active:scale-[0.98] ${chosen ? "border-accent bg-blush shadow-soft" : "border-line bg-white hover:border-accent"} ${showAll || visible.includes(s) ? "flex" : "flex md:hidden"}`}>
                    <Image src={s.image} alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl object-cover" />
                    <span className="min-w-0 flex-1"><b className="block">{s.name[lang]}</b><span className="text-sm text-muted">{formatDuration(s.minutes)}</span></span>
                    <b className="whitespace-nowrap">{formatPrice(s.priceCents)}</b>
                  </button>
                );
              })}
            </div>
            {!showAll && visible.length < services.length && (
              <button type="button" onClick={() => setShowAll(true)} className="hidden min-h-11 self-start font-semibold text-accent underline md:block">{t.book.allServices}</button>
            )}
          </section>

          {step === "when" && errors.slot && start === null && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger md:hidden">{errors.slot}</p>}
          <div className={`${on("when")} flex-col gap-4 md:flex-row md:gap-6`}>
            <section className={`flex ${section} md:flex-[1.4]`}>
              <DayPicker key={service?.id} lang={lang} availability={availability} minutes={service?.minutes ?? null} value={day} onChange={(d) => { setErrors({}); update({ giorno: d, ora: null }); }} />
            </section>
            <section className={`flex ${section} md:flex-1`}>
              <TimePicker lang={lang} availability={availability} minutes={service?.minutes ?? null} day={day} value={start}
                onChange={(m) => update({ ora: formatTime(m) })} columns="grid-cols-4 md:grid-cols-2" />
            </section>
          </div>

          <section className={`${on("info")} ${section}`}>
            <h2 className="hidden text-[26px] md:block">{t.book.info}</h2>
            <div className="grid gap-4.5 md:grid-cols-2">
              <Field label={t.book.name} name="name" autoComplete="given-name" maxLength={60} error={errors.name} />
              <Field label={t.book.phone} name="phone" type="tel" autoComplete="tel" placeholder="+39" maxLength={25} error={errors.phone} />
            </div>
            <label className="flex flex-col gap-2 text-sm font-semibold">
              {t.book.note}
              <textarea name="note" maxLength={500} placeholder={t.book.notePlaceholder} className="input h-23 resize-none font-normal" />
            </label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <PhotoInput lang={lang} label={t.book.photo} />
            <p className="text-sm text-muted">{t.book.privacy} <Link href={href(lang, "/privacy")} className="underline">{t.book.privacyLink}</Link>.</p>
          </section>
        </div>

        <aside className="hidden on-dark overflow-hidden rounded-[28px] bg-wine text-white shadow-lift md:block lg:sticky lg:top-24 lg:w-88 lg:shrink-0">
          {service && <div key={service.id} className="unveil relative h-[230px] overflow-hidden"><Image src={service.image} alt="" fill sizes="(min-width: 1024px) 320px, 100vw" className="object-cover" /></div>}
          <div className="flex flex-col gap-3.5 px-7 pt-6.5 pb-7">
            <h2 className="text-3xl leading-[1.15]">{service?.name[lang] ?? t.book.pickService}</h2>
            <dl className="flex flex-col gap-3.5 border-t border-white/20 pt-3.5">
              {[[t.book.duration, service && formatDuration(service.minutes)], [t.book.when, when], [t.book.price, service && formatPrice(service.priceCents)]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><dt className="text-[#e9cdc9]">{k}</dt><dd className="font-semibold">{v ?? t.book.choose}</dd></div>
              ))}
            </dl>
            <button type="submit" disabled={busy} aria-busy={busy} className={`${btn("light")} mt-2 disabled:opacity-60`}>{busy ? t.book.sending : t.book.send}</button>
            {(errors.form ?? (start === null ? errors.slot : undefined)) && <p role="alert" className="text-sm text-peach">{errors.form ?? errors.slot}</p>}
            <span className="text-sm text-[#e9cdc9]">{t.book.answer}</span>
          </div>
        </aside>
      </div>

      {step === "when" && service && (
        <div className={`${bar} flex items-center gap-4`}>
          <div className="min-w-0 flex-1 leading-[1.3]" aria-live="polite">
            <b className="block">{when ?? t.book.choose}</b>
            <span className="text-sm text-muted">{service.name[lang]}, {formatPrice(service.priceCents)}</span>
          </div>
          <button type="button" disabled={start === null} onClick={() => update({ passo: "dati" }, true)} className={`${btn()} w-[150px] shrink-0 disabled:opacity-45`}>{t.book.continue}<Icon name="arrow" className="go" /></button>
        </div>
      )}
      {step === "info" && (
        <div className={bar}>
          {errors.form && <p role="alert" className="mb-2.5 text-sm text-danger">{errors.form}</p>}
          <button type="submit" disabled={busy} aria-busy={busy} className={`${btn()} w-full disabled:opacity-60`}>{busy ? t.book.sending : t.book.send}</button>
        </div>
      )}
    </form>
  );
}

function Field({ label, name, error, ...input }: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`f-${name}`} className="text-sm font-semibold">{label}</label>
      <input id={`f-${name}`} name={name} required aria-invalid={!!error} aria-describedby={error ? `e-${name}` : undefined} className="input h-13" {...input} />
      {error && <p id={`e-${name}`} role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
