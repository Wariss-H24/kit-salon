import Link from "next/link";
import { salon } from "@/config/salon";
import { getDict, href } from "@/i18n";
import { getHours } from "@/lib/data";
import { formatWeek } from "@/lib/format";
import { whatsappUrl } from "@/lib/phone";
import type { Lang } from "@/lib/types";
import { Icon, Logo, type IconName } from "./ui";

function Row({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return <span className="flex items-center gap-2.5"><Icon name={icon} /><span>{children}</span></span>;
}

export async function Footer({ lang, className = "" }: { lang: Lang; className?: string }) {
  const t = getDict(lang).footer;
  const week = formatWeek(getDict(lang), await getHours());
  const heading = "font-display text-2xl font-semibold text-peach";
  const link = "underline decoration-peach/50 underline-offset-4 hover:text-peach hover:decoration-peach";
  return (
    <footer id="contatti" className={`on-dark bg-night text-[#f9efe9] ${className}`}>
      <div className="wrap pt-14 pb-8 md:pt-20">
        <Logo light className="block text-[clamp(60px,13.5vw,190px)] leading-[0.95] tracking-[-0.02em] !whitespace-normal" />
        <div className="mt-9 grid gap-9 border-t border-[#533b41] pt-9 md:mt-12 md:grid-cols-3 md:pt-12">
          <p className="max-w-70 text-lg">{t.tagline}</p>
          <div className="flex flex-col gap-3">
            <h2 className={heading}>{t.contact}</h2>
            <Row icon="message">
              WhatsApp{lang === "fr" && " "}: {salon.whatsapp ? <a className={link} href={whatsappUrl(salon.whatsapp)}>{salon.whatsapp}</a> : `[${t.number}]`}
            </Row>
            <Row icon="pin">{salon.address ?? `[${t.address}]`}, {t.country}</Row>
            <Row icon="image">
              Instagram{lang === "fr" && " "}: {salon.instagram ? <a className={link} href={`https://www.instagram.com/${salon.instagram}/`}>@{salon.instagram}</a> : `[${t.account}]`}
            </Row>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className={heading}>{t.hours}</h2>
            {week.open.map((line) => <Row key={line} icon="clock">{line}</Row>)}
            {week.closed && <Row icon="close">{week.closed}</Row>}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-x-5 border-t border-[#533b41] pt-4 text-sm text-[#d9c5bf]">
          <span className="py-2">© {salon.name}. {t.vat} {salon.vat ?? `[${t.number}]`}</span>
          {([["/appuntamenti", t.mine], ["/condizioni", t.terms], ["/privacy", t.privacy], ["/note-legali", t.legal]] as const).map(([to, label]) => (
            <Link key={to} href={href(lang, to)} className={`py-2 ${link}`}>{label}</Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
