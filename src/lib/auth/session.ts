import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/lib/env";
import { getStore } from "@/lib/store";
import { supabaseSession } from "@/lib/supabase/server";
import { signToken, verifyPassword, verifyToken } from "./crypto";

export const SESSION_COOKIE = "diveka_admin";
const SESSION_HOURS = 8;

export interface AdminUser {
  id: string;
  email: string;
}

interface SessionPayload {
  sub: string;
  email: string;
  exp: number;
}

/** Devuelve el administrador con sesión activa, o null. Se usa en TODAS las operaciones privadas (una sola consulta por visita). */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  if (env.backend === "supabase") {
    const sb = await supabaseSession();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    const profile = await getStore().get("profiles", data.user.id);
    if (!profile || profile.role !== "admin") return null;
    return { id: data.user.id, email: data.user.email ?? "" };
  }
  const jar = await cookies();
  const payload = verifyToken<SessionPayload>(jar.get(SESSION_COOKIE)?.value, env.sessionSecret);
  if (!payload || payload.exp < Date.now() || payload.email !== env.adminEmail) return null;
  return { id: payload.sub, email: payload.email };
});

/** Exige sesión de administrador; si no la hay, envía a la pantalla de ingreso. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/ingresar");
  return admin;
}

export async function loginAdmin(email: string, password: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (env.backend === "supabase") {
    const sb = await supabaseSession();
    const { data, error } = await sb.auth.signInWithPassword({ email: normalized, password });
    if (error || !data.user) return false;
    const profile = await getStore().get("profiles", data.user.id);
    if (!profile || profile.role !== "admin") {
      await sb.auth.signOut();
      return false;
    }
    return true;
  }
  const hash = env.adminPasswordHash;
  const okEmail = !!env.adminEmail && normalized === env.adminEmail;
  // Se verifica la contraseña aunque el correo sea incorrecto, para no revelar cuál falló.
  const okPass = hash ? verifyPassword(password, hash) : false;
  if (!okEmail || !okPass) return false;
  const jar = await cookies();
  const payload: SessionPayload = { sub: "local-admin", email: normalized, exp: Date.now() + SESSION_HOURS * 3600_000 };
  jar.set(SESSION_COOKIE, signToken(payload, env.sessionSecret), {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return true;
}

export async function logoutAdmin() {
  if (env.backend === "supabase") {
    const sb = await supabaseSession();
    await sb.auth.signOut();
  }
  (await cookies()).delete(SESSION_COOKIE);
}
