"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DayPicker, TimePicker } from "@/components/slot-picker";
import { btn } from "@/components/ui";
import { getDict } from "@/i18n";
import { proposeTime } from "@/lib/salon-actions";
import type { Availability, Lang } from "@/lib/types";

/** « Autre heure » : seuls les créneaux libres et assez longs sont proposés. */
export function Propose({ lang, id, minutes, availability }: { lang: Lang; id: string; minutes: number; availability: Availability }) {
  const t = getDict(lang).salon;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [busy, run] = useTransition();
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={btn("outline")}>{t.propose}</button>;

  const send = () => run(async () => {
    if (!day || start === null) return;
    const result = await proposeTime(lang, id, day, start).catch(() => ({ error: t.errors.generic }));
    setError(result.error);
    if (result.error) setStart(null);
    else setOpen(false);
    router.refresh();
  });
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4">
      <b>{t.proposeTitle}</b>
      <div className="-mx-2"><DayPicker lang={lang} availability={availability} minutes={minutes} value={day} onChange={(d) => { setDay(d); setStart(null); }} /></div>
      <TimePicker lang={lang} availability={availability} minutes={minutes} day={day} value={start} onChange={setStart} columns="grid-cols-3 min-[380px]:grid-cols-4" />
      {error && <p role="alert" className="font-medium text-danger">{error}</p>}
      <button type="button" onClick={send} disabled={busy || start === null} className={`${btn()} disabled:opacity-45`}>{t.proposeSend}</button>
      <button type="button" onClick={() => setOpen(false)} className={btn("outline")}>{t.close}</button>
    </section>
  );
}
