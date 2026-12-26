import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;

// Le navigateur n'accepte que les contenus du site et les photos rangées dans Supabase.
const supabase = supabaseHost ? `https://${supabaseHost}` : "";
const csp = [
  "default-src 'self'",
  // « unsafe-inline » : nécessaire aux pages préparées à l'avance par Next.js.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabase}`,
  `media-src 'self' blob: ${supabase}`,
  `connect-src 'self' ${supabase}`,
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/works/**" }] : [],
  },
  // Photo réduite par le navigateur (4 Mo au plus) et champs du formulaire.
  experimental: { serverActions: { bodySizeLimit: "4400kb" } },
  turbopack: { root: __dirname },
  // Anciennes adresses des catégories.
  async redirects() {
    return ["", "/fr"].map((prefix) => ({
      source: `${prefix}/servizi`,
      has: [{ type: "query" as const, key: "categoria", value: "(?<categoria>nails|face)" }],
      destination: `${prefix}/servizi/:categoria`,
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), payment=()" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // Les liens secrets ne doivent pas partir vers d'autres sites.
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
