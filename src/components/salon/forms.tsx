"use client";

import { startTransition, useState, type FormEvent } from "react";
import { btn, chip } from "@/components/ui";
import { getDict } from "@/i18n";
import { formatDuration, formatPrice } from "@/lib/format";
import { addAppointment, addBlock, login, saveService, type FormState } from "@/lib/salon-actions";
import { useSafeAction } from "./use-safe-action";
import type { SalonService } from "@/lib/salon";
import type { Category, Lang, Service } from "@/lib/types";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

/** Envoie sans vider les champs, pour ne rien ressaisir après une erreur. */
function useForm(action: Action) {
  const [state, run, busy] = useSafeAction(action);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => run(data));
  };
  // « action » sert si JavaScript n'est pas encore chargé.
  return { state, busy, form: { action: run, onSubmit } };
}

const Alert = ({ children }: { children?: string }) =>
  children ? <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger">{children}</p> : null;

function Field({ label, name, ...input }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold">
      {label}
      <input name={name} className="input h-13 min-w-0 appearance-none font-normal" {...input} />
    </label>
  );
}

export function LoginForm({ lang }: { lang: Lang }) {
  const t = getDict(lang).salon.login;
  const { state, busy, form } = useForm(login.bind(null, lang));
  return (
    <form {...form} className="flex flex-col gap-5">
      <Alert>{state.error}</Alert>
      <Field label={t.email} name="email" type="email" autoComplete="username" required defaultValue={state.values?.email} />
      <Field label={t.password} name="password" type="password" autoComplete="current-password" required />
      <button disabled={busy} aria-busy={busy} className={`${btn()} disabled:opacity-60`}>{t.submit}</button>
    </form>
  );
}

export function AppointmentForm({ lang, services, day }: { lang: Lang; services: Service[]; day: string }) {
  const t = getDict(lang).salon;
  const { state, busy, form } = useForm(addAppointment.bind(null, lang));
  const v = state.values ?? {};
  return (
    <form {...form} className="flex flex-col gap-5">
      <p className="text-muted">{t.newText}</p>
      <Field label={t.client} name="client" placeholder={t.firstName} required maxLength={60} autoComplete="off" defaultValue={v.client} />
      <Field label={t.phone} name="phone" type="tel" placeholder="+39" maxLength={25} autoComplete="off" defaultValue={v.phone} />
      <label className="flex flex-col gap-2 text-sm font-semibold">
        {t.service}
        <select name="service" required defaultValue={v.service ?? ""} className="input h-13 font-normal">
          <option value="" disabled />
          {services.map((s) => <option key={s.id} value={s.id}>{`${s.name[lang]}, ${formatDuration(s.minutes)}, ${formatPrice(s.priceCents)}`}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label={t.date} name="day" type="date" required defaultValue={v.day ?? day} />
        <Field label={t.time} name="start" type="time" required defaultValue={v.start} />
      </div>
      <Alert>{state.error}</Alert>
      <button disabled={busy} aria-busy={busy} className={`${btn()} disabled:opacity-60`}>{t.save}</button>
    </form>
  );
}

export function BlockForm({ lang, day }: { lang: Lang; day: string }) {
  const t = getDict(lang).salon;
  const { state, busy, form } = useForm(addBlock.bind(null, lang));
  const v = state.values ?? {};
  return (
    <form {...form} className="flex flex-col gap-5">
      <p className="text-muted">{t.blockText}</p>
      <Field label={t.date} name="day" type="date" required defaultValue={v.day ?? day} />
      <div className="grid grid-cols-2 gap-2.5">
        <Field label={t.from} name="start" type="time" required defaultValue={v.start} />
        <Field label={t.to} name="end" type="time" required defaultValue={v.end} />
      </div>
      <Field label={t.reason} name="note" placeholder={t.reasonPlaceholder} maxLength={200} autoComplete="off" defaultValue={v.note} />
      <Alert>{state.error}</Alert>
      <button disabled={busy} aria-busy={busy} className={`${btn()} disabled:opacity-60`}>{t.block}</button>
    </form>
  );
}

const categories: Category[] = ["hair", "nails", "face"];
// 5 en 5 minutes jusqu'à 1 h, puis par quarts d'heure jusqu'à 8 h.
const durations = [...Array.from({ length: 12 }, (_, i) => (i + 1) * 5), ...Array.from({ length: 28 }, (_, i) => 75 + i * 15)];

export function ServiceForm({ lang, service, category: initial }: { lang: Lang; service?: SalonService; category: Category }) {
  const dict = getDict(lang);
  const t = dict.salon;
  const { state, busy, form } = useForm(saveService.bind(null, lang, service?.id ?? null));
  const [category, setCategory] = useState<Category>(service?.category ?? initial);
  const v = state.values;
  const minutes = service?.minutes ?? 60;
  const options = durations.includes(minutes) ? durations : [...durations, minutes].sort((a, b) => a - b);
  return (
    <form {...form} className="flex flex-col gap-5">
      <Field label={t.nameFr} name="name_fr" required maxLength={80} defaultValue={v?.name_fr ?? service?.name.fr} />
      <Field label={t.nameIt} name="name_it" required maxLength={80} defaultValue={v?.name_it ?? service?.name.it} />
      <div className="grid grid-cols-2 gap-2.5">
        <Field label={t.price} name="price" inputMode="decimal" required maxLength={8} defaultValue={v?.price ?? (service && formatPrice(service.priceCents).replace(" €", ""))} />
        <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold">
          {t.duration}
          <select name="minutes" defaultValue={v?.minutes ?? minutes} className="input h-13 font-normal">
            {options.map((m) => <option key={m} value={m}>{formatDuration(m)}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">{t.category}</span>
        <input type="hidden" name="category" value={category} />
        <div role="group" aria-label={t.category} className="flex flex-wrap gap-2">
          {categories.map((c) => <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)} className={chip(c === category)}>{dict.categories[c]}</button>)}
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-[15px]">
        <input type="checkbox" name="visible" defaultChecked={v ? v.visible === "on" : service?.visible ?? true} className="size-[22px] accent-accent" />
        {t.visible}
      </label>
      <Alert>{state.error}</Alert>
      <button disabled={busy} aria-busy={busy} className={`${btn()} disabled:opacity-60`}>{t.save}</button>
    </form>
  );
}

/** Bouton qui lance une action, avec confirmation si elle ne se défait pas. */
export function ActionButton({ action, label, variant = "primary", confirm }: {
  action: (state: FormState) => Promise<FormState>; label: string; variant?: Parameters<typeof btn>[0]; confirm?: string;
}) {
  const [state, run, busy] = useSafeAction(action);
  return (
    <form action={run} onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }} className="flex flex-col gap-2">
      <button disabled={busy} aria-busy={busy} className={`${btn(variant)} disabled:opacity-60`}>{label}</button>
      <Alert>{state.error}</Alert>
    </form>
  );
}

