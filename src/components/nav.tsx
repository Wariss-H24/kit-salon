"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getDict, href, stripLang } from "@/i18n";
import type { Lang } from "@/lib/types";
import { Icon, Logo, type IconName } from "./ui";

export function LangSwitch({ lang, className = "" }: { lang: Lang; className?: string }) {
  const path = stripLang(usePathname());
  const other: Lang = lang === "it" ? "fr" : "it";
  const target = href(other, path);
  return (
    <a
      href={target}
      hrefLang={other}
      aria-label={getDict(lang).switchLabel}
      onClick={(e) => {
        // Garde la prestation et l'heure déjà choisies dans l'adresse.
        e.currentTarget.href = target + window.location.search;
      }}
      className={`flex size-11 shrink-0 items-center justify-center rounded-full border border-edge bg-white text-sm font-semibold hover:border-accent hover:text-accent ${className}`}
    >
      {other.toUpperCase()}
    </a>
  );
}

const isActive = (path: string, to: string) => (to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`));

export function DesktopHeader({ lang }: { lang: Lang }) {
  const t = getDict(lang).nav;
  const path = stripLang(usePathname());
  const item = (to: string, label: string) => {
    const on = isActive(path, to);
    return (
      <Link href={href(lang, to)} aria-current={on ? "page" : undefined}
        className={`flex h-11 items-center rounded-full px-4.5 font-medium ${on ? "bg-blush text-accent" : "hover:text-accent"}`}>
        {label}
      </Link>
    );
  };
  return (
    <header className="hidden border-b border-line bg-white md:block">
      <div className="wrap flex items-center justify-between py-3.5">
        <Link href={href(lang, "/")}><Logo className="text-[28px]" /></Link>
        <nav aria-label={t.label} className="flex items-center gap-1.5">
          {item("/", t.home)}
          {item("/lavori", t.works)}
          <LangSwitch lang={lang} />
          <Link href={href(lang, "/prenota")} className="flex h-11 items-center rounded-full bg-accent px-5.5 font-semibold text-white hover:bg-[#731636]">
            {t.book}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function BottomNav({ lang }: { lang: Lang }) {
  const t = getDict(lang).nav;
  const path = stripLang(usePathname());
  const items: [string, string, IconName][] = [
    ["/", t.home, "home"],
    ["/servizi", t.services, "list"],
    ["/lavori", t.works, "image"],
    ["/appuntamenti", t.mine, "calendar"],
  ];
  return (
    <nav aria-label={t.label} className="sticky bottom-0 z-10 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {items.map(([to, label, icon]) => {
        const on = isActive(path, to) || (to === "/appuntamenti" && path.startsWith("/richiesta"));
        return (
          <Link key={to} href={href(lang, to)} aria-current={on ? "page" : undefined}
            className={`flex h-[74px] flex-col items-center justify-center gap-1.5 text-xs ${on ? "font-semibold text-accent" : "font-medium text-muted"}`}>
            <Icon name={icon} size={23} strong={on} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
