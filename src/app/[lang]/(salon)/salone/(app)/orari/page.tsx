import { BackHeader } from "@/components/salon/bits";
import { ActionButton } from "@/components/salon/forms";
import { ClosureForm, HoursForm } from "@/components/salon/studio-forms";
import { Icon } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { getHours, must } from "@/lib/data";
import { salonNow } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { requireAdmin } from "@/lib/salon";
import { publicClient } from "@/lib/supabase/clients";
import { removeClosure } from "@/lib/studio-actions";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.hours.title);

export default async function Hours({ params }: LangParams) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon.hours;
  const { today } = salonNow();
  const [hours, closures] = await Promise.all([
    getHours(publicClient(true)),
    db.from("closures").select("id, from_day, to_day").gte("to_day", today).order("from_day").overrideTypes<{ id: string; from_day: string; to_day: string }[]>(),
  ]);
  const date = (d: string) => `${formatShortDate(dict, d)} ${d.slice(0, 4)}`;
  return (
    <div className="mx-auto flex max-w-140 flex-col gap-4">
      <BackHeader lang={lang} back={href(lang, "/salone/agenda")} title={t.title} />
      <HoursForm lang={lang} hours={hours} />
      <h2 className="mt-4 text-[21px]">{t.closures}</h2>
      {must(closures).length === 0 && <p className="text-muted">{t.noClosure}</p>}
      {must(closures).map((c) => (
        <div key={c.id} className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
          <div className="flex gap-3"><Icon name="calendar" /><div className="text-[15px]"><b className="block">{t.range(date(c.from_day), date(c.to_day))}</b>{t.noBooking}</div></div>
          <ActionButton action={removeClosure.bind(null, lang, c.id)} label={t.remove} variant="outline" />
        </div>
      ))}
      <ClosureForm lang={lang} today={today} />
    </div>
  );
}
