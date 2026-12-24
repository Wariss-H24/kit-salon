import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** /servizi sert la version italienne ; /it/servizi renvoie vers /servizi. */
function route(req: NextRequest) {
  const url = req.nextUrl.clone();
  const { pathname } = url;
  const init = { request: { headers: new Headers(req.headers) } };
  if (pathname === "/fr" || pathname.startsWith("/fr/")) return NextResponse.next(init);
  if (pathname === "/it" || pathname.startsWith("/it/")) {
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  url.pathname = `/it${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, init);
}

export async function proxy(req: NextRequest) {
  if (!/^(\/fr)?\/salone(\/|$)/.test(req.nextUrl.pathname)) return route(req);

  // Prolonge la session du salon. Le contrôle d'accès se fait dans requireAdmin().
  let res = route(req);
  const supabase = createServerClient(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const c of list) req.cookies.set(c.name, c.value);
        res = route(req);
        for (const c of list) res.cookies.set(c.name, c.value, c.options);
      },
    },
  });
  await supabase.auth.getClaims();
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = { matcher: ["/((?!_next/|api/|.*\\..*).*)"] };
