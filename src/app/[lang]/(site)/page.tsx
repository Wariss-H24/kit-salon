import Image from "next/image";
import Link from "next/link";
import { Stars } from "@/components/stars";
import { ButtonLink, Icon, type IconName } from "@/components/ui";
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
const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** Chaque mot monte derrière un cache. Le texte reste entier pour les lecteurs d'écran. */
function Words({ text, from }: { text: string; from: number }) {
  return text.split(" ").map((w, i) => <span key={i}><span className="mask"><span className="rise" style={order(from + i)}>{w}</span></span> </span>);
}

export default async function Home({ params }: LangParams) {
  const lang = await pageLang(params);
  const t = getDict(lang);
  const [services, works, reviews] = await Promise.all([getServices(), getFeaturedWorks(), getReviews()]);
  const seeAll = "flex min-h-11 shrink-0 items-center font-semibold text-accent";

  return (
    <>
      <section className="wrap flex flex-col gap-6 pt-1 md:grid md:grid-cols-[1.08fr_1fr] md:items-center md:gap-10 md:pt-6 md:pb-20 lg:gap-16">
        <div className="contents md:flex md:flex-col md:gap-8">
          <div className="order-2 flex flex-col gap-3 md:gap-7">
            <h1 className="text-[clamp(44px,13.4vw,60px)] leading-[0.98] tracking-[-0.015em] md:text-[clamp(52px,7.1vw,104px)]">
              <Words text={t.home.title} from={0} />
              <em className="font-medium text-accent"><Words text={t.home.accent} from={4} /></em>
            </h1>
            <p className="text-lg text-muted md:hidden">{t.home.introShort}</p>
            <p className="enter hidden max-w-[460px] text-xl leading-normal text-muted md:block" style={order(9)}>{t.home.introLong}</p>
          </div>
          <div className="order-3 flex flex-col gap-3 md:flex-row md:flex-wrap">
            <ButtonLink href={href(lang, "/prenota")} className="md:min-h-15 md:px-8 md:text-lg">{t.home.cta}<Icon name="arrow" className="go" /></ButtonLink>
            <ButtonLink href={href(lang, "/lavori")} variant="outline" className="md:min-h-15 md:px-8 md:text-lg">{t.home.seeWorks}</ButtonLink>
          </div>
        </div>
        <div className="order-1 [container-type:inline-size] md:relative">
          <div className="unveil relative h-[min(80vw,38svh)] min-h-60 overflow-hidden rounded-[50cqw_50cqw_28px_28px] md:mr-[22%] md:h-[min(76vh,680px)] md:rounded-[39cqw_39cqw_32px_32px] md:min-h-[520px]">
            <Image src="/demo/tresses.jpg" alt="" fill preload sizes="(min-width: 768px) 460px, 100vw" className="settle object-cover" />
          </div>
          <div className="float absolute right-0 bottom-[42%] hidden w-[38%] md:block">
            <div className="unveil relative aspect-[4/5] overflow-hidden rounded-[28px] shadow-lift ring-8 ring-paper" style={order(3)}><Image src="/demo/ongles.jpg" alt="" fill sizes="220px" className="settle object-cover" style={order(3)} /></div>
          </div>
          <div className="absolute right-[4%] bottom-8 hidden w-[30%] md:block">
            <div className="unveil relative aspect-square overflow-hidden rounded-[28px_28px_70%_28px] shadow-lift ring-8 ring-paper" style={order(5)}><Image src="/demo/cuivre.jpg" alt="" fill sizes="180px" className="settle object-cover" style={order(5)} /></div>
          </div>
        </div>
      </section>

      <section className="wrap mt-14 md:mt-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="h-section" data-reveal>{t.nav.services}</h2>
          <Link href={href(lang, "/servizi")} className={seeAll}><span className="link-line">{t.home.seeAll}</span></Link>
        </div>
        <div className="panels mt-5 gap-2.5 md:mt-9 md:h-[460px] md:gap-4">
          {categories.map((c) => (
            <Link key={c.id} href={href(lang, c.id === "hair" ? "/servizi" : `/servizi/${c.id}`)} data-reveal="image" className="group relative h-44 overflow-hidden rounded-[22px] text-white md:h-full md:rounded-[32px]">
              <Image src={c.image} alt="" fill sizes="(min-width: 768px) 50vw, 33vw" className="object-cover motion-safe:transition-transform motion-safe:duration-1000 motion-safe:group-hover:scale-105" />
              <span className="absolute inset-0 bg-linear-to-t from-wine/90 via-wine/20 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 md:inset-x-5 md:bottom-5 lg:inset-x-7 lg:bottom-6">
                <span className="font-display text-xl leading-tight font-semibold md:text-[28px] lg:text-[40px]">{t.categories[c.id]}</span>
                <span className="hidden size-13 shrink-0 items-center justify-center rounded-full bg-white text-accent transition-colors duration-300 group-hover:bg-accent group-hover:text-white md:flex"><Icon name="arrow" /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {works.length > 0 && <section className="mt-16 md:mt-30">
        <div className="wrap">
          <div className="flex items-end justify-between gap-4">
            <h2 className="h-section" data-reveal>{t.works.title}</h2>
            <Link href={href(lang, "/lavori")} className={seeAll}><span className="link-line">{t.home.seeAll}</span></Link>
          </div>
          {works.some((w) => w.image.startsWith("/")) && <p className="mt-2 text-sm text-muted">{t.sampleImages}</p>}
        </div>
        <ul className="rail relative mt-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-5 md:wrap md:mt-9 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible lg:grid-cols-4">
          {works.map((w, i) => (
            <li key={w.id} data-reveal className={`w-[68vw] max-w-72 shrink-0 snap-start md:w-auto md:max-w-none ${i % 2 ? "lg:mt-14" : ""}`}>
              <WorkCard work={w} service={services.find((s) => s.id === w.serviceId)} lang={lang} price />
            </li>
          ))}
        </ul>
      </section>}

      <section className="on-dark mt-14 bg-wine py-16 text-[#fbeee9] md:mt-24 md:py-28">
        <div className="wrap">
          <h2 className="h-section max-w-[12ch] text-white" data-reveal>{t.home.how}</h2>
          <ol className="relative mt-9 grid gap-9 md:mt-16 md:grid-cols-3 md:gap-12">
            <li aria-hidden="true" data-reveal="line" className="absolute top-8 right-0 left-0 hidden h-px origin-left bg-peach/45 md:block" />
            {t.home.steps.map((s, i) => (
              <li key={s.title} data-reveal className="relative flex gap-4.5 md:flex-col md:gap-7">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-peach text-wine ring-8 ring-wine md:size-16"><Icon name={stepIcons[i]!} size={26} /></span>
                <div>
                  <h3 className="text-[22px] leading-tight text-white md:text-[30px]">{s.title}</h3>
                  <p className="mt-1.5 max-w-90 text-[#e9cdc9] md:mt-3 md:text-lg">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white py-16 md:py-28">
        <div className="wrap">
          <h2 className="h-section" data-reveal>{t.home.prices}</h2>
          <div className="mt-8 grid items-start gap-11 md:mt-14 md:grid-cols-3 md:gap-8 lg:gap-14">
            {categories.map((c) => (
              <div key={c.id} data-reveal>
                <h3 className="border-b-2 border-accent pb-3 text-[28px] text-accent md:text-[34px]">{t.categories[c.id]}</h3>
                <ul>
                  {services.filter((s) => s.category === c.id).map((s) => (
                    <li key={s.id} className="border-b border-line">
                      <Link href={href(lang, `/prenota?servizio=${s.id}`)} className="group -mx-3 flex items-center gap-3 rounded-xl px-3 py-3.5 hover:bg-blush">
                        <span className="min-w-0 flex-1 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:translate-x-1"><b className="block text-[17px]">{s.name[lang]}</b><span className="text-[15px] text-muted">{formatDuration(s.minutes)}</span></span>
                        <b className="text-lg whitespace-nowrap">{formatPrice(s.priceCents)}</b>
                        <span className="text-edge transition-colors group-hover:text-accent"><Icon name="right" size={18} /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="bg-blush py-16 md:py-28">
          <div className="wrap">
            <h2 className="h-section" data-reveal>{t.review.list}</h2>
            <ul className="mt-7 grid items-start gap-4 md:mt-12 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {reviews.map((r) => (
                <li key={r.id} data-reveal className="card flex flex-col gap-3.5 max-md:p-5">
                  <Stars value={r.rating} label={t.review.star(r.rating)} />
                  <p className="text-lg leading-relaxed break-words whitespace-pre-line">{r.comment}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element -- adresse temporaire */}
                  {r.photo && <img src={r.photo} alt="" loading="lazy" className="max-h-80 w-full rounded-xl object-cover" />}
                  <div className="min-w-0 border-t border-line pt-3.5"><b className="block break-words">{r.name}</b><span className="text-sm text-muted">{r.service[lang]}</span></div>
                  {r.reply && <p className="rounded-2xl bg-sand p-3.5 text-[15px] break-words whitespace-pre-line"><b className="block">{t.review.from}</b>{r.reply}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="wrap grid gap-8 py-16 md:grid-cols-[1fr_1.5fr] md:gap-16 md:py-28">
        <h2 className="h-section" data-reveal>{t.home.faqTitle}</h2>
        <div data-reveal>
          {t.home.faq.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0} className="faq border-b border-edge first:border-t">
              <summary className="flex min-h-11 items-center justify-between gap-5 py-5 text-lg font-semibold transition-colors hover:text-accent md:text-[22px]">{f.q}<Icon name="plus" size={24} /></summary>
              <p className="max-w-150 pb-6 text-muted md:text-lg">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="on-dark relative isolate overflow-hidden bg-wine text-white">
        <div className="absolute inset-0 -z-10"><Image src="/demo/prune.jpg" alt="" fill sizes="100vw" className="drift object-cover" /></div>
        <div className="absolute inset-0 -z-10 bg-wine/70" />
        <div className="wrap flex flex-col items-start gap-8 py-22 md:flex-row md:items-end md:justify-between md:py-36">
          <h2 className="max-w-[13ch] text-[clamp(42px,7.4vw,96px)] leading-none" data-reveal>{t.home.lastCall}</h2>
          <ButtonLink href={href(lang, "/prenota")} variant="light" className="w-full shrink-0 md:whitespace-nowrap md:min-h-15 md:w-auto md:px-8 md:text-lg">{t.home.cta}<Icon name="arrow" className="go" /></ButtonLink>
        </div>
      </section>
    </>
  );
}
