import { Booking } from "@/components/booking";
import { getDict } from "@/i18n";
import { getAvailability, getServices } from "@/lib/data";
import { pageLang, pageMeta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams) {
  const lang = await pageLang(params);
  return pageMeta(lang, "/prenota", getDict(lang).book.title);
}

export default async function BookPage({ params }: LangParams) {
  const lang = await pageLang(params);
  const [services, availability] = await Promise.all([getServices(), getAvailability()]);
  return <Booking lang={lang} services={services} availability={availability} />;
}
