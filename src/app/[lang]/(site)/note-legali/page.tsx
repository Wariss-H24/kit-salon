import { Legal } from "@/components/legal";
import { getDict } from "@/i18n";
import { pageLang, pageMeta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams) {
  const lang = await pageLang(params);
  return pageMeta(lang, "/note-legali", getDict(lang).footer.legal);
}

export default async function Page({ params }: LangParams) {
  return <Legal lang={await pageLang(params)} page="legal" />;
}
