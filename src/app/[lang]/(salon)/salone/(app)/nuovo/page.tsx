import { BackHeader } from "@/components/salon/bits";
import { AppointmentForm, BlockForm } from "@/components/salon/forms";
import { ButtonLink } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { isIsoDate, salonNow } from "@/lib/dates";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { getAllServices, requireAdmin } from "@/lib/salon";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.newTitle);

export default async function NewEntry({ params, searchParams }: LangParams & { searchParams: Promise<{ giorno?: string; tipo?: string }> }) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const t = getDict(lang).salon;
  const { giorno, tipo } = await searchParams;
  const day = typeof giorno === "string" && isIsoDate(giorno) ? giorno : salonNow().today;
  const block = tipo === "blocco";
  return (
    <div className="mx-auto flex max-w-140 flex-col gap-2.5">
      <BackHeader lang={lang} back={href(lang, `/salone/agenda?giorno=${day}`)} title={block ? t.blockTitle : t.newTitle} />
      {block ? <BlockForm lang={lang} day={day} /> : <AppointmentForm lang={lang} day={day} services={await getAllServices(db)} />}
      <ButtonLink href={href(lang, `/salone/nuovo?giorno=${day}${block ? "" : "&tipo=blocco"}`)} variant="outline">{block ? t.add : t.block}</ButtonLink>
    </div>
  );
}
