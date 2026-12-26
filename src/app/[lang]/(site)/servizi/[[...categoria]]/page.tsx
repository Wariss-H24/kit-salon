import { notFound } from "next/navigation";
import { ServiceCatalog } from "@/components/catalog";
import { PageTitle } from "@/components/ui";
import { getDict } from "@/i18n";
import { getServices } from "@/lib/data";
import { pageLang, pageMeta } from "@/lib/page";
import type { Category } from "@/lib/types";

type Props = { params: Promise<{ lang: string; categoria?: string[] }> };

/** /servizi montre les cheveux ; /servizi/nails et /servizi/face ouvrent leur catégorie. Tout est préparé à l'avance. */
export const generateStaticParams = () => [{ categoria: [] }, { categoria: ["nails"] }, { categoria: ["face"] }];

async function pageCategory(params: Props["params"]): Promise<Category> {
  const [name, ...rest] = (await params).categoria ?? [];
  if (name === undefined) return "hair";
  if (rest.length || (name !== "nails" && name !== "face")) notFound();
  return name;
}

export async function generateMetadata({ params }: Props) {
  const lang = await pageLang(params);
  const category = await pageCategory(params);
  const t = getDict(lang);
  return category === "hair" ? pageMeta(lang, "/servizi", t.home.prices) : pageMeta(lang, `/servizi/${category}`, `${t.home.prices} : ${t.categories[category]}`);
}

export default async function Services({ params }: Props) {
  const lang = await pageLang(params);
  const initial = await pageCategory(params);
  return (
    <div className="wrap">
      <PageTitle title={getDict(lang).nav.services} />
      <ServiceCatalog key={initial} lang={lang} services={await getServices()} initial={initial} />
    </div>
  );
}
