"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getDict, href, stripLang } from "@/i18n";
import type { Lang } from "@/lib/types";
import { btn, Icon, Logo, type IconName } from "./ui";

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
      className={`flex size-11 shrink-0 items-center justify-center rounded-full border border-edge bg-white text-sm font-semibold hover:border-accent hover:bg-accent hover:text-white active:scale-95 ${className}`}
    >
      {other.toUpperCase()}
    </a>
  );
}

const isActive = (path: string, to: string) =>
  to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`) || (to === "/appuntamenti" && path.startsWith("/richiesta"));

/** Ombre et fond translucide dès que la page descend. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 12);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  return scrolled;
}
const bar = (scrolled: boolean) =>
  `sticky top-0 z-30 border-b transition-[background-color,border-color,box-shadow] duration-300 ${scrolled ? "border-line bg-paper/90 shadow-[0_10px_30px_-22px_rgb(74_13_38/0.5)] backdrop-blur-lg" : "border-transparent bg-paper"}`;

/** Téléphone : nom du salon et langue, toujours visibles en haut. */
export function MobileHeader({ lang, home = "/" }: { lang: Lang; home?: string }) {
  return (
    <header className={`md:hidden ${bar(useScrolled())}`}>
      <div className="wrap flex h-16 items-center justify-between">
        <Link href={href(lang, home)} className="flex min-h-11 items-center"><Logo className="text-[26px]" /></Link>
        <LangSwitch lang={lang} />
      </div>
    </header>
  );
}

export function DesktopHeader({ lang }: { lang: Lang }) {
  const t = getDict(lang).nav;
  const path = stripLang(usePathname());
  const scrolled = useScrolled();
  const item = (to: string, label: string) => {
    const on = isActive(path, to);
    return (
      <Link href={href(lang, to)} aria-current={on ? "page" : undefined}
        className={`relative flex h-11 items-center px-2.5 font-medium whitespace-nowrap after:absolute after:inset-x-2.5 after:bottom-1.5 after:h-[1.5px] after:origin-left after:bg-accent after:transition-transform after:duration-500 lg:px-4 lg:after:inset-x-4 ${on ? "text-accent after:scale-x-100" : "after:scale-x-0 hover:text-accent hover:after:scale-x-100"}`}>
        {label}
      </Link>
    );
  };
  return (
    <header className={`hidden md:block ${bar(scrolled)}`}>
      <div className="wrap flex items-center justify-between gap-4 py-3.5">
        <Link href={href(lang, "/")}><Logo className="text-[30px]" /></Link>
        <nav aria-label={t.label} className="flex items-center gap-0.5 lg:gap-1">
          {item("/", t.home)}
          {item("/servizi", t.services)}
          {item("/lavori", t.works)}
          {item("/appuntamenti", t.mine)}
          <LangSwitch lang={lang} className="mx-1.5" />
          <Link href={href(lang, "/prenota")} className={btn("primary", true)}>{t.book}</Link>
        </nav>
      </div>
    </header>
  );
}

export function BottomNav({ lang }: { lang: Lang }) {
  const t = getDict(lang).nav;
  const path = stripLang(usePathname());
  const item = (to: string, label: string, icon: IconName) => {
    const on = isActive(path, to);
    return (
      <Link href={href(lang, to)} aria-current={on ? "page" : undefined}
        className={`flex h-[72px] min-w-0 flex-col items-center justify-center gap-1 text-[11px] active:scale-95 min-[380px]:text-xs ${on ? "font-semibold text-accent" : "font-medium text-muted"}`}>
        <span className={`flex h-7.5 w-12 items-center justify-center rounded-full transition-colors duration-300 ${on ? "bg-blush" : ""}`}><Icon name={icon} size={22} strong={on} /></span>
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label={t.label} className="sticky bottom-0 z-20 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
      {item("/", t.home, "home")}
      {item("/servizi", t.services, "list")}
      <Link href={href(lang, "/prenota")} className="flex h-[72px] flex-col items-center justify-end gap-1 pb-[13px] text-[11px] font-semibold text-accent active:scale-95 min-[380px]:text-xs">
        <span className="-mt-6 flex size-14 items-center justify-center rounded-full bg-accent text-white shadow-lift ring-4 ring-paper"><Icon name="plus" size={26} strong /></span>
        {t.book}
      </Link>
      {item("/lavori", t.works, "image")}
      {item("/appuntamenti", t.mine, "calendar")}
    </nav>
  );
}
