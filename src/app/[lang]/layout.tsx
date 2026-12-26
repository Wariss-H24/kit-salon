import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Figtree } from "next/font/google";
import { Motion } from "@/components/motion";
import { salon } from "@/config/salon";
import { getDict, langs } from "@/i18n";
import { pageLang } from "@/lib/page";
import { isIndexable, siteBase } from "@/lib/site";
import "../globals.css";

// Les polices sont copiées dans le site : aucune requête vers Google chez les visiteuses.
// « subsets » : lettres chargées d'avance. Les plus rares ne sont téléchargées que si un texte en contient.
const bodoni = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-bodoni" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const viewport: Viewport = { themeColor: "#fdf9f5" };
export const generateStaticParams = () => langs.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const t = getDict(await pageLang(params));
  const indexable = isIndexable();
  return {
    metadataBase: new URL(siteBase()),
    title: { default: salon.name, template: `%s | ${salon.name}` },
    description: t.metaDescription,
    openGraph: { type: "website", siteName: salon.name, title: salon.name, description: t.metaDescription },
    robots: { index: indexable, follow: indexable },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = await pageLang(params);
  return (
    <html lang={lang} className={`${bodoni.variable} ${figtree.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">{getDict(lang).skip}</a>
        {children}
        <Motion />
      </body>
    </html>
  );
}
