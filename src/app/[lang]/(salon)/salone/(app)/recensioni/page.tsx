import { LangSwitch } from "@/components/nav";
import { ActionButton } from "@/components/salon/forms";
import { ReplyForm } from "@/components/salon/studio-forms";
import { Stars } from "@/components/stars";
import { getDict } from "@/i18n";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";
import { getSalonReviews, requireAdmin, type SalonReview } from "@/lib/salon";
import { removeReview, setReviewStatus } from "@/lib/studio-actions";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.reviews.title);

export default async function Reviews({ params }: LangParams) {
  const lang = await pageLang(params);
  const db = await requireAdmin(lang);
  const dict = getDict(lang);
  const t = dict.salon.reviews;
  const all = await getSalonReviews(db);
  const card = (r: SalonReview) => (
    <article key={r.id} className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><b className="block break-words">{r.name}</b><span className="text-sm text-muted">{r.service[lang]}</span></div>
        <Stars value={r.rating} label={dict.review.star(r.rating)} />
      </div>
      <p className="break-words whitespace-pre-line text-muted">{r.comment}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- photo privée */}
      {r.photo && <img src={r.photo} alt="" className="max-h-80 w-full rounded-xl bg-sand object-contain" />}
      <div className="grid grid-cols-2 gap-2.5">
        {r.status !== "visible" && <ActionButton action={setReviewStatus.bind(null, lang, r.id, "visible")} label={t.show} />}
        {r.status !== "hidden" && <ActionButton action={setReviewStatus.bind(null, lang, r.id, "hidden")} label={t.hide} variant="outline" />}
        {r.status === "hidden" && <ActionButton action={removeReview.bind(null, lang, r.id)} label={dict.salon.remove} variant="danger" confirm={t.confirmRemove} />}
      </div>
      {r.status === "visible" && <ReplyForm lang={lang} id={r.id} reply={r.reply} />}
    </article>
  );
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between pt-5"><h1 className="text-[32px]">{t.title}</h1><LangSwitch lang={lang} className="md:hidden" /></div>
      {all.length === 0 && <p className="text-muted">{t.none}</p>}
      {(["pending", "visible", "hidden"] as const).map((status) => {
        const list = all.filter((r) => r.status === status);
        return list.length > 0 && <section key={status} className="flex flex-col gap-3.5"><h2 className="mt-1 text-[21px]">{t[status]}</h2>{list.map(card)}</section>;
      })}
    </div>
  );
}
