import { notFound } from "next/navigation";
import { BackHeader } from "@/components/salon/bits";
import { ActionButton } from "@/components/salon/forms";
import { WorkForm } from "@/components/salon/work-form";
import { getDict, href } from "@/i18n";
import { pageLang, privateMeta } from "@/lib/page";
import { getAllServices, getSalonWorks, requireAdmin } from "@/lib/salon";
import { removeWork } from "@/lib/studio-actions";

type Props = { params: Promise<{ lang: string; id: string }> };
export const generateMetadata = async ({ params }: Props) => privateMeta(getDict(await pageLang(params)).salon.works.edit);

export default async function EditWork({ params }: Props) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const t = getDict(lang).salon;
  const { id } = await params;
  const work = id === "nuovo" ? undefined : (await getSalonWorks(db)).find((w) => w.id === id);
  if (id !== "nuovo" && !work) notFound();
  return (
    <div className="mx-auto flex max-w-140 flex-col gap-2.5">
      <BackHeader lang={lang} back={href(lang, "/salone/foto")} title={work ? t.works.edit : t.works.new} />
      <WorkForm lang={lang} services={await getAllServices(db)} work={work} />
      {work && <ActionButton action={removeWork.bind(null, lang, work.id)} label={t.remove} variant="danger" confirm={t.works.confirmRemove} />}
    </div>
  );
}
