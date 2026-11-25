import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const deBase64url = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Misma firma que signToken (lib/auth/crypto.ts), con la criptografía web porque aquí no existe node:crypto. */
async function sesionLocalValida(token: string | undefined, secret: string): Promise<boolean> {
  const [body, sig] = token?.split(".") ?? [];
  if (!body || !sig || secret.length < 32) return false;
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", key, deBase64url(sig), enc.encode(body)))) return false;
    return JSON.parse(new TextDecoder().decode(deBase64url(body))).exp > Date.now();
  } catch {
    return false;
  }
}

/**
 * Se llama middleware.ts (y no proxy.ts) porque Netlify todavía no puede empaquetar proxy.ts:
 * https://github.com/opennextjs/opennextjs-netlify/issues/3575. Cambiar cuando lo corrijan.
 *
 * Primera barrera: nadie sin sesión entra a /admin. (La segunda barrera está en cada página y
 * operación privada, que vuelven a verificar con requireAdmin().)
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/admin/ingresar";
  let response = NextResponse.next({ request });
  let authenticated = false;

  if (process.env.DATA_BACKEND === "supabase") {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        // Solo el servidor usa la sesión: ningún código de la página puede leerla.
        cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production" },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (list) => {
            list.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      },
    );
    const { data } = await supabase.auth.getUser();
    authenticated = !!data.user;
  } else {
    authenticated = await sesionLocalValida(request.cookies.get("diveka_admin")?.value, process.env.SESSION_SECRET ?? "");
  }

  if (!authenticated && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/ingresar";
    url.search = "";
    return NextResponse.redirect(url);
  }
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
