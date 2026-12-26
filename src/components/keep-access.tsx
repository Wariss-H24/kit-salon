"use client";

import { useState } from "react";
import { getDict, href } from "@/i18n";
import type { Lang } from "@/lib/types";
import { btn } from "./ui";

/** Code et lien de suivi à garder, pour retrouver la demande depuis un autre téléphone. */
export function KeepAccess({ lang, code, token }: { lang: Lang; code: string; token: string }) {
  const t = getDict(lang).access;
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);

  async function copy(what: "code" | "link") {
    const text = what === "code" ? code : window.location.origin + href(lang, `/richiesta/${token}`);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setBlocked(null);
    } catch {
      // Certains navigateurs intégrés refusent la copie : le texte s'affiche, prêt à sélectionner.
      setCopied(null);
      setBlocked(text);
    }
  }

  return (
    <section aria-labelledby="access-title" className="flex flex-col gap-3 rounded-2xl bg-sand p-4">
      <h2 id="access-title" className="font-sans text-base font-semibold">{t.title}</h2>
      <p className="text-center text-[28px] font-semibold tracking-[0.08em] tabular-nums select-all">{code}</p>
      <div className="grid gap-2.5 min-[420px]:grid-cols-2">
        <button type="button" onClick={() => copy("code")} className={btn("outline", true)}>{copied === "code" ? t.codeCopied : t.copyCode}</button>
        <button type="button" onClick={() => copy("link")} className={btn("outline", true)}>{copied === "link" ? t.linkCopied : t.copyLink}</button>
      </div>
      {blocked && (
        <label className="flex flex-col gap-2 text-sm font-semibold">
          {t.copyBlocked}
          <input readOnly value={blocked} onFocus={(e) => e.currentTarget.select()} className="input h-13 font-normal" />
        </label>
      )}
      <p className="text-sm text-muted">{t.help}</p>
      <span role="status" className="sr-only">{copied === "code" ? t.codeCopied : copied === "link" ? t.linkCopied : ""}</span>
    </section>
  );
}
