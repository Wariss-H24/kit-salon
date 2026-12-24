import Link from "next/link";
import { LangSwitch } from "@/components/nav";
import { Icon } from "@/components/ui";
import { getDict } from "@/i18n";
import type { Lang } from "@/lib/types";

/** En-tête d'un écran de détail : retour, titre centré, langue. */
export function BackHeader({ lang, back, title }: { lang: Lang; back: string; title: string }) {
  return (
    <div className="-mx-2 grid h-16 grid-cols-[44px_1fr_44px] items-center md:mt-6">
      <Link href={back} aria-label={getDict(lang).back} className="flex size-11 items-center justify-center"><Icon name="left" size={24} /></Link>
      <h1 className="text-center text-xl md:text-3xl">{title}</h1>
      <LangSwitch lang={lang} className="md:hidden" />
    </div>
  );
}
