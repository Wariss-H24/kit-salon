"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { salon } from "@/config/salon";
import { getDict, href } from "@/i18n";
import { acceptProposal, cancelRequest, eraseRequest, moveRequest, type ChangeResult } from "@/lib/booking-actions";
import { formatTime } from "@/lib/dates";
import { formatDuration, formatLongDate, formatPrice } from "@/lib/format";
import { forgetOne, rememberMine } from "@/lib/mine";
import { whatsappUrl } from "@/lib/phone";
import type { Appointment, Availability, Lang } from "@/lib/types";
import { DayPicker, TimePicker } from "./slot-picker";
import { btn, ButtonLink, Icon, StatusBadge } from "./ui";

type Panel = "move" | "cancel" | null;

export function Tracking({ lang, appointment: a, availability, initialPanel }: {
  lang: Lang; appointment: Appointment; availability: Availability; initialPanel: Panel;
}) {
  const t = getDict(lang);
  const router = useRouter();
  const { service } = a;
  const { today, nowMinutes } = availability;
  const past = a.date < today || (a.date === today && a.start <= nowMinutes);
  const active = a.status === "pending" || a.status === "proposed" || (a.status === "accepted" && !past);
  const [panel, setPanel] = useState<Panel>(active ? initialPanel : null);
  const [day, setDay] = useState<string | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [busy, run] = useTransition();
  useEffect(() => rememberMine(a.token), [a.token]);

  const send = (action: () => Promise<ChangeResult>) => run(async () => {
    const result = await action().catch((): ChangeResult => ({ ok: false, error: "generic" }));
    if (result.ok) {
      setPanel(null);
      setError(undefined);
    } else {
      setError(result.error === "changed" ? t.track.changed : t.book.errors[result.error]);
      setStart(null);
    }
    router.refresh();
  });
  const erase = () => run(async () => {
    if (!window.confirm(t.track.eraseConfirm)) return;
    const result = await eraseRequest(a.token).catch((): ChangeResult => ({ ok: false, error: "generic" }));
    if (!result.ok) return setError(result.error === "changed" ? t.track.changed : t.book.errors[result.error]);
    forgetOne(a.token);
    router.replace(href(lang, "/appuntamenti"));
  });
  const at = (date: string, minutes: number) => `${formatLongDate(t, date)}, ${formatTime(minutes)}`;
  const rows = [
    [t.sent.service, service.name[lang]],
    [t.sent.date, formatLongDate(t, a.date)],
    [t.sent.time, t.book.fromTo(formatTime(a.start), formatTime(a.start + service.minutes))],
    [t.book.duration, formatDuration(service.minutes)],
    [t.book.price, formatPrice(service.priceCents)],
  ];

  return (
    <div className="mt-4 flex max-w-140 flex-col gap-4">
      <article className="flex flex-col gap-3.5 rounded-3xl border border-line bg-white p-5" aria-busy={busy}>
        <div className="flex items-center gap-3.5" aria-live="polite">
          <Image src={service.image} alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl object-cover" />
          <h2 className="min-w-0 flex-1 text-[21px] leading-tight">{service.name[lang]}</h2>
          <StatusBadge status={a.status} label={t.status[a.status]} />
        </div>
        <p className="text-muted">{a.status === "pending" && !a.held ? t.track.text.expired : t.track.text[a.status]}</p>
        {error && <p role="alert" className="rounded-2xl bg-blush px-4 py-3 font-medium text-danger">{error}</p>}
        {a.proposed && (
          <div className="flex flex-col gap-3 rounded-2xl bg-blush p-4">
            <b className="text-lg">{at(a.proposed.date, a.proposed.start)}</b>
            <button type="button" disabled={busy} aria-busy={busy} className={`${btn()} disabled:opacity-60`} onClick={() => { const p = a.proposed!; send(() => acceptProposal(a.token, p.date, p.start)); }}>{t.track.acceptProposal}</button>
          </div>
        )}
        <dl className="border-t border-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line py-3"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
          ))}
        </dl>

        {active && !panel && (
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" className={btn("outline", true)} onClick={() => setPanel("move")}>{t.mine.move}</button>
            <button type="button" className={btn("danger", true)} onClick={() => setPanel("cancel")}>{t.mine.cancel}</button>
          </div>
        )}
        {active && panel === "cancel" && (
          <div className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
            <b>{t.track.cancelTitle}</b>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" disabled={busy} aria-busy={busy} className={`${btn("danger", true)} disabled:opacity-60`} onClick={() => send(() => cancelRequest(a.token))}>{t.track.cancelConfirm}</button>
              <button type="button" className={btn("outline", true)} onClick={() => setPanel(null)}>{t.track.cancelStop}</button>
            </div>
          </div>
        )}
        {active && panel === "move" && (
          <div className="flex flex-col gap-4 pt-1">
            <div><b>{t.track.moveTitle}</b><p className="text-sm text-muted">{t.track.moveText}</p></div>
            <div className="-mx-2"><DayPicker lang={lang} availability={availability} minutes={service.minutes} value={day} onChange={(d) => { setDay(d); setStart(null); }} /></div>
            <TimePicker lang={lang} availability={availability} minutes={service.minutes} day={day} value={start} onChange={setStart} columns="grid-cols-3 min-[380px]:grid-cols-4" />
            <button type="button" disabled={busy || !day || start === null} className={`${btn()} disabled:opacity-45`}
              onClick={() => day && start !== null && send(() => moveRequest(a.token, day, start))}>{t.track.moveConfirm}</button>
            <button type="button" className={btn("outline")} onClick={() => setPanel(null)}>{t.track.moveStop}</button>
          </div>
        )}

        {a.status === "done" && !a.reviewed && <ButtonLink href={href(lang, `/recensione/${a.token}`)}>{t.mine.review}</ButtonLink>}
        {!active && a.status !== "accepted" && <ButtonLink href={href(lang, service.id ? `/prenota?servizio=${service.id}` : "/prenota")} variant="outline">{t.track.rebook}</ButtonLink>}
        {salon.whatsapp && (
          <a href={whatsappUrl(salon.whatsapp, t.track.whatsappText(service.name[lang], at(a.date, a.start)))} target="_blank" rel="noreferrer" className={btn("sand")}>
            <Icon name="message" />{t.track.whatsapp}
          </a>
        )}
      </article>
      <p className="text-sm text-muted">{t.track.keepLink}</p>
      <button type="button" className={btn("outline", true)}
        onClick={() => navigator.clipboard?.writeText(window.location.href.split("?")[0]!).then(() => setCopied(true), () => {})}>
        <span role="status">{copied ? t.track.copied : t.track.copy}</span>
      </button>
      {!active && (
        <div className="mt-2 flex flex-col gap-2.5 border-t border-line pt-4">
          <p className="text-sm text-muted">{t.track.eraseHelp}</p>
          <button type="button" disabled={busy} aria-busy={busy} onClick={erase} className={`${btn("danger", true)} disabled:opacity-60`}>{t.track.erase}</button>
        </div>
      )}
    </div>
  );
}
