import Image from "next/image";
import Link from "next/link";
import { LangSwitch } from "@/components/nav";
import { ButtonLink, Icon } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { getHours } from "@/lib/data";
import { addDays, formatTime, isIsoDate, salonNow, weekday } from "@/lib/dates";
import { formatLongDate, formatMonth, formatPrice } from "@/lib/format";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { getEntries, requireAdmin } from "@/lib/salon";

const HOUR = 54; // hauteur d'une heure, en pixels

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.nav.agenda);

export default async function Agenda({ params, searchParams }: LangParams & { searchParams: Promise<{ giorno?: string }> }) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon;
  const { giorno } = await searchParams;
  const { today } = salonNow();
  const day = typeof giorno === "string" && isIsoDate(giorno) ? giorno : today;
  const monday = addDays(day, -weekday(day));
  const [week, hours] = await Promise.all([getEntries(db, monday, addDays(monday, 6)), getHours()]);
  const entries = week.filter((e) => e.date === day);
  const open = hours[weekday(day)];
  const first = Math.floor(Math.min(open?.start ?? 540, ...entries.map((e) => e.start)) / 60);
  const last = Math.ceil(Math.max(open?.end ?? 1080, ...entries.map((e) => e.end)) / 60);
  const y = (min: number) => ((min - first * 60) / 60) * HOUR;
  const link = (d: string) => href(lang, `/salone/agenda?giorno=${d}`);
  const arrow = "flex size-11 items-center justify-center rounded-full hover:text-accent";

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between pt-5">
        <h1 className="text-[32px]">{t.nav.agenda}</h1>
        <div className="flex items-center gap-3">
          <Link href={href(lang, "/salone/orari")} className="py-2 text-[15px] font-medium underline">{dict.footer.hours}</Link>
          <LangSwitch lang={lang} className="md:hidden" />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <h2 className="text-[21px]">{formatMonth(dict, day)}</h2>
        <div className="flex">
          <Link href={link(addDays(day, -7))} aria-label={t.prevWeek} className={arrow}><Icon name="left" /></Link>
          <Link href={link(addDays(day, 7))} aria-label={t.nextWeek} className={arrow}><Icon name="right" /></Link>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => (
          <Link key={d} href={link(d)} aria-current={d === day ? "date" : undefined} aria-label={formatLongDate(dict, d)}
            className={`relative flex h-[62px] flex-col items-center justify-center rounded-[14px] text-[13px] font-medium ${d === day ? "bg-accent text-white" : hours[weekday(d)] ? "bg-sand" : "border border-line text-muted"}`}>
            {dict.daysShort[weekday(d)]}<b className="text-lg leading-tight">{Number(d.slice(8))}</b>
            {week.some((e) => e.date === d && e.kind === "appointment") && <span className={`absolute bottom-1.5 size-1.5 rounded-full ${d === day ? "bg-white" : "bg-accent"}`} />}
          </Link>
        ))}
      </div>
      {!open && <p className="text-muted">{t.closedDay}</p>}

      <div className="relative" style={{ height: (last - first) * HOUR + 20 }}>
        {Array.from({ length: last - first + 1 }, (_, i) => (
          <div key={i} aria-hidden="true" className="absolute inset-x-0 flex h-5 items-center gap-2.5 text-[13px] text-muted" style={{ top: i * HOUR }}>
            <span className="w-9.5">{first + i}:00</span><span className="h-px flex-1 bg-line" />
          </div>
        ))}
        {entries.map((e) => (
          <Link key={e.id} href={href(lang, `/salone/agenda/${e.id}`)} style={{ top: y(e.start) + 11, height: Math.max(y(e.end) - y(e.start) - 3, 16) }}
            className={`absolute right-0 left-[54px] flex gap-3 overflow-hidden rounded-[14px] px-2 leading-tight hover:ring-2 hover:ring-accent ${e.end - e.start >= 60 ? "py-[7px]" : "items-center"} ${e.kind === "block" ? "bg-[#ece7e9]" : e.status === "pending" || e.status === "proposed" ? "border-[1.5px] border-dashed border-[#d9a441] bg-[#fdf0d9]" : "bg-blush"}`}>
            {e.image && e.end - e.start >= 60 && <Image src={e.image} alt="" width={36} height={160} className="h-full w-9 shrink-0 rounded-[9px] object-cover" />}
            <span className="min-w-0 text-sm text-[#5b4f55]">
              <b className="block truncate text-[15px] text-ink">{e.kind === "block" ? t.blocked : `${e.client}, ${e.service?.[lang]}`}</b>
              {e.end - e.start >= 40 && (e.kind === "block" ? e.note : `${e.status === "pending" || e.status === "proposed" ? `${dict.status[e.status]}, ` : ""}${formatTime(e.start)} – ${formatTime(e.end)}${e.priceCents !== null ? `, ${formatPrice(e.priceCents)}` : ""}`)}
            </span>
          </Link>
        ))}
      </div>
      <div className="grid gap-2.5 md:grid-cols-2">
        <ButtonLink href={href(lang, `/salone/nuovo?giorno=${day}`)}><Icon name="plus" />{t.add}</ButtonLink>
        <ButtonLink href={href(lang, `/salone/nuovo?tipo=blocco&giorno=${day}`)} variant="outline">{t.block}</ButtonLink>
      </div>
    </div>
  );
}
