import { notFound } from "next/navigation";
import { LangSwitch } from "@/components/nav";
import { Tracking } from "@/components/tracking";
import { PageTitle } from "@/components/ui";
import { getDict } from "@/i18n";
import { getAvailability } from "@/lib/data";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { getAppointment, ownSlot } from "@/lib/requests";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).track.title);

export default async function TrackPage({ params, searchParams }: {
  params: Promise<{ lang: string; token: string }>; searchParams: Promise<{ azione?: string }>;
}) {
  const lang = await pageLang(params);
  const { azione } = await searchParams;
  const appointment = await getAppointment((await params).token);
  if (!appointment) notFound();
  return (
    <div className="wrap">
      <PageTitle title={getDict(lang).track.title} action={<LangSwitch lang={lang} className="md:hidden" />} />
      <Tracking lang={lang} appointment={appointment} availability={await getAvailability(ownSlot(appointment))}
        initialPanel={azione === "sposta" ? "move" : azione === "annulla" ? "cancel" : null} />
    </div>
  );
}
