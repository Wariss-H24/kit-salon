import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { href, isLang } from "@/i18n";
import type { Lang } from "./types";

export type LangParams = { params: Promise<{ lang: string }> };

export async function pageLang(params: Promise<{ lang: string }>): Promise<Lang> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return lang;
}

export const pageMeta = (lang: Lang, path: string, title?: string): Metadata => ({
  ...(title && { title }),
  alternates: { canonical: href(lang, path), languages: { it: href("it", path), fr: href("fr", path) } },
});

/** Pages ouvertes par un lien secret : jamais dans Google. */
export const privateMeta = (title: string): Metadata => ({
  title,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
});
