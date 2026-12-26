import Image from "next/image";
import Link from "next/link";
import { getDict, href } from "@/i18n";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Lang, Service, Work } from "@/lib/types";
import { Icon } from "./ui";
import { WorkVideo } from "./work-video";

export function WorkCard({ work, service, lang, price }: { work: Work; service?: Service; lang: Lang; price?: boolean }) {
  return (
    <Link href={href(lang, work.serviceId ? `/prenota?servizio=${work.serviceId}` : "/prenota")} className="group block">
      <span className="relative block aspect-[3/4] overflow-hidden rounded-[22px] bg-sand shadow-soft transition-shadow duration-500 group-hover:shadow-lift md:rounded-[28px]">
        {work.video ? <WorkVideo src={work.video} poster={work.image} /> : <Image src={work.image} alt="" fill sizes="(min-width: 1288px) 295px, (min-width: 768px) 33vw, 70vw"
          className="object-cover motion-safe:transition-transform motion-safe:duration-[900ms] motion-safe:group-hover:scale-[1.07]" />}
        <span className="absolute right-2.5 bottom-2.5 flex size-11 items-center justify-center rounded-full bg-white text-accent shadow-soft transition-colors duration-300 group-hover:bg-accent group-hover:text-white md:right-4 md:bottom-4 md:size-13">
          <span className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:-rotate-45"><Icon name="arrow" /></span>
        </span>
      </span>
      <span className="block px-1 pt-3 md:pt-4.5">
        <span className="block font-display text-lg leading-tight font-semibold transition-colors group-hover:text-accent md:text-2xl">{work.title[lang]}</span>
        {service && (
          <span className="mt-1 flex justify-between gap-2 text-sm text-muted md:text-base">
            {formatDuration(service.minutes)}
            {price && <b className="text-ink">{formatPrice(service.priceCents)}</b>}
          </span>
        )}
        <span className="sr-only">{getDict(lang).works.bookThis}</span>
      </span>
    </Link>
  );
}
