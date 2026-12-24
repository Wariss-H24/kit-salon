import Link from "next/link";
import { LangSwitch } from "@/components/nav";
import { chip, Icon } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { getSalonWorks, requireAdmin } from "@/lib/salon";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.works.title);

export default async function SalonWorks({ params, searchParams }: LangParams & { searchParams: Promise<{ categoria?: string }> }) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon.works;
  const { categoria } = await searchParams;
  const works = (await getSalonWorks(db)).filter((w) => !["hair", "nails", "face"].includes(categoria ?? "") || w.category === categoria);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 pt-5">
        <h1 className="mr-auto text-[28px] leading-tight min-[380px]:text-[32px]">{t.title}</h1>
        <LangSwitch lang={lang} className="md:hidden" />
        <Link href={href(lang, "/salone/foto/nuovo")} aria-label={t.new} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-white"><Icon name="plus" size={22} /></Link>
      </div>
      <nav aria-label={dict.filterLabel} className="flex flex-wrap gap-2">
        {(["all", "hair", "nails", "face"] as const).map((c) => {
          const on = c === (["hair", "nails", "face"].includes(categoria ?? "") ? categoria : "all");
          return <Link key={c} href={href(lang, c === "all" ? "/salone/foto" : `/salone/foto?categoria=${c}`)} aria-current={on ? "page" : undefined} className={`${chip(on)} flex items-center`}>{dict.categories[c]}</Link>;
        })}
      </nav>
      {works.length === 0 && <p className="text-muted">{t.empty}</p>}
      <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 md:grid-cols-3">
        {works.map((w) => (
          <Link key={w.id} href={href(lang, `/salone/foto/${w.id}`)} className="overflow-hidden rounded-[20px] bg-white shadow-soft">
            {/* eslint-disable-next-line @next/next/no-img-element -- photos privées : jamais mises en mémoire publique */}
            <img src={w.preview} alt="" loading="lazy" className={`h-[206px] w-full object-cover ${w.published ? "" : "opacity-50"}`} />
            <span className="flex items-center justify-between gap-1 py-2.5 pr-3 pl-3.5">
              <span className="min-w-0"><span className="block font-display text-[17px] leading-tight font-semibold break-words">{lang === "fr" ? w.titleFr : w.titleIt}</span>{!w.published && <span className="text-[13px] text-muted">{t.private}</span>}</span>
              <span className="text-muted"><Icon name="pencil" /><span className="sr-only">{t.edit}</span></span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
