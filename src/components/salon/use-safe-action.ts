"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { getDict } from "@/i18n";
import type { NoticeState } from "@/lib/studio-actions";
import type { FormState } from "@/lib/salon-actions";

type State = FormState & NoticeState;

/** Comme useActionState, mais une coupure de connexion affiche un message au lieu de remplacer la page : la saisie reste. */
export function useSafeAction(action: (state: State, data: FormData) => Promise<State>) {
  return useActionState<State, FormData>(async (state, data) => {
    try {
      return await action(state, data);
    } catch (e) {
      unstable_rethrow(e); // un changement de page après l'enregistrement n'est pas une erreur
      return { error: getDict(document.documentElement.lang === "fr" ? "fr" : "it").book.errors.generic };
    }
  }, {});
}
