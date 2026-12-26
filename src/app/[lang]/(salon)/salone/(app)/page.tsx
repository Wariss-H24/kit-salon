import Image from "next/image";
import Link from "next/link";
import { btn, ButtonLink, Icon } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { formatTime, salonNow } from "@/lib/dates";
import { formatDuration, formatLongDate, formatShortDate } from "@/lib/format";
import { pageLang, type LangParams } from "@/lib/page";
import { countPendingReviews, getEntries, getRequests, requireAdmin, type Entry } from "@/lib/salon";
import { logout } from "@/lib/salon-actions";

export default async function Dashboard({ params }: LangParams) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon;
  const { today, nowMinutes } = salonNow();
  const [all, pending, proposed, reviews] = await Promise.all([getEntries(db, today, today), getRequests(db, "pending", today), getRequests(db, "proposed", today), countPendingReviews(db)]);
  const entries = all.filter((e) => e.status === "accepted" || e.status === "done");
  const next = entries.find((e) => e.kind === "appointment" && e.status === "accepted" && e.end > nowMinutes);

  const card = (e: Entry) => {
    const at = e.proposed ?? e;
    return (
      <Link key={e.id} href={href(lang, `/salone/agenda/${e.id}`)} className="lift enter flex items-center gap-3.5 rounded-[20px] bg-white p-3 shadow-soft">
        {e.image && <Image src={e.image} alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl object-cover" />}
        <span className="min-w-0 flex-1"><b className="block truncate">{e.client}, {e.service?.[lang]}</b><span className="text-sm text-muted">{formatShortDate(dict, at.date)}, {formatTime(at.start)}</span></span>
        <Icon name="right" />
      </Link>
    );
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between pt-6 pb-2">
        <div>
          <span className="text-[15px] text-muted">{formatLongDate(dict, today)}</span>
          <h1 className="mt-0.5 text-[38px] leading-[1.06] md:text-[56px]">{t.day}</h1>
        </div>
        <div className="flex gap-2">
          <a href="#richieste" aria-label={t.requests(pending.length)} className="relative flex size-11 items-center justify-center rounded-xl bg-sand">
            <Icon name="bell" size={22} />
            {pending.length > 0 && <span className="absolute top-2 right-2.5 size-2.5 rounded-full bg-accent" />}
          </a>
        </div>
      </div>

      {next ? (
        <Link href={href(lang, `/salone/agenda/${next.id}`)} className="lift group relative flex h-[190px] flex-col justify-between overflow-hidden rounded-[24px] bg-wine p-5 text-white">
          {next.image && <Image src={next.image} alt="" fill sizes="(min-width: 768px) 640px, 100vw" className="object-cover motion-safe:transition-transform motion-safe:duration-1000 motion-safe:group-hover:scale-105" />}
          <span className="absolute inset-0 bg-linear-to-t from-wine/95 to-wine/45" />
          <span className="relative text-[15px] font-medium">{t.next}</span>
          <span className="relative"><b className="block truncate font-display text-[38px] leading-[1.1]">{formatTime(next.start)}, {next.client}</b>{next.service?.[lang]}, {formatDuration(next.end - next.start)}</span>
        </Link>
      ) : <p className="rounded-[20px] bg-sand p-5 text-muted">{t.noNext}</p>}

      <h2 id="richieste" className="mt-1 scroll-mt-6 text-[21px]">{t.requests(pending.length)}</h2>
      {pending.map(card)}
      {proposed.length > 0 && <h2 className="mt-1 text-[21px]">{t.waiting}</h2>}
      {proposed.map(card)}
      {reviews > 0 && <ButtonLink href={href(lang, "/salone/recensioni")} variant="outline"><Icon name="star" />{t.reviews.toCheck(reviews)}</ButtonLink>}

      <div className="mt-1 flex items-baseline justify-between">
        <h2 className="text-[21px]">{t.then}</h2>
        <Link href={href(lang, "/salone/agenda")} className="py-2 text-[15px] font-medium underline">{t.nav.agenda}</Link>
      </div>
      {entries.length === 0 && <p className="text-muted">{t.emptyDay}</p>}
      <ul>
        {entries.map((e) => (
          <li key={e.id} className="border-b border-line">
            <Link href={href(lang, `/salone/agenda/${e.id}`)} className={`flex gap-4 py-3 ${e.end <= nowMinutes ? "text-muted" : ""}`}>
              <b className="w-12">{formatTime(e.start)}</b>
              <span>{e.kind === "block" ? t.blocked : e.client}<span className="block text-sm text-muted">{e.kind === "block" ? e.note : e.service?.[lang]}{(e.note || e.kind !== "block") && ", "}{formatDuration(e.end - e.start)}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2.5">
        <ButtonLink href={href(lang, "/salone/foto/nuovo")} variant="sand" small><Icon name="camera" />{t.works.photo}</ButtonLink>
        <ButtonLink href={href(lang, "/salone/orari")} variant="sand" small><Icon name="clock" />{dict.footer.hours}</ButtonLink>
      </div>
      <form action={logout.bind(null, lang)} className="mt-3"><button className={`${btn("sand", true)} w-full`}>{t.login.logout}</button></form>
    </div>
  );
}
