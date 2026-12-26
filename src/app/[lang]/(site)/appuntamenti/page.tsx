import { MyRequests } from "@/components/my-requests";
import { PageTitle } from "@/components/ui";
import { getDict } from "@/i18n";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).mine.title);

export default async function MyAppointments({ params }: LangParams) {
  const lang = await pageLang(params);
  return (
    <div className="wrap pb-16 md:pb-28">
      <PageTitle title={getDict(lang).mine.title} />
      <MyRequests lang={lang} />
    </div>
  );
}
