import type { Lang } from "@/lib/types";
import { fr } from "./fr";
import { it } from "./it";

export const langs: Lang[] = ["it", "fr"];
export const isLang = (v: string): v is Lang => (langs as string[]).includes(v);
export const getDict = (lang: Lang) => (lang === "fr" ? fr : it);

/** L'italien n'a pas de préfixe, le français vit sous /fr. */
export const href = (lang: Lang, path: string) => (lang === "it" ? path : path === "/" ? "/fr" : `/fr${path}`);

export const stripLang = (pathname: string) => pathname.replace(/^\/(it|fr)(?=\/|$)/, "") || "/";
