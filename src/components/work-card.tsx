import Image from "next/image";
import Link from "next/link";
import { getDict, href } from "@/i18n";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Lang, Service, Work } from "@/lib/types";
import { WorkVideo } from "./work-video";

export function WorkCard({ work, service, lang, price }: { work: Work; service?: Service; lang: Lang; price?: boolean }) {
  return (
    <Link href={href(lang, work.serviceId ? `/prenota?servizio=${work.serviceId}` : "/prenota")}
      className="group block overflow-hidden rounded-[20px] bg-white shadow-soft md:rounded-3xl">
      <span className="relative block h-[206px] overflow-hidden md:h-[340px]">
        {work.video ? <WorkVideo src={work.video} poster={work.image} /> : <Image src={work.image} alt="" fill sizes="(min-width: 1208px) 275px, (min-width: 768px) 33vw, 50vw"
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />}
      </span>
      <span className="block px-3.5 pt-2.5 pb-3 md:px-5 md:pt-4.5 md:pb-5">
        <span className="block font-display text-[17px] leading-tight font-semibold md:text-[22px]">{work.title[lang]}</span>
        {service && (
          <span className="mt-0.5 flex justify-between text-[13px] text-muted md:mt-1.5 md:text-base">
            {formatDuration(service.minutes)}
            {price && <b className="text-ink">{formatPrice(service.priceCents)}</b>}
          </span>
        )}
        <span className="sr-only">{getDict(lang).works.bookThis}</span>
      </span>
    </Link>
  );
}
