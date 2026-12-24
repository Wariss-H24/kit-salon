import { Footer } from "@/components/footer";
import { DesktopHeader } from "@/components/nav";
import { pageLang } from "@/lib/page";

/** Réservation et avis : sur téléphone, ni menu du bas ni pied de page. */
export default async function FocusLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = await pageLang(params);
  return (
    <>
      <DesktopHeader lang={lang} />
      <main id="main" className="flex flex-1 flex-col md:pb-20">{children}</main>
      <Footer lang={lang} className="hidden md:block" />
    </>
  );
}
