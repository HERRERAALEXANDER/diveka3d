"use server";
import { redirect } from "next/navigation";
import { loginAdmin } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/services/common";

export async function login(_prev: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  const email = String(fd.get("email") ?? "");
  const password = String(fd.get("password") ?? "");
  // Máximo 5 intentos cada 15 minutos por conexión, para frenar a quien intente adivinar.
  if (!rateLimit(`login:${await clientIp()}`, 5, 15 * 60_000)) {
    return { error: "Demasiados intentos. Espera 15 minutos antes de volver a intentar." };
  }
  if (!email || !password) return { error: "Escribe tu correo y tu contraseña." };
  if (email.length > 200 || password.length > 200) return { error: "Correo o contraseña incorrectos." };
  // Máximo 10 intentos cada 15 minutos por CUENTA, aunque cambien de conexión.
  if (!rateLimit(`login-cuenta:${email.trim().toLowerCase()}`, 10, 15 * 60_000)) {
    return { error: "Demasiados intentos para esta cuenta. Espera 15 minutos antes de volver a intentar." };
  }
  let ok = false;
  try {
    ok = await loginAdmin(email, password);
  } catch (e) {
    console.error("[ingreso]", e);
    return { error: "No se pudo verificar el acceso. Revisa la configuración del servidor." };
  }
  if (!ok) return { error: "Correo o contraseña incorrectos." };
  await logActivity(email.toLowerCase(), "sesion.ingresar", "auth", null, "Ingresó al panel");
  redirect("/admin");
}
