"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { getDict, href } from "@/i18n";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Category, Lang, Service, Work } from "@/lib/types";
import { chip, Icon } from "./ui";
import { WorkCard } from "./work-card";

const categories: Category[] = ["hair", "nails", "face"];
const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

function Filters<T extends Category | "all">({ lang, options, value, onChange }: {
  lang: Lang; options: T[]; value: T; onChange: (v: T) => void;
}) {
  const t = getDict(lang);
  return (
    <div role="group" aria-label={t.filterLabel} className="flex flex-wrap gap-2">
      {options.map((c) => (
        <button key={c} type="button" aria-pressed={c === value} onClick={() => onChange(c)} className={chip(c === value)}>
          {t.categories[c]}
        </button>
      ))}
    </div>
  );
}

export function ServiceCatalog({ lang, services, initial }: { lang: Lang; services: Service[]; initial: Category }) {
  const [category, setCategory] = useState(initial);
  return (
    <div className="mt-5 flex flex-col pb-16 gap-2 md:mt-10 md:pb-28">
      <Filters lang={lang} options={categories} value={category} onChange={setCategory} />
      <ul key={category} className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-16">
        {services.filter((s) => s.category === category).map((s, i) => (
          <li key={s.id} className="enter border-b border-line" style={order(i)}>
            <Link href={href(lang, `/prenota?servizio=${s.id}`)} className="group -mx-3 flex items-center gap-4 rounded-2xl px-3 py-3.5 hover:bg-blush active:bg-blush md:gap-6 md:py-5">
              <span className="size-18 shrink-0 overflow-hidden rounded-2xl md:size-24"><Image src={s.image} alt="" width={96} height={96} className="size-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-110" /></span>
              <span className="min-w-0 flex-1">
                <b className="block text-[17px] md:font-display md:text-[28px] md:leading-tight">{s.name[lang]}</b>
                <span className="text-sm text-muted md:text-base">{formatDuration(s.minutes)}</span>
              </span>
              <b className="text-lg whitespace-nowrap md:text-2xl">{formatPrice(s.priceCents)}</b>
              <span className="text-muted motion-safe:transition-transform motion-safe:duration-500 group-hover:text-accent motion-safe:group-hover:translate-x-1"><Icon name="right" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WorkGallery({ lang, works, services }: { lang: Lang; works: Work[]; services: Service[] }) {
  const [category, setCategory] = useState<Category | "all">("all");
  const shown = works.filter((w) => category === "all" || w.category === category);
  return (
    <div className="mt-5 flex flex-col gap-5 pb-16 md:mt-10 md:gap-10 md:pb-28">
      <Filters lang={lang} options={["all", ...categories]} value={category} onChange={setCategory} />
      {shown.length === 0 && <p className="text-muted">{getDict(lang).works.empty}</p>}
      <div key={category} className="grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
        {shown.map((w, i) => <div key={w.id} className="enter" style={order(i)}><WorkCard work={w} service={services.find((s) => s.id === w.serviceId)} lang={lang} /></div>)}
      </div>
    </div>
  );
}
