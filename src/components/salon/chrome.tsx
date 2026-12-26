"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LangSwitch, MobileHeader } from "@/components/nav";
import { Icon, Logo, type IconName } from "@/components/ui";
import { getDict, href, stripLang } from "@/i18n";
import type { Lang } from "@/lib/types";

/** Menu du bas sur téléphone, bandeau en haut sur ordinateur. */
export function SalonNav({ lang }: { lang: Lang }) {
  const t = getDict(lang).salon.nav;
  const path = stripLang(usePathname());
  const items: [string, string, IconName][] = [
    ["/salone", t.home, "home"],
    ["/salone/agenda", t.agenda, "calendar"],
    ["/salone/foto", t.photos, "image"],
    ["/salone/prezzi", t.prices, "list"],
    ["/salone/recensioni", t.reviews, "star"],
  ];
  const active = (to: string) => (to === "/salone" ? path === to : path.startsWith(to) || (to === "/salone/agenda" && (path === "/salone/nuovo" || path === "/salone/orari")));
  return (
    <>
      <MobileHeader lang={lang} home="/salone" />
      <header className="sticky top-0 z-30 hidden border-b border-line bg-paper/95 backdrop-blur-lg md:block">
        <div className="wrap flex items-center gap-1.5 py-3.5">
          <Link href={href(lang, "/salone")} className="mr-auto"><Logo className="text-[28px]" /></Link>
          {items.map(([to, label]) => (
            <Link key={to} href={href(lang, to)} aria-current={active(to) ? "page" : undefined}
              className={`flex h-11 items-center rounded-full px-3 font-medium lg:px-4.5 ${active(to) ? "bg-blush text-accent" : "hover:text-accent"}`}>{label}</Link>
          ))}
          <Link href={href(lang, "/")} className="flex h-11 items-center px-3 font-medium hover:text-accent">{t.site}</Link>
          <LangSwitch lang={lang} />
        </div>
      </header>
      <nav aria-label={getDict(lang).nav.label} className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-paper/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)] md:hidden">
        {items.map(([to, label, icon]) => (
          <Link key={to} href={href(lang, to)} aria-current={active(to) ? "page" : undefined}
            className={`flex h-[74px] flex-col items-center justify-center gap-1 text-[11px] active:scale-95 min-[380px]:text-xs ${active(to) ? "font-semibold text-accent" : "font-medium text-muted"}`}>
            <span className={`flex h-7.5 w-12 items-center justify-center rounded-full transition-colors duration-300 ${active(to) ? "bg-blush" : ""}`}><Icon name={icon} size={22} strong={active(to)} /></span>{label}
          </Link>
        ))}
      </nav>
    </>
  );
}
