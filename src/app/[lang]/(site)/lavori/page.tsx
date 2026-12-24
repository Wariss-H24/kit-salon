import { WorkGallery } from "@/components/catalog";
import { LangSwitch } from "@/components/nav";
import { PageTitle } from "@/components/ui";
import { getDict } from "@/i18n";
import { getServices, getWorks } from "@/lib/data";
import { pageLang, pageMeta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams) {
  const lang = await pageLang(params);
  return pageMeta(lang, "/lavori", getDict(lang).works.title);
}

export default async function Works({ params }: LangParams) {
  const lang = await pageLang(params);
  const t = getDict(lang);
  const [works, services] = await Promise.all([getWorks(), getServices()]);
  return (
    <div className="wrap">
      <PageTitle title={t.works.title} intro={t.works.intro} action={<LangSwitch lang={lang} className="md:hidden" />} />
      {works.some((w) => w.image.startsWith("/")) && <p className="mt-2 text-sm text-muted">{t.sampleImages}</p>}
      <WorkGallery lang={lang} works={works} services={services} />
    </div>
  );
}
