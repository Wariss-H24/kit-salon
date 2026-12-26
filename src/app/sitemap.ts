import type { MetadataRoute } from "next";
import { href, langs } from "@/i18n";
import { siteUrl } from "@/lib/site";

const paths = ["/", "/servizi", "/servizi/nails", "/servizi/face", "/lavori", "/prenota", "/condizioni", "/privacy", "/note-legali"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.flatMap((path) => langs.map((lang) => ({
    url: siteUrl(href(lang, path)),
    alternates: { languages: { it: siteUrl(href("it", path)), fr: siteUrl(href("fr", path)) } },
  })));
}
