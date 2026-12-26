/** Adresse publique du site. Sur Vercel, l'adresse du projet sert tant que NEXT_PUBLIC_SITE_URL est vide. */
export const siteBase = (): string => {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
};
export const siteUrl = (path: string) => siteBase() + path;
export const isIndexable = () => process.env.SITE_INDEXABLE === "true";
