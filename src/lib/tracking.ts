import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

/**
 * SEGUIMIENTO PRIVADO DE PEDIDOS.
 * Cada pedido tiene un enlace secreto: /seguimiento/<id>/<firma>. La firma se calcula con la clave
 * del servidor (SESSION_SECRET), así nadie puede adivinar el enlace de otro cliente.
 * No se guarda nada nuevo en la base de datos.
 */
type LinkKind = "seguimiento" | "cotizacion";

function sign(kind: LinkKind, id: string) {
  return crypto.createHmac("sha256", env.sessionSecret).update(`${kind}:${id}`).digest("base64url").slice(0, 24);
}

function verify(kind: LinkKind, id: string, signature: string): boolean {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[A-Za-z0-9_-]{24}$/.test(signature)) return false;
  const a = Buffer.from(sign(kind, id));
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const trackingPath = (orderId: string) => `/seguimiento/${orderId}/${sign("seguimiento", orderId)}`;
export const verifyTracking = (orderId: string, signature: string) => verify("seguimiento", orderId, signature);

/** Enlace privado al PDF de una versión emitida de la cotización. */
export const documentPath = (documentId: string) => `/cotizacion/${documentId}/${sign("cotizacion", documentId)}`;
export const verifyDocument = (documentId: string, signature: string) => verify("cotizacion", documentId, signature);
