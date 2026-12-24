import { ReviewForm } from "@/components/review-form";
import { ButtonLink } from "@/components/ui";
import { getDict, href } from "@/i18n";
import { getAppointment } from "@/lib/requests";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).review.title);

export default async function ReviewPage({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const lang = await pageLang(params);
  const t = getDict(lang);
  const appointment = await getAppointment((await params).token);
  if (appointment?.status === "done" && !appointment.reviewed) return <ReviewForm lang={lang} appointment={appointment} />;
  return (
    <div className="wrap flex max-w-140 flex-1 flex-col justify-center gap-4 py-20 text-center">
      <h1 className="text-4xl">{appointment?.reviewed ? t.review.thanks : t.review.unavailableTitle}</h1>
      <p className="text-muted">{appointment?.reviewed ? t.review.already : t.review.unavailable}</p>
      <ButtonLink href={href(lang, "/")} variant="dark">{t.notFound.home}</ButtonLink>
    </div>
  );
}
