import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

/**
 * SEGUIMIENTO PRIVADO DE PEDIDOS.
 * Cada pedido tiene un enlace secreto: /seguimiento/<id>/<firma>. La firma se calcula con la clave
 * del servidor (SESSION_SECRET), así nadie puede adivinar el enlace de otro cliente.
 * No se guarda nada nuevo en la base de datos.
 */
function sign(orderId: string) {
  return crypto.createHmac("sha256", env.sessionSecret).update(`seguimiento:${orderId}`).digest("base64url").slice(0, 24);
}

export function trackingPath(orderId: string) {
  return `/seguimiento/${orderId}/${sign(orderId)}`;
}

export function verifyTracking(orderId: string, signature: string): boolean {
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^[A-Za-z0-9_-]{24}$/.test(signature)) return false;
  const a = Buffer.from(sign(orderId));
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
