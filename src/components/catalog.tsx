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
    <div className="mt-4 flex max-w-180 flex-col gap-2 md:mt-8">
      <Filters lang={lang} options={categories} value={category} onChange={setCategory} />
      <ul>
        {services.filter((s) => s.category === category).map((s) => (
          <li key={s.id} className="border-b border-line">
            <Link href={href(lang, `/prenota?servizio=${s.id}`)} className="flex items-center gap-3.5 py-3">
              <Image src={s.image} alt="" width={60} height={60} className="size-15 shrink-0 rounded-xl object-cover" />
              <span className="min-w-0 flex-1">
                <b className="block">{s.name[lang]}</b>
                <span className="text-sm text-muted">{formatDuration(s.minutes)}</span>
              </span>
              <b className="whitespace-nowrap">{formatPrice(s.priceCents)}</b>
              <span className="text-muted"><Icon name="right" /></span>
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
    <div className="mt-4 flex flex-col gap-4 md:mt-7 md:gap-7">
      <Filters lang={lang} options={["all", ...categories]} value={category} onChange={setCategory} />
      {shown.length === 0 && <p className="text-muted">{getDict(lang).works.empty}</p>}
      <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 md:grid-cols-3 md:gap-5.5 lg:grid-cols-4">
        {shown.map((w) => <WorkCard key={w.id} work={w} service={services.find((s) => s.id === w.serviceId)} lang={lang} />)}
      </div>
    </div>
  );
}
