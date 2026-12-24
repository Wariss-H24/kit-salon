import { notFound } from "next/navigation";
import { BackHeader } from "@/components/salon/bits";
import { ActionButton, ServiceForm } from "@/components/salon/forms";
import { getDict, href } from "@/i18n";
import { pageLang, privateMeta } from "@/lib/page";
import { getAllServices, requireAdmin } from "@/lib/salon";
import { removeService } from "@/lib/salon-actions";
import type { Category } from "@/lib/types";

type Props = { params: Promise<{ lang: string; id: string }>; searchParams: Promise<{ categoria?: string }> };
export const generateMetadata = async ({ params }: Props) => privateMeta(getDict(await pageLang(params)).salon.editService);

export default async function EditService({ params, searchParams }: Props) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const t = getDict(lang).salon;
  const id = decodeURIComponent((await params).id);
  const { categoria } = await searchParams;
  const service = id === "nuovo" ? undefined : (await getAllServices(db)).find((s) => s.id === id);
  if (id !== "nuovo" && !service) notFound();
  const category: Category = service?.category ?? (categoria === "nails" || categoria === "face" ? categoria : "hair");
  return (
    <div className="mx-auto flex max-w-140 flex-col gap-2.5">
      <BackHeader lang={lang} back={href(lang, `/salone/prezzi?categoria=${category}`)} title={service ? t.editService : t.newService} />
      <ServiceForm lang={lang} service={service} category={category} />
      {service && <ActionButton action={removeService.bind(null, lang, service.id)} label={t.remove} variant="danger" confirm={t.confirmRemove} />}
    </div>
  );
}
