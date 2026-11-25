import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

/** Cliente de Supabase con la clave PÚBLICA y la sesión del usuario (para iniciar/cerrar sesión). */
export async function supabaseSession() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    // Solo el servidor usa la sesión: ningún código de la página puede leerla.
    cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production" },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // En componentes de servidor no se pueden escribir cookies; lo hace middleware.ts.
        }
      },
    },
  });
}
