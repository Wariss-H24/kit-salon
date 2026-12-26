"use client";

import { startTransition, useState, type FormEvent } from "react";
import { btn } from "@/components/ui";
import { getDict } from "@/i18n";
import { formatTime } from "@/lib/dates";
import { addClosure, replyReview, saveHours, type NoticeState } from "@/lib/studio-actions";
import { useSafeAction } from "./use-safe-action";
import type { Lang, WeekHours } from "@/lib/types";

function useForm(action: (s: NoticeState, f: FormData) => Promise<NoticeState>) {
  const [state, run, busy] = useSafeAction(action);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => run(data));
  };
  return { state, busy, onSubmit };
}
const Message = ({ state }: { state: NoticeState }) => (
  <>
    {state.error && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger">{state.error}</p>}
    {state.notice && <p role="status" className="rounded-2xl bg-[#fdf0d9] px-4 py-3 font-medium text-[#754a00]">{state.notice}</p>}
  </>
);
const pad = (m: number) => formatTime(m).padStart(5, "0");

export function HoursForm({ lang, hours }: { lang: Lang; hours: WeekHours }) {
  const dict = getDict(lang);
  const t = dict.salon.hours;
  const [open, setOpen] = useState(hours.map(Boolean));
  const { state, busy, onSubmit } = useForm(saveHours.bind(null, lang));
  const time = "h-11 min-w-0 flex-1 rounded-xl border border-field bg-white px-2 text-center text-base [&::-webkit-calendar-picker-indicator]:hidden";
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <ul>
        {dict.days.map((name, i) => (
          <li key={name} className="flex min-h-[62px] items-center gap-2.5 border-b border-line py-2">
            <b className="w-[78px] shrink-0 text-[15px] capitalize">{name}</b>
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              {open[i] ? (
                <>
                  <input type="time" name={`from${i}`} required aria-label={`${name}, ${dict.salon.from}`} defaultValue={pad(hours[i]?.start ?? 540)} className={time} />
                  <input type="time" name={`to${i}`} required aria-label={`${name}, ${dict.salon.to}`} defaultValue={pad(hours[i]?.end ?? 1140)} className={time} />
                </>
              ) : <span className="text-muted">{t.closed}</span>}
            </span>
            <label className="relative flex h-11 shrink-0 cursor-pointer items-center">
              <input type="checkbox" role="switch" name={`open${i}`} checked={open[i]} onChange={(e) => setOpen(open.map((v, k) => (k === i ? e.target.checked : v)))} aria-label={`${name}, ${t.open}`} className="peer sr-only" />
              <span className="h-[30px] w-[50px] rounded-full bg-[#8f858a] transition-colors peer-checked:bg-accent peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
              <span className="absolute left-[3px] size-6 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
            </label>
          </li>
        ))}
      </ul>
      <Message state={state} />
      <button disabled={busy} aria-busy={busy} className={`${btn()} disabled:opacity-60`}>{dict.salon.save}</button>
    </form>
  );
}

export function ClosureForm({ lang, today }: { lang: Lang; today: string }) {
  const t = getDict(lang).salon.hours;
  const { state, busy, onSubmit } = useForm(addClosure.bind(null, lang));
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-2.5">
        {([["from", t.from], ["to", t.to]] as const).map(([name, label]) => (
          <label key={name} className="flex min-w-0 flex-col gap-2 text-sm font-semibold">{label}<input type="date" name={name} min={today} required className="input h-13 min-w-0 appearance-none px-3 font-normal" /></label>
        ))}
      </div>
      <Message state={state} />
      <button disabled={busy} aria-busy={busy} className={`${btn("outline")} disabled:opacity-60`}>{t.add}</button>
    </form>
  );
}

export function ReplyForm({ lang, id, reply }: { lang: Lang; id: string; reply: string | null }) {
  const t = getDict(lang).salon.reviews;
  const { state, busy, onSubmit } = useForm(replyReview.bind(null, lang, id));
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-2 text-sm font-semibold">{t.reply}<textarea name="reply" maxLength={1000} rows={2} defaultValue={reply ?? ""} placeholder={t.replyPlaceholder} className="input font-normal" /></label>
      <Message state={state} />
      <button disabled={busy} aria-busy={busy} className={`${btn("dark", true)} disabled:opacity-60`}>{t.send}</button>
    </form>
  );
}
