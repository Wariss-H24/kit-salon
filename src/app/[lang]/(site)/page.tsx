import Image from "next/image";
import Link from "next/link";
import { LangSwitch } from "@/components/nav";
import { Stars } from "@/components/stars";
import { ButtonLink, Icon, Logo, type IconName } from "@/components/ui";
import { WorkCard } from "@/components/work-card";
import { getDict, href } from "@/i18n";
import { getFeaturedWorks, getReviews, getServices } from "@/lib/data";
import { formatDuration, formatPrice } from "@/lib/format";
import { pageLang, pageMeta, type LangParams } from "@/lib/page";
import type { Category } from "@/lib/types";

export const generateMetadata = async ({ params }: LangParams) => pageMeta(await pageLang(params), "/");

const stepIcons: IconName[] = ["calendar", "message", "check"];
const categories: { id: Category; image: string }[] = [
  { id: "hair", image: "/demo/cuivre.jpg" },
  { id: "nails", image: "/demo/ongles.jpg" },
  { id: "face", image: "/demo/soin.jpg" },
];

export default async function Home({ params }: LangParams) {
  const lang = await pageLang(params);
  const t = getDict(lang);
  const [services, works, reviews] = await Promise.all([getServices(), getFeaturedWorks(), getReviews()]);
  const seeAll = "font-medium underline underline-offset-3 hover:text-accent";

  return (
    <>
      <div className="wrap flex items-center justify-between py-3 md:hidden">
        <Logo className="text-2xl" />
        <LangSwitch lang={lang} />
      </div>

      <section className="wrap flex flex-col gap-4.5 pt-1 md:grid md:grid-cols-2 md:items-center md:gap-14 md:pt-14 md:pb-18">
        <div className="contents md:flex md:flex-col md:gap-6">
          <div className="order-2 flex flex-col gap-2.5 text-center md:gap-6 md:text-left">
            <h1 className="text-[38px] leading-[1.08] md:text-[clamp(42px,5.6vw,76px)] md:leading-[1.04]">
              {t.home.title} <em className="font-medium text-accent">{t.home.accent}</em>
            </h1>
            <p className="text-muted md:hidden">{t.home.introShort}</p>
            <p className="hidden max-w-[460px] text-xl leading-normal text-muted md:block">{t.home.introLong}</p>
          </div>
          <div className="order-3 flex flex-col gap-4.5 md:flex-row md:flex-wrap md:gap-3">
            <ButtonLink href={href(lang, "/prenota")} className="md:px-7"><span className="md:hidden"><Icon name="calendar" /></span>{t.home.cta}</ButtonLink>
            <ButtonLink href={href(lang, "/lavori")} variant="outline" className="md:px-7">{t.home.seeWorks}</ButtonLink>
          </div>
        </div>
        <div className="order-1 md:grid md:grid-cols-[1.5fr_1fr] md:items-end md:gap-4.5">
          <div className="relative h-[330px] overflow-hidden rounded-[175px_175px_24px_24px] md:h-[520px] md:rounded-[200px_200px_24px_24px]">
            <Image src="/demo/tresses.jpg" alt="" fill preload sizes="(min-width: 768px) 350px, 100vw" className="object-cover" />
          </div>
          <div className="hidden flex-col gap-4.5 md:flex">
            <div className="relative h-[210px] overflow-hidden rounded-3xl"><Image src="/demo/ongles.jpg" alt="" fill sizes="230px" className="object-cover" /></div>
            <div className="relative h-[210px] overflow-hidden rounded-[24px_24px_120px_24px]"><Image src="/demo/cuivre.jpg" alt="" fill sizes="230px" className="object-cover" /></div>
          </div>
        </div>
      </section>

      <section className="wrap mt-6 md:hidden">
        <div className="flex items-baseline justify-between">
          <h2 className="h-section">{t.nav.services}</h2>
          <Link href={href(lang, "/servizi")} className={`py-2 text-[15px] ${seeAll}`}>{t.home.seeAll}</Link>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-3">
          {categories.map((c) => (
            <Link key={c.id} href={href(lang, `/servizi?categoria=${c.id}`)} className="flex flex-col gap-2 text-[15px] font-semibold">
              <span className="relative h-23 overflow-hidden rounded-[14px]"><Image src={c.image} alt="" fill sizes="33vw" className="object-cover" /></span>
              {t.categories[c.id]}
            </Link>
          ))}
        </div>
      </section>

      {works.length > 0 && <section className="wrap mt-9 md:mt-0 md:pt-5 md:pb-19">
        <div className="flex items-end justify-between">
          <h2 className="h-section">{t.works.title}</h2>
          <Link href={href(lang, "/lavori")} className={`flex items-center gap-2 py-2 text-[15px] md:text-base md:font-semibold md:text-accent ${seeAll}`}>
            {t.home.seeAll}<span className="hidden md:inline"><Icon name="arrow" /></span>
          </Link>
        </div>
        {works.some((w) => w.image.startsWith("/")) && <p className="mt-1 text-sm text-muted">{t.sampleImages}</p>}
        <div className="mt-4 grid grid-cols-2 gap-3 md:mt-7 md:gap-5.5 lg:grid-cols-4">
          {works.map((w) => <WorkCard key={w.id} work={w} service={services.find((s) => s.id === w.serviceId)} lang={lang} price />)}
        </div>
      </section>}

      <section className="mt-9 md:mt-0 md:bg-blush md:py-19">
        <div className="wrap">
          <h2 className="h-section">{t.home.how}</h2>
          <ol className="mt-4 grid gap-4 md:mt-8.5 md:grid-cols-3 md:gap-10">
            {t.home.steps.map((s, i) => (
              <li key={s.title} className="flex gap-3.5 md:flex-col md:gap-3">
                <span className="flex size-11.5 shrink-0 items-center justify-center rounded-full bg-blush text-accent md:size-15 md:bg-white"><Icon name={stepIcons[i]!} size={24} /></span>
                <div>
                  <h3 className="font-sans text-base md:font-display md:text-2xl">{s.title}</h3>
                  <p className="text-[15px] text-muted md:mt-3 md:text-base">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap mt-9 md:mt-0 md:py-19">
        <h2 className="h-section">{t.home.prices}</h2>
        <div className="mt-4 grid items-start gap-4 md:mt-8.5 md:grid-cols-2 md:gap-5.5 lg:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id} className="card max-md:p-5">
              <h3 className="mb-2.5 text-[22px] md:text-[26px]">{t.categories[c.id]}</h3>
              <ul>
                {services.filter((s) => s.category === c.id).map((s) => (
                  <li key={s.id} className="border-t border-line">
                    <Link href={href(lang, `/prenota?servizio=${s.id}`)} className="flex justify-between gap-3 py-3 hover:text-accent">
                      <span>{s.name[lang]}<span className="block text-[15px] text-muted">{formatDuration(s.minutes)}</span></span>
                      <b className="whitespace-nowrap">{formatPrice(s.priceCents)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="wrap mt-9 md:mt-0 md:pb-19">
          <h2 className="h-section">{t.review.list}</h2>
          <ul className="mt-4 grid items-start gap-4 md:mt-8.5 md:grid-cols-2 md:gap-5.5 lg:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="card flex flex-col gap-3 max-md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><b className="block break-words">{r.name}</b><span className="text-sm text-muted">{r.service[lang]}</span></div>
                  <Stars value={r.rating} label={t.review.star(r.rating)} />
                </div>
                <p className="break-words whitespace-pre-line">{r.comment}</p>
                {/* eslint-disable-next-line @next/next/no-img-element -- adresse temporaire */}
                {r.photo && <img src={r.photo} alt="" loading="lazy" className="max-h-80 w-full rounded-xl object-cover" />}
                {r.reply && <p className="rounded-2xl bg-sand p-3.5 text-[15px] break-words whitespace-pre-line"><b className="block">{t.review.from}</b>{r.reply}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap mt-9 grid items-center gap-6 md:mt-0 md:grid-cols-[1fr_1.25fr] md:gap-14">
        <div className="relative h-60 overflow-hidden rounded-[24px_120px_24px_24px] md:h-[460px] md:rounded-[24px_200px_24px_24px]">
          <Image src="/demo/prune.jpg" alt="" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
        </div>
        <div>
          <h2 className="h-section">{t.home.faqTitle}</h2>
          <dl className="mt-3 md:mt-5.5">
            {t.home.faq.map((f) => (
              <div key={f.q} className="border-t border-[#dfcac4] py-4 md:py-5">
                <dt className="font-semibold md:text-lg">{f.q}</dt>
                <dd className="mt-1 text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
