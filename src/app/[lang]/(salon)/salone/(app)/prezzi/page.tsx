import Image from "next/image";
import Link from "next/link";
import { LangSwitch } from "@/components/nav";
import { chip, Icon } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { formatDuration, formatPrice } from "@/lib/format";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { getAllServices, requireAdmin } from "@/lib/salon";
import type { Category } from "@/lib/types";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.nav.prices);

export default async function Prices({ params, searchParams }: LangParams & { searchParams: Promise<{ categoria?: string }> }) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon;
  const { categoria } = await searchParams;
  const category: Category = categoria === "nails" || categoria === "face" ? categoria : "hair";
  const services = (await getAllServices(db)).filter((s) => s.category === category);
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2 pt-5">
        <h1 className="mr-auto text-[32px]">{t.nav.prices}</h1>
        <LangSwitch lang={lang} className="md:hidden" />
        <Link href={href(lang, `/salone/prezzi/nuovo?categoria=${category}`)} aria-label={t.newService} className="flex size-11 items-center justify-center rounded-full bg-accent text-white"><Icon name="plus" size={22} /></Link>
      </div>
      <nav aria-label={dict.filterLabel} className="flex flex-wrap gap-2">
        {(["hair", "nails", "face"] as const).map((c) => (
          <Link key={c} href={href(lang, `/salone/prezzi?categoria=${c}`)} aria-current={c === category ? "page" : undefined} className={`${chip(c === category)} flex items-center`}>{dict.categories[c]}</Link>
        ))}
      </nav>
      {services.length === 0 && <p className="text-muted">{t.noService}</p>}
      <ul>
        {services.map((s) => (
          <li key={s.id} className="border-b border-line">
            <Link href={href(lang, `/salone/prezzi/${encodeURIComponent(s.id)}`)} className="flex items-center gap-3.5 py-3">
              <Image src={s.image} alt="" width={60} height={60} className={`size-15 shrink-0 rounded-xl object-cover ${s.visible ? "" : "opacity-45"}`} />
              <span className="min-w-0 flex-1"><b className="block">{s.name[lang]}</b><span className="text-sm text-muted">{formatDuration(s.minutes)}{!s.visible && `, ${t.hidden}`}</span></span>
              <b className="whitespace-nowrap">{formatPrice(s.priceCents)}</b>
              <span className="text-muted"><Icon name="pencil" /><span className="sr-only">{t.editService}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
