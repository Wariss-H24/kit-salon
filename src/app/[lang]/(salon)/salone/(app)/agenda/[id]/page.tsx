import Image from "next/image";
import { notFound } from "next/navigation";
import { BackHeader } from "@/components/salon/bits";
import { ActionButton } from "@/components/salon/forms";
import { Propose } from "@/components/salon/propose";
import { btn, ButtonLink, Icon, StatusBadge } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { getAvailability } from "@/lib/data";
import { formatTime, salonNow } from "@/lib/dates";
import { formatDuration, formatLongDate, formatPrice } from "@/lib/format";
import { clientMessage, type ClientEvent } from "@/lib/messages";
import { pageLang, privateMeta } from "@/lib/page";
import { whatsappUrl } from "@/lib/phone";
import { getEntries, getEntry, requireAdmin } from "@/lib/salon";
import { eraseClient, removeBlock, setStatus } from "@/lib/salon-actions";

type Props = { params: Promise<{ lang: string; id: string }> };
export const generateMetadata = async ({ params }: Props) => privateMeta(getDict(await pageLang(params)).salon.appointment);

export default async function EntryPage({ params }: Props) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon;
  const e = await getEntry(db, (await params).id);
  if (!e) notFound();
  const { today, nowMinutes } = salonNow();
  const pending = e.kind === "appointment" && e.status === "pending";
  const open = pending || e.status === "proposed";
  const clash = pending && (await getEntries(db, e.date, e.date)).some((o) => o.id !== e.id && o.start < e.end && o.end > e.start);
  const started = e.date < today || (e.date === today && e.start <= nowMinutes);
  const own = e.proposed ?? { date: e.date, start: e.start };
  const minutes = e.end - e.start;
  const availability = open ? await getAvailability({ ...own, end: own.start + minutes }) : null;
  // Adresse valable 10 minutes : la photo n'est jamais publique.
  const photo = e.photo ? (await db.storage.from("inspirations").createSignedUrl(e.photo, 600)).data?.signedUrl : undefined;
  const event = (["accepted", "declined", "proposed", "cancelled", "done"] as ClientEvent[]).find((x) => x === e.status);
  const write = (x: ClientEvent) => (e.phone && e.client && e.service
    ? whatsappUrl(e.phone, clientMessage(x, { lang: e.lang, client: e.client, service: e.service, ...own, token: e.token })) : null);
  const message = event && write(event);
  // Cliente qui a changé de téléphone et perdu son code.
  const resend = open || e.status === "accepted" ? write("link") : null;
  const agenda = href(lang, `/salone/agenda?giorno=${e.date}`);
  const when = `${formatLongDate(dict, e.date)}, ${dict.book.fromTo(formatTime(e.start), formatTime(e.end))}`;

  return (
    <div className="flex flex-col gap-4">
      <BackHeader lang={lang} back={open ? href(lang, "/salone") : agenda} title={e.kind === "block" ? t.blocked : open ? t.request : t.appointment} />
      {photo ? (
        <figure className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- photo privée : ne pas la garder en mémoire publique */}
          <img src={photo} alt={t.inspiration} className="max-h-[420px] w-full rounded-[18px] bg-sand object-contain" />
          <figcaption className="absolute bottom-3 left-3 rounded-lg bg-white px-2.5 py-1 text-[13px] font-semibold">{t.inspiration}</figcaption>
        </figure>
      ) : e.image && <div className="relative h-[210px] overflow-hidden rounded-[18px]"><Image src={e.image} alt="" fill sizes="(min-width: 768px) 640px, 100vw" className="object-cover" /></div>}
      {e.kind === "appointment" && (
        <>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0"><h2 className="text-[32px] leading-[1.15] break-words">{e.client}</h2>{e.service?.[lang]}, {formatDuration(e.end - e.start)}</div>
            {e.priceCents !== null && <b className="text-[28px] leading-[1.15] whitespace-nowrap">{formatPrice(e.priceCents)}</b>}
          </div>
          <StatusBadge status={e.status} label={dict.status[e.status]} />
        </>
      )}
      {e.note && <p className="break-words text-muted">{e.kind === "block" ? e.note : `« ${e.note} »`}</p>}
      <div className={`flex gap-3 rounded-2xl p-4 text-[15px] ${clash ? "bg-[#fdf0d9] text-[#754a00]" : "bg-sand"}`}>
        <Icon name="calendar" /><div><b className="block">{when}</b>{pending && (clash ? t.slotTaken : e.held ? t.slotFree : t.expired)}</div>
      </div>
      {e.proposed && (
        <div className="flex gap-3 rounded-2xl bg-[#fdf0d9] p-4 text-[15px] text-[#754a00]">
          <Icon name="clock" /><div><b className="block">{t.proposedTo} : {formatLongDate(dict, e.proposed.date)}, {formatTime(e.proposed.start)}</b>{t.waiting}</div>
        </div>
      )}
      {e.kind === "appointment" && (e.phone
        ? <a href={whatsappUrl(e.phone)} target="_blank" rel="noreferrer" className={btn("sand")}><Icon name="message" />{e.phone}</a>
        : <p className="text-sm text-muted">{t.noPhone}</p>)}
      {resend && (
        <div className="flex flex-col gap-2">
          <a href={resend} target="_blank" rel="noreferrer" className={btn("outline", true)}>{t.resend}</a>
          <p className="text-sm text-muted">{t.resendHelp}</p>
        </div>
      )}

      {message && e.client && (
        <div className="flex flex-col gap-2 rounded-2xl bg-[#e4f1ea] p-4 text-[#1c5a3f]">
          <a href={message} target="_blank" rel="noreferrer" className={btn("primary")}><Icon name="message" />{t.warn(e.client)}</a>
          <p className="text-sm">{t.warnHelp}</p>
        </div>
      )}

      <div className="mt-2 flex flex-col gap-2.5 border-t border-line pt-4">
        {open && availability && (
          <>
            {pending && !clash && <ActionButton action={setStatus.bind(null, lang, e.id, "accepted")} label={t.accept} />}
            <Propose lang={lang} id={e.id} minutes={minutes} availability={availability} />
            <ActionButton action={setStatus.bind(null, lang, e.id, "declined")} label={t.decline} variant="danger" />
          </>
        )}
        {e.kind === "appointment" && e.status === "accepted" && (
          <>
            {started && <ActionButton action={setStatus.bind(null, lang, e.id, "done")} label={t.markDone} />}
            <ActionButton action={setStatus.bind(null, lang, e.id, "cancelled")} label={t.cancel} variant="danger" confirm={t.confirmCancel} />
          </>
        )}
        {e.kind === "block" && <ActionButton action={removeBlock.bind(null, lang, e.id, e.date)} label={t.unblock} variant="danger" confirm={t.confirmUnblock} />}
        {!open && e.kind === "appointment" && <ButtonLink href={agenda} variant="dark">{t.seeAgenda}</ButtonLink>}
      </div>
      {e.kind === "appointment" && (
        <div className="flex flex-col gap-2.5 border-t border-line pt-4">
          <p className="text-sm text-muted">{e.phone ? t.eraseHelp : t.eraseOneHelp}</p>
          <ActionButton action={eraseClient.bind(null, lang, e.id)} label={e.phone ? t.erase : t.eraseOne} variant="danger" confirm={t.confirmErase} />
        </div>
      )}
    </div>
  );
}
