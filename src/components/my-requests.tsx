"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getDict, href } from "@/i18n";
import { loadMine } from "@/lib/booking-actions";
import { formatTime } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";
import { forgetMine, readMine } from "@/lib/mine";
import type { Appointment, Lang } from "@/lib/types";
import { FindRequest } from "./find-request";
import { btn, ButtonLink, StatusBadge } from "./ui";

export function MyRequests({ lang }: { lang: Lang }) {
  const t = getDict(lang);
  const [list, setList] = useState<Appointment[] | "loading" | "error">("loading");
  useEffect(() => {
    let live = true;
    const tokens = readMine();
    (tokens.length ? loadMine(tokens) : Promise.resolve([])).then((l) => live && setList(l), () => live && setList("error"));
    return () => { live = false; };
  }, []);

  if (list === "loading") return <p className="mt-6 text-muted" role="status">{t.mine.loading}</p>;
  if (list === "error") return <p className="mt-6 text-danger" role="alert">{t.mine.failed}</p>;
  if (!list.length) {
    return (
      <div className="mt-6 flex max-w-140 flex-col gap-4">
        <p><b className="block">{t.mine.empty}</b><span className="text-muted">{t.mine.emptyText}</span></p>
        <ButtonLink href={href(lang, "/prenota")}>{t.home.cta}</ButtonLink>
        <FindRequest lang={lang} />
      </div>
    );
  }

  const isOpen = (a: Appointment) => ["pending", "accepted", "proposed"].includes(a.status);
  const card = (a: Appointment) => {
    const url = href(lang, `/richiesta/${a.token}`);
    const at = a.proposed ?? a;
    return (
      <article key={a.token} className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-4">
        <Link href={url} className="flex items-center gap-3.5">
          <Image src={a.service.image} alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl object-cover" />
          <span className="min-w-0 flex-1"><b className="block">{a.service.name[lang]}</b><span className="text-sm text-muted">{formatShortDate(t, at.date)}, {formatTime(at.start)}</span></span>
          <StatusBadge status={a.status} label={t.status[a.status]} />
        </Link>
        {a.status === "accepted" && (
          <div className="grid grid-cols-2 gap-2.5">
            <ButtonLink href={`${url}?azione=sposta`} variant="outline" small>{t.mine.move}</ButtonLink>
            <ButtonLink href={`${url}?azione=annulla`} variant="danger" small>{t.mine.cancel}</ButtonLink>
          </div>
        )}
        {a.status === "proposed" && <ButtonLink href={url} variant="sand" small>{t.mine.see}</ButtonLink>}
        {a.status === "done" && !a.reviewed && <ButtonLink href={href(lang, `/recensione/${a.token}`)} variant="sand" small>{t.mine.review}</ButtonLink>}
      </article>
    );
  };
  const [open, closed] = [list.filter(isOpen), list.filter((a) => !isOpen(a))];
  return (
    <div className="mt-4 flex max-w-140 flex-col gap-3.5">
      {open.length > 0 && <h2 className="mt-1 text-[21px]">{t.mine.upcoming}</h2>}
      {open.map(card)}
      {closed.length > 0 && <h2 className="mt-1 text-[21px]">{t.mine.past}</h2>}
      {closed.map(card)}
      <p className="mt-2 text-sm text-muted">{t.mine.onDevice}</p>
      <button type="button" onClick={() => { forgetMine(); setList([]); }} className={btn("outline", true)}>{t.mine.forget}</button>
      <FindRequest lang={lang} />
    </div>
  );
}
