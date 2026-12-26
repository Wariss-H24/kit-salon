import { ServiceCatalog } from "@/components/catalog";
import { PageTitle } from "@/components/ui";
import { getDict } from "@/i18n";
import { getServices } from "@/lib/data";
import { pageLang, pageMeta, type LangParams } from "@/lib/page";
import type { Category } from "@/lib/types";

export async function generateMetadata({ params }: LangParams) {
  const lang = await pageLang(params);
  return pageMeta(lang, "/servizi", getDict(lang).home.prices);
}

export default async function Services({ params, searchParams }: LangParams & { searchParams: Promise<{ categoria?: string }> }) {
  const lang = await pageLang(params);
  const { categoria } = await searchParams;
  const initial: Category = categoria === "nails" || categoria === "face" ? categoria : "hair";
  return (
    <div className="wrap">
      <PageTitle title={getDict(lang).nav.services} />
      <ServiceCatalog key={initial} lang={lang} services={await getServices()} initial={initial} />
    </div>
  );
}
