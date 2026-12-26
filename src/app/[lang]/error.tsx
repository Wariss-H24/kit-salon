"use client";

import { usePathname } from "next/navigation";
import { btn } from "@/components/ui";
import { getDict } from "@/i18n";

/** Panne passagère (base de données, réseau) : un texte clair, dans la bonne langue. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = getDict(/^\/fr(\/|$)/.test(usePathname()) ? "fr" : "it").failure;
  return (
    <div className="wrap flex max-w-140 flex-1 flex-col items-center justify-center gap-4 py-20 text-center" role="alert">
      <h1 className="text-4xl">{t.title}</h1>
      <p className="text-muted">{t.text}</p>
      <button type="button" className={btn()} onClick={() => retry()}>{t.retry}</button>
    </div>
  );
}
