"use client";

import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { getDict, href } from "@/i18n";

export default function NotFound() {
  const lang = /^\/fr(\/|$)/.test(usePathname()) ? "fr" : "it";
  const t = getDict(lang).notFound;
  return (
    <div className="wrap flex max-w-140 flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
      <h1 className="text-4xl">{t.title}</h1>
      <p className="text-muted">{t.text}</p>
      <ButtonLink href={href(lang, "/")}>{t.home}</ButtonLink>
    </div>
  );
}
