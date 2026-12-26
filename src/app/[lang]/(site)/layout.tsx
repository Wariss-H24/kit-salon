import { Footer } from "@/components/footer";
import { BottomNav, DesktopHeader, MobileHeader } from "@/components/nav";
import { pageLang } from "@/lib/page";

// Pages gardées en mémoire 5 minutes au plus ; l'espace du salon les actualise aussitôt.
export const revalidate = 300;

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = await pageLang(params);
  return (
    <>
      <MobileHeader lang={lang} />
      <DesktopHeader lang={lang} />
      <main id="main" className="flex-1">{children}</main>
      <Footer lang={lang} />
      <BottomNav lang={lang} />
    </>
  );
}
