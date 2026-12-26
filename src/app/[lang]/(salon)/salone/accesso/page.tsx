import { LoginForm } from "@/components/salon/forms";
import { LangSwitch } from "@/components/nav";
import { Logo } from "@/components/ui";
import { getDict } from "@/i18n";
import { pageLang, privateMeta, type LangParams } from "@/lib/page";

export const generateMetadata = async ({ params }: LangParams) => privateMeta(getDict(await pageLang(params)).salon.login.title);

export default async function LoginPage({ params }: LangParams) {
  const lang = await pageLang(params);
  return (
    <main id="main" className="mx-auto flex w-full max-w-110 flex-1 flex-col px-5 py-3">
      <div className="flex items-center justify-between"><Logo className="text-2xl" /><LangSwitch lang={lang} /></div>
      <div className="flex flex-1 flex-col justify-center gap-7 pb-24">
        <h1 className="enter text-[44px] leading-[1.04]">{getDict(lang).salon.login.title}</h1>
        <LoginForm lang={lang} />
      </div>
    </main>
  );
}
