import { MyRequests } from "@/components/my-requests";
import { LangSwitch } from "@/components/nav";
import { PageTitle } from "@/components/ui";
import { getDict } from "@/i18n";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).mine.title);

export default async function MyAppointments({ params }: LangParams) {
  const lang = await pageLang(params);
  return (
    <div className="wrap">
      <PageTitle title={getDict(lang).mine.title} action={<LangSwitch lang={lang} className="md:hidden" />} />
      <MyRequests lang={lang} />
    </div>
  );
}
