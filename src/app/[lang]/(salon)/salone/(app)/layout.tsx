import type { Metadata } from "next";
import { SalonNav } from "@/components/salon/chrome";
import { pageLang } from "@/lib/page";
import { requireAdmin } from "@/lib/salon";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SalonLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const lang = await pageLang(params);
  await requireAdmin(lang);
  return (
    <>
      <SalonNav lang={lang} />
      <main id="main" className="mx-auto w-full max-w-170 flex-1 px-5 pb-28 md:pb-16">{children}</main>
    </>
  );
}
