"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { getDict, href } from "@/i18n";
import { findByCode, type FindResult } from "@/lib/booking-actions";
import { rememberMine } from "@/lib/mine";
import { normalizePhone } from "@/lib/phone";
import type { Lang } from "@/lib/types";
import { btn, Field } from "./ui";

type Errors = { phone?: string; code?: string; form?: string };

/** Retrouve une demande depuis un autre téléphone, avec le numéro et le code. */
export function FindRequest({ lang }: { lang: Lang }) {
  const dict = getDict(lang);
  const t = dict.access;
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, run] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const [phone, code] = [String(data.get("phone")), String(data.get("code"))];
    const found: Errors = {
      ...(normalizePhone(phone) ? {} : { phone: dict.book.errors.phone }),
      ...(code.trim() ? {} : { code: t.errors.code }),
    };
    setErrors(found);
    const invalid = found.phone ? "phone" : found.code ? "code" : null;
    if (invalid) return form.current?.querySelector<HTMLInputElement>(`[name=${invalid}]`)?.focus();
    run(async () => {
      const result = await findByCode(phone, code).catch((): FindResult => ({ ok: false, error: "generic" }));
      if (!result.ok) return setErrors(result.error === "code" ? { code: t.errors.code } : { form: t.errors[result.error] });
      rememberMine(result.token);
      router.push(href(lang, `/richiesta/${result.token}`));
    });
  }

  return (
    <form ref={form} onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-5">
      <div><h2 className="text-[21px]">{t.findTitle}</h2><p className="mt-1 text-sm text-muted">{t.findText}</p></div>
      {errors.form && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger">{errors.form}</p>}
      <Field label={dict.book.phone} name="phone" type="tel" autoComplete="tel" placeholder="+39" maxLength={25} error={errors.phone} />
      <Field label={t.code} name="code" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX" maxLength={14} error={errors.code} />
      <button type="submit" disabled={busy} className={`${btn()} disabled:opacity-60`}>{busy ? t.searching : t.find}</button>
      <p className="text-sm text-muted">{t.lost}</p>
    </form>
  );
}
